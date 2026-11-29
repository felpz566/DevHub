"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Package, Search, LoaderCircle, BadgeCheck } from "lucide-react";

type Category = "Frameworks" | "Utilities" | "Networking" | "UI" | "ECS" | "Promises" | "Other";
type Library = {
  id: string;
  name: string;
  description: string;
  category: Category;
  creatorName: string;
  creatorVerified: boolean;
  isOriginal: boolean;
  url: string;
};

const categories = ["Todos", "Frameworks", "Utilities", "Networking", "UI", "ECS", "Promises", "Other"] as const;

export default function CodeToolbox() {
  const [category, setCategory] = useState<(typeof categories)[number]>("Frameworks");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Library[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ category, q: query.trim() });
        const response = await fetch("/api/toolbox/search?" + params.toString(), { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) {
          if (response.status === 503) setConfigured(false);
          throw new Error(data.error || "Não foi possível pesquisar no Creator Store.");
        }
        setConfigured(true);
        setItems(data.items || []);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(cause instanceof Error ? cause.message : "Falha na pesquisa.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [category, query]);

  const visibleItems = useMemo(() => items, [items]);

  return <section className="code-toolbox">
    <div className="panel-head"><span>ROBLOX TOOLBOX</span><span className="toolbox-count">{visibleItems.length} resultados</span></div>
    <label className="toolbox-search"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar frameworks e bibliotecas..."/>{loading && <LoaderCircle className="toolbox-spin" size={14}/>}</label>
    <div className="toolbox-filters">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <div className="toolbox-list">
      {!configured && <div className="toolbox-empty">Configure ROBLOX_CREATOR_STORE_API_KEY nas variáveis de ambiente da Vercel para ativar a busca oficial.</div>}
      {visibleItems.map((item) => <article className="toolbox-item" key={item.id}>
        <div className="toolbox-item-icon"><Package size={16}/></div>
        <div className="toolbox-item-body">
          <strong>{item.name}</strong>
          <span>{item.category} · Criador: {item.creatorName}</span>
          {item.description && <p>{item.description}</p>}
          <div className="toolbox-creator-status">
            {item.isOriginal ? <span className="toolbox-original"><BadgeCheck size={12}/> Criador original identificado</span> : item.creatorVerified ? <span className="toolbox-verified"><BadgeCheck size={12}/> Criador verificado pela Roblox</span> : <span className="toolbox-unverified">Autoria não confirmada</span>}
          </div>
          <a href={item.url} target="_blank" rel="noreferrer">Abrir no Creator Store <ExternalLink size={11}/></a>
        </div>
      </article>)}
      {!visibleItems.length && !loading && configured && <div className="toolbox-empty">{error || "Nenhum resultado encontrado."}</div>}
      {!!error && configured && <div className="toolbox-empty">{error}</div>}
    </div>
    <div className="toolbox-foot">Resultados oficiais do Creator Store. A identificação de autoria compara o criador retornado pela Roblox com autores conhecidos.</div>
  </section>;
}
