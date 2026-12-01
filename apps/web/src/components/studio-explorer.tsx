"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Box, ChevronDown, ChevronRight, FileCode2, Folder, Plus, RefreshCw, Search, SlidersHorizontal, Trash2 } from "lucide-react";

export type StudioNode = {
  id: string;
  parentId: string | null;
  name: string;
  className: string;
  hasChildren?: boolean;
  properties?: Record<string, unknown>;
};

type Props = {
  nodes: StudioNode[];
  connected: boolean;
  onRefresh: () => void;
  onSetProperty: (objectId: string, property: string, value: unknown) => Promise<void>;
  onCreate: (parentId: string, className: string, name: string) => Promise<void>;
  onDelete: (objectId: string) => Promise<void>;
};

const editable = ["Name", "Anchored", "CanCollide", "Transparency", "Reflectance", "Material", "Size", "Position", "Color"];

function preferredServiceLabel(className: string) {
  if (className === "Script") return "ServerScriptService";
  if (className === "LocalScript") return "StarterPlayerScripts";
  if (className === "ModuleScript") return "ReplicatedStorage";
  if (["RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction"].includes(className)) return "ReplicatedStorage";
  return "Workspace";
}

function displayValue(value: unknown) {
  if (typeof value === "object" && value !== null) return JSON.stringify(value);
  return String(value ?? "");
}

