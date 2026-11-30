"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, ChevronDown, MessageSquare, Plus, Send, Sparkles, Square, Trash2, Zap } from "lucide-react";

type Model = { id: string; name: string; contextLength: number | null };
type Message = { role: "user" | "assistant"; content: string };

const starterPrompts = [
  "Como estruturar um sistema de inventário em Luau?",
  "Analise este código e encontre possíveis bugs.",
  "Explique a diferença entre RemoteEvent e RemoteFunction."
];

export default function AIAssistant() {
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingModels, setLoadingModels] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ai", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Não foi possível carregar os modelos.");
        if (active) {
          setModels(data.models || []);
          if (data.models?.length) setModel(data.models[0].id);
        }
      })
      .catch((reason) => { if (active) setError(reason.message || "Falha ao carregar modelos."); })
      .finally(() => { if (active) setLoadingModels(false); });
    return () => { active = false; abortRef.current?.abort(); };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text = input) => {
    const prompt = text.trim();
    if (!prompt || loading || !model) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: prompt }];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setInput("");
    setError("");
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: nextMessages }),
        signal: controller.signal
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao conversar com a OpenRouter.");
      }
      if (!response.body) throw new Error("A resposta veio vazia.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const chunk = JSON.parse(payload);
            answer += chunk.choices?.[0]?.delta?.content || "";
            setMessages([...nextMessages, { role: "assistant", content: answer }]);
          } catch {}
        }
      }
      if (!answer) throw new Error("O modelo não retornou texto. Tente outro modelo gratuito.");
    } catch (reason) {
      if (reason instanceof Error && reason.name === "AbortError") {\n        setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === "assistant" && !message.content)));\n        return;\n      }
      setError(reason instanceof Error ? reason.message : "Algo deu errado.");
      setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === "assistant" && !message.content)));
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();
  const clear = () => { stop(); setMessages([]); setError(""); };

  return <div className="page-content ai-page">
    <div className="ai-heading">
      <div><div className="kicker">ASSISTENTE DE DESENVOLVIMENTO</div><h1>Assistente IA</h1><p>Uma parceira de programação para seus projetos Roblox.</p></div>
      <div className="ai-model-picker"><Zap size={14} /><select value={model} onChange={(event) => setModel(event.target.value)} disabled={loadingModels || loading || !models.length}>
        {loadingModels && <option>Carregando modelos...</option>}
        {!loadingModels && !models.length && <option value="">Nenhum modelo gratuito disponível</option>}
        {models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select><ChevronDown size={14} /></div>
    </div>
    <section className="ai-chat-shell">
      <div className="ai-chat-top"><div><span className="ai-status-dot" /><span>OpenRouter</span><small>{models.length} modelos gratuitos encontrados</small></div><button className="ai-icon-button" onClick={clear} title="Nova conversa"><Plus size={16} /><span>Nova conversa</span></button></div>
      <div className="ai-messages" ref={listRef}>
        {!messages.length ? <div className="ai-welcome"><div className="ai-welcome-icon"><Bot size={27} /></div><h2>Vamos construir alguma coisa?</h2><p>Peça ajuda com Luau, arquitetura, bugs ou qualquer parte do seu projeto Roblox.</p><div className="ai-suggestions">{starterPrompts.map((prompt) => <button key={prompt} onClick={() => void send(prompt)} disabled={loading || !model}><Sparkles size={14} />{prompt}</button>)}</div></div> : messages.map((message, index) => <div className={"ai-message " + message.role} key={index}><div className="ai-message-avatar">{message.role === "assistant" ? <Bot size={16} /> : <MessageSquare size={15} />}</div><div className="ai-message-content"><span>{message.role === "assistant" ? "DevHub AI" : "Você"}</span><div className="ai-message-text">{message.content || (loading && index === messages.length - 1 ? "Pensando..." : "")}</div></div></div>)}
      </div>
      {error && <div className="ai-error">{error}</div>}
      <form className="ai-composer" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Pergunte qualquer coisa sobre seu projeto..." rows={2} disabled={loading} />
        <div><small>Enter para enviar · Shift + Enter para quebrar linha</small>{loading ? <button type="button" className="ai-send-button stop" onClick={stop}><Square size={14} /> Parar</button> : <button type="submit" className="ai-send-button" disabled={!input.trim() || !model}><Send size={15} /> Enviar</button>}</div>
      </form>
    </section>
    <p className="ai-footnote">Os modelos gratuitos são listados dinamicamente pela OpenRouter. Disponibilidade e limites podem mudar conforme o provedor.</p>
  </div>;
}
