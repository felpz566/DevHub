import { createHash, randomInt, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_TTL_SECONDS = 3600;
const PAIRING_TTL_SECONDS = 300;
const MAX_PAYLOAD_BYTES = 64 * 1024;

type Session = {
  session_id: string;
  token_hash: string;
  web_token_hash: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  plugin_version: string;
  place_id: string | null;
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

async function db<T>(path: string, init: RequestInit = {}): Promise<T> {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase não configurado. Defina SUPABASE_URL e SUPABASE_SECRET_KEY na Vercel.");

  const response = await fetch(config.url + "/rest/v1/" + path, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: config.key,
      Authorization: "Bearer " + config.key,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

  const text = await response.text();
  if (!response.ok) {
    console.error("DevHub Connect database error:", response.status, text.slice(0, 500));
    throw new Error("Falha ao acessar o armazenamento do DevHub.");
  }
  return (text ? JSON.parse(text) : null) as T;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function getSession(sessionId: string): Promise<Session | null> {
  const rows = await db<Session[]>(
    "devhub_connect_sessions?select=*&session_id=eq." + encodeURIComponent(sessionId) + "&limit=1",
  );
  const session = rows[0];
  if (!session || new Date(session.expires_at).getTime() <= Date.now()) return null;
  return session;
}

async function authorize(body: Record<string, unknown>, actor: "plugin" | "web" = "web") {
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  const token = typeof body.token === "string" ? body.token : "";
  if (!sessionId || !token) return { error: "sessionId e token são obrigatórios." } as const;
  const session = await getSession(sessionId);
  const expectedHash = actor === "plugin" ? session?.token_hash : session?.web_token_hash;
  if (!session || !expectedHash || expectedHash !== hashToken(token)) {
    return { error: "Sessão inválida ou expirada." } as const;
  }
  return { session } as const;
}

export async function GET() {
  const configured = Boolean(supabaseConfig());
  return json(
    {
      name: "DevHub Connect API",
      version: 1,
      status: "online",
      storageConfigured: configured,
      storage: "Supabase",
      endpoint: "/connect/api",
      actions: ["connect", "pair", "heartbeat", "send", "poll", "status", "disconnect"],
      transport: "HTTP polling",
    },
    configured ? 200 : 503,
  );
}

export async function POST(request: NextRequest) {
  if (!supabaseConfig()) {
    return json({ error: "Configure SUPABASE_URL e SUPABASE_SECRET_KEY nas variáveis de ambiente da Vercel." }, 503);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_PAYLOAD_BYTES) {
      return json({ error: "A mensagem excede o limite de 64 KB." }, 413);
    }
    body = JSON.parse(raw) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "Envie um objeto JSON válido." }, 400);
    }
  } catch {
    return json({ error: "Envie um corpo JSON válido." }, 400);
  }

  try {
    if (body.action === "connect") {
      const nowIso = new Date().toISOString();
      await db("devhub_connect_pairings?expires_at=lt." + encodeURIComponent(nowIso), { method: "DELETE", headers: { Prefer: "return=minimal" } });
      await db("devhub_connect_sessions?expires_at=lt." + encodeURIComponent(nowIso), { method: "DELETE", headers: { Prefer: "return=minimal" } });

      const sessionId = randomUUID();
      const token = randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
      const pairingCode = String(randomInt(100000, 1000000));
      const now = new Date();
      const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

      await db("devhub_connect_sessions", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          session_id: sessionId,
          token_hash: hashToken(token),
          created_at: now.toISOString(),
          last_seen_at: now.toISOString(),
          expires_at: expiresAt,
          plugin_version: typeof body.pluginVersion === "string" ? body.pluginVersion.slice(0, 40) : "unknown",
          place_id: typeof body.placeId === "string" ? body.placeId.slice(0, 64) : null,
        }),
      });

      await db("devhub_connect_pairings", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          code: pairingCode,
          session_id: sessionId,
          expires_at: new Date(now.getTime() + PAIRING_TTL_SECONDS * 1000).toISOString(),
        }),
      });

      return json({ ok: true, sessionId, token, pairingCode, expiresIn: PAIRING_TTL_SECONDS, pollIntervalMs: 1500 });
    }

    if (body.action === "pair") {
      const pairingCode = typeof body.pairingCode === "string" ? body.pairingCode.replace(/\D/g, "") : "";
      if (!/^\d{6}$/.test(pairingCode)) {
        return json({ error: "Informe o código de pareamento de 6 dígitos." }, 400);
      }

      const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
      const clientIp = forwarded || request.headers.get("x-real-ip") || "unknown";
      const rateAllowed = await db<boolean>(
        "rpc/devhub_check_pair_rate_limit",
        { method: "POST", body: JSON.stringify({ p_ip_hash: hashToken(clientIp) }) },
      );
      if (rateAllowed !== true) {
        return NextResponse.json({ error: "Muitas tentativas. Aguarde cinco minutos antes de tentar novamente." }, {
          status: 429,
          headers: { "Cache-Control": "no-store, max-age=0", "Retry-After": "300" },
        });
      }

      const webToken = randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
      const rows = await db<Array<{ session_id: string; plugin_version: string; place_id: string | null }>>(
        "rpc/devhub_claim_pairing",
        { method: "POST", body: JSON.stringify({ p_code: pairingCode, p_web_token_hash: hashToken(webToken) }) },
      );
      const claimed = rows[0];
      if (!claimed) return json({ error: "Código inválido ou expirado. Gere outro pelo plugin." }, 404);

      return json({
        ok: true,
        sessionId: claimed.session_id,
        token: webToken,
        pluginVersion: claimed.plugin_version,
        placeId: claimed.place_id,
      });
    }

    if (["heartbeat", "status", "send", "poll", "disconnect"].includes(String(body.action))) {
      const actor = body.actor === "plugin" ? "plugin" : "web";
      const auth = await authorize(body, actor);
      if ("error" in auth) return json({ error: auth.error }, 401);
      const session = auth.session;

      if (body.action === "heartbeat") {
        if (actor !== "plugin") return json({ error: "Somente o plugin pode enviar heartbeat." }, 403);
        const now = new Date();
        await db("devhub_connect_sessions?session_id=eq." + encodeURIComponent(session.session_id), {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            last_seen_at: now.toISOString(),
            expires_at: new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString(),
          }),
        });
        return json({ ok: true, sessionId: session.session_id, serverTime: Date.now(), paired: Boolean(session.web_token_hash) });
      }

      if (body.action === "status") {
        return json({
          ok: true,
          connected: Date.now() - new Date(session.last_seen_at).getTime() < 20000,
          sessionId: session.session_id,
          pluginVersion: session.plugin_version,
          placeId: session.place_id,
          lastSeenAt: new Date(session.last_seen_at).getTime(),
        });
      }

      if (body.action === "send") {
        const target = body.target === "plugin" || body.target === "web" ? body.target : null;
        if (!target) return json({ error: "target deve ser plugin ou web." }, 400);
        if (!("payload" in body)) return json({ error: "payload é obrigatório." }, 400);
        const messageId = randomUUID();
        await db("devhub_connect_messages", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            id: messageId,
            session_id: session.session_id,
            target,
            payload: body.payload,
          }),
        });
        return json({ ok: true, messageId });
      }

      if (body.action === "poll") {
        const target = body.target === "plugin" || body.target === "web" ? body.target : null;
        if (!target) return json({ error: "target deve ser plugin ou web." }, 400);
        const messages = await db<Array<{ id: string; payload: unknown; created_at: string }>>(
          "rpc/devhub_poll_messages",
          {
            method: "POST",
            body: JSON.stringify({ p_session_id: session.session_id, p_target: target, p_limit: 50 }),
          },
        );
        return json({
          ok: true,
          messages: messages.map((message) => ({
            id: message.id,
            payload: message.payload,
            createdAt: new Date(message.created_at).getTime(),
          })),
        });
      }

      await db("devhub_connect_sessions?session_id=eq." + encodeURIComponent(session.session_id), {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      });
      return json({ ok: true, disconnected: true });
    }

    return json(
      { error: "Ação inválida. Use connect, pair, heartbeat, status, send, poll ou disconnect." },
      400,
    );
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Erro interno na API." }, 500);
  }
}