export default function StudioExplorer({ nodes, connected, onRefresh, onSetProperty, onCreate, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const byId = useMemo(() => new Map<string, StudioNode>(nodes.map((node) => [node.id, node] as const)), [nodes]);
  const children = useMemo(() => {
    const map = new Map<string | null, StudioNode[]>();
    for (const node of nodes) map.set(node.parentId, [...(map.get(node.parentId) || []), node]);
    return map;
  }, [nodes]);
  const selected = selectedId ? byId.get(selectedId) : undefined;
  const filtered = query.trim().toLowerCase();
  const renderNode = (node: StudioNode, depth: number): ReactNode => {
    const descendants = children.get(node.id) || [];
    if (filtered && !node.name.toLowerCase().includes(filtered) && !node.className.toLowerCase().includes(filtered)) {
      const nested = descendants.map((child) => renderNode(child, depth + 1)).filter(Boolean);
      if (!nested.length) return null;
      return <div key={node.id}>{nested}</div>;
    }
    const open = expanded.includes(node.id) || Boolean(filtered);
    const Icon = descendants.length ? Folder : node.className.includes("Script") ? FileCode2 : Box;
    return <div key={node.id}>
      <button className={"tree-row" + (selectedId === node.id ? " selected" : "")} style={{ paddingLeft: 10 + depth * 16 }} onClick={() => { setSelectedId(node.id); setDrafts({}); }}>
        <span onClick={(event) => { event.stopPropagation(); setExpanded((old) => open ? old.filter((id) => id !== node.id) : [...old, node.id]); }}>{descendants.length ? open ? <ChevronDown size={13} /> : <ChevronRight size={13} /> : null}</span>
        <Icon size={14} />{node.name}<small>{node.className}</small>
      </button>
      {open && descendants.map((child) => renderNode(child, depth + 1))}
    </div>;
  };
  const propertyRows = selected ? Object.entries(selected.properties || {}).filter(([key]) => editable.includes(key)) : [];
  const createFromExplorer = async (className: string) => {
    const preferredService = className === "Script" ? "ServerScriptService"
      : className === "LocalScript" ? "StarterPlayerScripts"
      : className === "ModuleScript" || ["RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction"].includes(className) ? "ReplicatedStorage" : "Workspace";
    const selectedParent = selected && !["Script", "LocalScript", "ModuleScript", "RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction"].includes(selected.className)
      ? selected
      : undefined;
    const parent = selectedParent || nodes.find((node) => node.name === preferredService)
      || (className === "LocalScript" ? nodes.find((node) => node.name === "StarterPlayer") : undefined)
      || nodes.find((node) => node.name === "Workspace");
    if (!parent) return;
    setCreateMenuOpen(false);
    const name = className === "Folder" ? "NovaPasta" : "Novo" + className;
    await onCreate(parent.id, className, name);
  };
  const setValue = (key: string, raw: string) => {
    const original = selected?.properties?.[key];
    let value: unknown = raw;
    if (typeof original === "boolean") value = raw === "true";
    else if (typeof original === "number") value = Number(raw);
    else if (typeof original === "object" && original !== null) {
      try { value = JSON.parse(raw); } catch { value = raw; }
    }
    if (key === "Name") value = raw;
    if (typeof value === "number" && !Number.isFinite(value)) return;
    void onSetProperty(selected!.id, key, value);
    setDrafts((old) => ({ ...old, [key]: raw }));
  };
  return <div className="page-content">
    <div className="page-heading"><div><div className="kicker">ROBLOX STUDIO</div><h1>Explorer</h1><p>Árvore real da Place conectada e propriedades sincronizadas.</p></div><div className="row-actions"><button className="btn secondary small" onClick={onRefresh} disabled={!connected}><RefreshCw size={14}/> Atualizar árvore</button></div></div>
    <div className="explorer-layout">
      <section className="explorer-tree">
        <div className="panel-head explorer-panel-head">EXPLORER <span>{nodes.length} objetos</span><div className="explorer-toolbar">
          <button className="icon-btn" onClick={() => setCreateMenuOpen((open) => !open)} disabled={!connected} title="Criar objeto"><Plus size={14}/></button>
          <button className="icon-btn" onClick={onRefresh} disabled={!connected} title="Atualizar árvore"><RefreshCw size={13}/></button>
        </div></div>
        {createMenuOpen && <div className="explorer-create-menu">{["Script", "LocalScript", "ModuleScript", "Folder", "RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction", "Part", "Model", "SpawnLocation"].map((className) => <button key={className} onClick={() => void createFromExplorer(className)}>{className}<Plus size={12}/></button>)}</div>}
        <label className="search-box"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar objeto..."/></label>
        <div className="tree-root"><Box size={15}/> Game</div>
        {(children.get(null) || []).map((node) => renderNode(node, 0))}
        {!nodes.length && <div className="info-note">{connected ? "Aguardando a árvore do Studio..." : "Conecte o Roblox Studio para carregar o Explorer real."}</div>}
      </section>
      <section className="explorer-details"><div className="panel-head">PROPRIEDADES <SlidersHorizontal size={14}/></div>
        {selected ? <><div className="selected-object"><div><Box size={19}/></div><span><strong>{selected.name}</strong><small>{selected.className}</small></span></div>
          <div className="studio-viewport"><div className="viewport-grid" /><div className="viewport-object" style={{ transform: "rotateX(58deg) rotateZ(-35deg)", background: selected.className === "MeshPart" ? "transparent" : "#7b8798" }}>{selected.className === "MeshPart" ? "MeshPart sem prévia 3D" : selected.className}</div><small>Pré-visualização aproximada · MeshPart não renderizado</small></div><div className="explorer-props">{propertyRows.map(([key, value]) => <label key={key}><span>{key}</span>{typeof value === "boolean" ? <input type="checkbox" checked={drafts[key] === undefined ? value : drafts[key] === "true"} onChange={(event) => setValue(key, String(event.target.checked))}/> : <input value={drafts[key] ?? displayValue(value)} onChange={(event) => setDrafts((old) => ({ ...old, [key]: event.target.value }))} onBlur={(event) => setValue(key, event.target.value)}/>}</label>)}</div><button className="btn danger small" onClick={() => void onDelete(selected.id)} disabled={!connected}><Trash2 size={14}/> Excluir objeto selecionado</button>
        </> : <div className="info-note">Selecione um objeto no Explorer para visualizar e editar suas propriedades.</div>}
      </section>
    </div>
  </div>;
}


export function CodeExplorerPanel({ nodes, connected, onRefresh, onSetProperty, onOpenScript, onCreateObject }: {
  nodes: StudioNode[];
  connected: boolean;
  onRefresh: () => void;
  onSetProperty: (objectId: string, property: string, value: unknown) => Promise<void>;
  onOpenScript: (objectId: string) => void;
  onCreateObject: (parentId: string, className: string, name: string) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [newClass, setNewClass] = useState("Script");
  const [newName, setNewName] = useState("NovoScript");
  const [creating, setCreating] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const byId = useMemo(() => new Map<string, StudioNode>(nodes.map((node) => [node.id, node])), [nodes]);
  const children = useMemo(() => {
    const map = new Map<string | null, StudioNode[]>();
    for (const node of nodes) map.set(node.parentId, [...(map.get(node.parentId) || []), node]);
    return map;
  }, [nodes]);
  const selected = selectedId ? byId.get(selectedId) : undefined;
  useEffect(() => {
    const handleRename = (event: KeyboardEvent) => {
      if (event.key !== "F2" || !selected) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      event.preventDefault();
      const nextName = window.prompt("Novo nome do objeto:", selected.name)?.trim();
      if (nextName && nextName !== selected.name) void onSetProperty(selected.id, "Name", nextName);
    };
    window.addEventListener("keydown", handleRename);
    return () => window.removeEventListener("keydown", handleRename);
  }, [selected, onSetProperty]);
  const render = (node: StudioNode, depth: number): ReactNode => {
    const descendants = children.get(node.id) || [];
    const open = expanded.includes(node.id);
    return <div key={node.id}>
      <button className={"tree-row" + (selectedId === node.id ? " selected" : "")} style={{ paddingLeft: 8 + depth * 13 }} onClick={() => setSelectedId(node.id)}>
        <span onClick={(event) => { event.stopPropagation(); setExpanded((old) => open ? old.filter((id) => id !== node.id) : [...old, node.id]); }}>{descendants.length ? open ? <ChevronDown size={12}/> : <ChevronRight size={12}/> : null}</span>
        {node.className.includes("Script") ? <FileCode2 size={13}/> : <Box size={13}/>}<span>{node.name}</span>
      </button>
      {open && descendants.map((child) => render(child, depth + 1))}
    </div>;
  };
  const properties = selected ? Object.entries(selected.properties || {}).filter(([key]) => editable.includes(key)) : [];
  const createObject = async (requestedClass?: string) => {
    if (!connected || creating) return;
    const className = requestedClass || newClass;
    const objectName = className === "Folder" ? "NovaPasta" : "Novo" + className;
    const preferredService = className === "Script" ? "ServerScriptService"
      : className === "LocalScript" ? "StarterPlayerScripts"
      : className === "ModuleScript" || ["RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction"].includes(className) ? "ReplicatedStorage" : "Workspace";
    const selectedParent = selected
      ? (selected.className.includes("Script") && selected.parentId ? byId.get(selected.parentId) : selected)
      : undefined;
    const defaultParent = nodes.find((node) => node.name === preferredService)
      || (className === "LocalScript" ? nodes.find((node) => node.name === "StarterPlayer") : undefined)
      || nodes.find((node) => node.name === "Workspace");
    const parent = selectedParent || defaultParent;
    if (!parent) return;
    setCreating(true);
    try {
      await onCreateObject(parent.id, className, objectName);
      setExpanded((old) => old.includes(parent.id) ? old : [...old, parent.id]);
    } finally {
      setCreating(false);
    }
  };
  return <div className="code-studio-explorer">
    <div className="panel-head explorer-panel-head">EXPLORER <div className="explorer-toolbar">
      <button className="icon-btn" onClick={() => setCreateMenuOpen((open) => !open)} disabled={!connected} title="Novo objeto"><Plus size={14}/></button>
      <button className="icon-btn" onClick={onRefresh} disabled={!connected} title="Atualizar árvore"><RefreshCw size={13}/></button>
    </div></div>
    {createMenuOpen && <div className="explorer-create-menu">{["Script", "LocalScript", "ModuleScript", "Folder", "RemoteEvent", "RemoteFunction", "UnreliableRemoteEvent", "BindableEvent", "BindableFunction", "Part", "Model", "SpawnLocation"].map((className) => <button key={className} disabled={!connected || creating || !nodes.length} onClick={() => { setCreateMenuOpen(false); void createObject(className); }}>{className}<Plus size={12}/></button>)}</div>}
    <div className="code-tree-root">Game · {nodes.length} objetos</div>
    <div className="code-tree-list">{(children.get(null) || []).map((node) => render(node, 0))}</div>
    {!nodes.length && <small className="code-tree-empty">{connected ? "Carregando Place..." : "Conecte o Studio para carregar o Explorer."}</small>}
    {selected && <div className="code-tree-properties">
      <div className="panel-head">PROPRIEDADES</div>
      <b>{selected.name}</b><small>{selected.className}</small>
      {properties.slice(0, 8).map(([key, value]) => <label key={key}><span>{key}</span>{typeof value === "boolean" ? <input type="checkbox" checked={value} onChange={(event) => void onSetProperty(selected.id, key, event.target.checked)}/> : <input defaultValue={displayValue(value)} onBlur={(event) => {
        const raw = event.target.value;
        let next: unknown = raw;
        if (typeof value === "number") next = Number(raw);
        else if (typeof value === "object" && value !== null) { try { next = JSON.parse(raw); } catch { return; } }
        if (typeof next === "number" && !Number.isFinite(next)) return;
        void onSetProperty(selected.id, key, next);
      }}/>}</label>)}
      {selected.className.includes("Script") && <><button className="btn secondary small" onClick={() => onOpenScript(selected.id)}>Abrir script</button><small className="code-tree-empty">F2 para renomear o objeto selecionado</small></>}
    </div>}
  </div>;
}
