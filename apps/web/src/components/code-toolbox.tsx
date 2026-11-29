"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Package, Search, LoaderCircle, Github } from "lucide-react";

type Category = "Frameworks" | "Utilities" | "Networking" | "UI" | "ECS" | "Promises" | "Other";
type Library = { name: string; description: string; category: Category; url: string; stars?: number; source: "catalog" | "github" };

const catalog: Library[] = [
  { name: "Knit", description: "Framework para organizar Services e Controllers.", category: "Frameworks", url: "https://github.com/Sleitnick/Knit", source: "catalog" },
  { name: "ProfileService", description: "Gerenciamento de perfis e sessões de dados de jogadores.", category: "Frameworks", url: "https://github.com/MadStudioRoblox/ProfileService", source: "catalog" },
  { name: "ProfileStore", description: "Sistema de perfis persistentes para experiências Roblox.", category: "Frameworks", url: "https://github.com/MadStudioRoblox/ProfileStore", source: "catalog" },
  { name: "Nevermore", description: "Coleção modular de bibliotecas para Roblox.", category: "Frameworks", url: "https://github.com/Quenty/NevermoreEngine", source: "catalog" },
  { name: "Janitor", description: "Gerencia a limpeza de conexões, instâncias e tarefas.", category: "Utilities", url: "https://github.com/howmanysmall/Janitor", source: "catalog" },
  { name: "Trove", description: "Gerenciador de tarefas e recursos descartáveis.", category: "Utilities", url: "https://github.com/Sleitnick/RbxUtil", source: "catalog" },
  { name: "ByteNet", description: "Biblioteca de networking para Roblox.", category: "Networking", url: "https://github.com/ffrostflame/ByteNet", source: "catalog" },
  { name: "Fusion", description: "Biblioteca reativa para criar interfaces Roblox.", category: "UI", url: "https://github.com/dphfox/Fusion", source: "catalog" },
  { name: "Matter", description: "Framework ECS para jogos Roblox.", category: "ECS", url: "https://github.com/evaera/matter", source: "catalog" },
  { name: "Promise", description: "Implementação de promises para operações assíncronas.", category: "Promises", url: "https://github.com/evaera/roblox-lua-promise", source: "catalog" }
];

const categories = ["Todos", "Frameworks", "Utilities", "Networking", "UI", "ECS", "Promises", "Other"] as const;

export default function CodeToolbox() {
  const [category, setCategory] = useState<(typeof categories)[number]>("Todos");
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<Library[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) { setRemote([]); setError(""); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("https://api.github.com/search/repositories?q=" + encodeURIComponent(term + " Roblox Luau") + "&sort=stars&order=desc&per_page=20", { signal: controller.signal, headers: { Accept: "application/vnd.github+json" } });
        if (!response.ok) throw new Error(response.status === 403 ? "Limite temporário de pesquisa do GitHub atingido." : "Não foi possível pesquisar no GitHub.");
        const data = await response.json();
        const results: Library[] = (data.items || []).map((repo: { name: string; description: string | null; html_url: string; stargazers_count: number; topics?: string[] }) => ({
          name: repo.name,
          description: repo.description || "Repositório público do GitHub.",
          category: classify(repo.name + " " + (repo.description || "") + " " + (repo.topics || []).join(" ")),
          url: repo.html_url,
          stars: repo.stargazers_count,
          source: "github"
        }));
        setRemote(results);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Falha na pesquisa.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 450);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  const items = useMemo(() => {
    const source = query.trim().length >= 2 ? [...catalog, ...remote] : catalog;
    const unique = source.filter((item, index) => source.findIndex((other) => other.url === item.url) === index);
    return unique.filter((item) => (category === "Todos" || item.category === category) && (item.name + " " + item.description).toLowerCase().includes(query.trim().toLowerCase()));
  }, [category, query, remote]);

  return <section className="code-toolbox">
    <div className="panel-head"><span>TOOLBOX</span><span className="toolbox-count">{items.length} bibliotecas</span></div>
    <label className="toolbox-search"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar bibliotecas..."/>{loading && <LoaderCircle className="toolbox-spin" size={14}/>}</label>
    <div className="toolbox-filters">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <div className="toolbox-list">
      {items.map((item) => <article className="toolbox-item" key={item.url}>
        <div className="toolbox-item-icon"><Package size={16}/></div>
        <div className="toolbox-item-body"><strong>{item.name}</strong><span>{item.category}{item.stars !== undefined ? " · ★ " + item.stars.toLocaleString("pt-BR") : ""}</span><p>{item.description}</p><a href={item.url} target="_blank" rel="noreferrer"><Github size={12}/> Ver repositório <ExternalLink size={11}/></a></div>
      </article>)}
      {!items.length && !loading && <div className="toolbox-empty">{error || (query.trim().length < 2 ? "Nenhuma biblioteca nesta categoria." : "Nenhum repositório encontrado.")}</div>}
    </div>
    <div className="toolbox-foot">Catálogo inicial + pesquisa pública no GitHub. Confira o código e as dependências antes de usar.</div>
  </section>;
}

function classify(value: string): Category {
  const text = value.toLowerCase();
  if (/knit|profile.?service|profile.?store|nevermore|framework|service.?controller/.test(text)) return "Frameworks";
  if (/janitor|trove|maid|util|cleanup|table.?util/.test(text)) return "Utilities";
  if (/network|bytenet|remote|replication|packet/.test(text)) return "Networking";
  if (/fusion|vide|ui|interface|gui/.test(text)) return "UI";
  if (/matter|ecs|entity.?component/.test(text)) return "ECS";
  if (/promise|async/.test(text)) return "Promises";
  return "Other";
}
