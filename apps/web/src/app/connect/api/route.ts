import { randomInt, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_TTL_SECONDS = 3600;
const PAIRING_TTL_SECONDS = 300;
const MAX_PAYLOAD_BYTES = 64 * 1024;

type Session = { sessionId: string; token: string; pairingCode: string; createdAt: number; lastSeenAt: number; pluginVersion: string; placeId?: string };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(command: string, ...args: string[]): Promise<unknown> {
  const config = redisConfig();
  if (!config) throw new Error("Armazenamento não configurado. Defina UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN na Vercel.");
  const path = [command, ...args].map((part) => encodeURIComponent(part)).join("/");
  const response = await fetch(config.url + "/" + path, { headers: { Authorization: "Bearer " + config.token }, cache: "no-store" });
  const result = await response.json() as { result?: unknown; error?: string };
  if (!response.ok || result.error) throw new Error(result.error || "Falha no armazenamento da sessão.");
  return result.result;
}

async function getSession(sessionId: string): Promise<Session | null> {
  const raw = await redis("GET", "devhub:session:" + sessionId);
  if (typeof raw !== "string") return null;
  try { return JSON.parse(raw) as Session; } catch { return null; }
}

async function saveSession(session: Session) {
  await redis("SET", "devhub:session:" + session.sessionId, JSON.stringify(session), "EX", String(SESSION_TTL_SECONDS));
}

async function authorize(body: Record<string, unknown>) {
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  const token = typeof body.token === "string" ? body.token : "";
  if (!sessionId || !token) return { error: "sessionId e token são obrigatórios." } as const;
  const session = await getSession(sessionId);
  if (!session || session.token !== token) return { error: "Sessão inválida ou expirada." } as const;
  return { session } as const;
}

export async function GET() {
  const configured = Boolean(redisConfig());
  return json({ name: "DevHub Connect API", version: 1, status: "online", storageConfigured: configured, endpoint: "/connect/api", actions: ["connect", "pair", "heartbeat", "send", "poll", "status", "disconnect"], transport: "HTTP polling" }, configured ? 200 : 503);
}

export async function POST(request: NextRequest) {
  if (!redisConfig()) return json({ error: "Configure UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN nas variáveis de ambiente da Vercel." }, 503);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_PAYLOAD_BYTES) return json({ error: "A mensagem excede o limite de 64 KB." }, 413);
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch { return json({ error: "Envie um corpo JSON válido." }, 400); }

  try {
    if (body.action === "connect") {
      const sessionId = randomUUID();
      const token = randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "");
      const pairingCode = String(randomInt(100000, 1000000));
      const session: Session = { sessionId, token, pairingCode, createdAt: Date.now(), lastSeenAt: Date.now(), pluginVersion: typeof body.pluginVersion === "string" ? body.pluginVersion.slice(0, 40) : "unknown", placeId: typeof body.placeId === "string" ? body.placeId.slice(0, 64) : undefined };
      await saveSession(session);
      await redis("SET", "devhub:pair:" + pairingCode, sessionId, "EX", String(PAIRING_TTL_SECONDS));
      return json({ ok: true, sessionId, token, pairingCode, expiresIn: PAIRING_TTL_SECONDS, pollIntervalMs: 1500 });
    }

    if (body.action === "pair") {
      const pairingCode = typeof body.pairingCode === "string" ? body.pairingCode.replace(/\D/g, "") : "";
      if (!/^\d{6}$/.test(pairingCode)) return json({ error: "Informe o código de pareamento de 6 dígitos." }, 400);
      const sessionId = await redis("GET", "devhub:pair:" + pairingCode);
      if (typeof sessionId !== "string") return json({ error: "Código inválido ou expirado. Gere outro pelo plugin." }, 404);
      const session = await getSession(sessionId);
      if (!session) return json({ error: "A sessão do Studio expirou. Gere um novo código." }, 404);
      await redis("DEL", "devhub:pair:" + pairingCode);
      return json({ ok: true, sessionId: session.sessionId, token: session.token, pluginVersion: session.pluginVersion, placeId: session.placeId || null });
    }

    if (["heartbeat", "status", "send", "poll", "disconnect"].includes(String(body.action))) {
      const auth = await authorize(body);
      if ("error" in auth) return json({ error: auth.error }, 401);
      const session = auth.session;
      if (body.action === "heartbeat") {
        await saveSession({ ...session, lastSeenAt: Date.now() });
        return json({ ok: true, sessionId: session.sessionId, serverTime: Date.now() });
      }
      if (body.action === "status") return json({ ok: true, connected: Date.now() - session.lastSeenAt < 20000, sessionId: session.sessionId, pluginVersion: session.pluginVersion, placeId: session.placeId || null, lastSeenAt: session.lastSeenAt });
      if (body.action === "send") {
        const target = body.target === "plugin" || body.target === "web" ? body.target : null;
        if (!target) return json({ error: "target deve ser plugin ou web." }, 400);
        if (!("payload" in body)) return json({ error: "payload é obrigatório." }, 400);
        const messageId = randomUUID();
        await redis("LPUSH", "devhub:queue:" + session.sessionId + ":" + target, JSON.stringify({ id: messageId, payload: body.payload, createdAt: Date.now() }));
        await redis("LTRIM", "devhub:queue:" + session.sessionId + ":" + target, "0", "99");
        await redis("EXPIRE", "devhub:queue:" + session.sessionId + ":" + target, String(SESSION_TTL_SECONDS));
        return json({ ok: true, messageId });
      }
      if (body.action === "poll") {
        const target = body.target === "plugin" || body.target === "web" ? body.target : null;
        if (!target) return json({ error: "target deve ser plugin ou web." }, 400);
        const key = "devhub:queue:" + session.sessionId + ":" + target;
        const raw = await redis("LRANGE", key, "0", "49");
        await redis("DEL", key);
        const messages = Array.isArray(raw) ? raw.flatMap((entry) => { if (typeof entry !== "string") return []; try { return [JSON.parse(entry) as unknown]; } catch { return []; } }) : [];
        return json({ ok: true, messages });
      }
      await redis("DEL", "devhub:session:" + session.sessionId);
      await redis("DEL", "devhub:queue:" + session.sessionId + ":plugin");
      await redis("DEL", "devhub:queue:" + session.sessionId + ":web");
      return json({ ok: true, disconnected: true });
    }
    return json({ error: "Ação inválida. Use connect, pair, heartbeat, status, send, poll ou disconnect." }, 400);
  } catch (error) { return json({ error: error instanceof Error ? error.message : "Erro interno na API." }, 500); }
}