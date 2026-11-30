import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPENROUTER_URL = "https://openrouter.ai/api/v1";
const getApiKey = () => process.env.OPENROUTER_API_KEY || process.env.OPEN_ROUTER_TOKEN;

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function GET() {
  try {
    const response = await fetch(`${OPENROUTER_URL}/models`, {
      headers: { "Accept": "application/json" },
      next: { revalidate: 300 }
    });
    if (!response.ok) throw new Error("Não foi possível carregar os modelos da OpenRouter.");
    const data = await response.json();
    const models = (Array.isArray(data.data) ? data.data : [])
      .filter((model: any) =>
        typeof model.id === "string" &&
        model.id.endsWith(":free") &&
        Number(model.pricing?.prompt ?? 1) === 0 &&
        Number(model.pricing?.completion ?? 1) === 0
      )
      .map((model: any) => ({
        id: model.id,
        name: model.name || model.id,
        contextLength: model.context_length || null
      }))
      .sort((a: any, b: any) => {
        const priority = (id: string) =>
          /coder|code|qwen|deepseek|llama/i.test(id) ? 0 : 1;
        return priority(a.id) - priority(b.id) || a.name.localeCompare(b.name);
      });
    return NextResponse.json({ models });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Falha ao consultar modelos." },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Configure OPENROUTER_API_KEY nas variáveis de ambiente da Vercel." },
      { status: 503 }
    );
  }

  let body: { model?: string; messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const model = typeof body.model === "string" ? body.model : "";
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!model || !model.endsWith(":free")) {
    return NextResponse.json({ error: "Selecione um modelo gratuito válido." }, { status: 400 });
  }
  if (!messages.length || messages.length > 40) {
    return NextResponse.json({ error: "Envie entre 1 e 40 mensagens." }, { status: 400 });
  }

  const safeMessages = messages.map((message) => {
    if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      return null;
    }
    return { role: message.role, content: message.content.slice(0, 16000) };
  });
  if (safeMessages.some((message) => message === null)) {
    return NextResponse.json({ error: "Uma das mensagens possui formato inválido." }, { status: 400 });
  }

  const validMessages = safeMessages.filter((message): message is ChatMessage => message !== null);

  try {
    const upstream = await fetch(`${OPENROUTER_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://robloxdev-hub-sigma.vercel.app",
        "X-Title": "DevHub"
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.35,
        max_tokens: 3000,
        messages: [
          {
            role: "system",
            content: "Você é a IA de programação integrada ao DevHub, um ambiente de desenvolvimento Roblox. Ajude principalmente com Luau moderno, Roblox Studio, APIs Roblox, arquitetura, depuração e boas práticas. Responda em português brasileiro por padrão, com clareza e naturalidade. Ao escrever código, use blocos completos, explique decisões importantes e não invente APIs Roblox. Se faltar contexto, pergunte objetivamente. Nunca diga que executou ou alterou arquivos se apenas sugeriu código. Priorize soluções seguras para servidor e cliente."
          },
          ...validMessages
        ]
      })
    });

    if (!upstream.ok) {
      const details = await upstream.text();
      let message = "A OpenRouter recusou a solicitação.";
      try {
        const parsed = JSON.parse(details);
        message = parsed.error?.message || message;
      } catch {}
      return NextResponse.json({ error: message }, { status: upstream.status });
    }
    if (!upstream.body) {
      return NextResponse.json({ error: "A OpenRouter não retornou um fluxo de resposta." }, { status: 502 });
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no"
      }
    });
  } catch {
    return NextResponse.json({ error: "Não foi possível conectar à OpenRouter." }, { status: 502 });
  }
}
