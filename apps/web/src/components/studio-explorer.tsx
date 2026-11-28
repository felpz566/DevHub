"use client";

import { useMemo, useState, type ReactNode } from "react";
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
  onCreate: (parentId: string, className: string) => Promise<void>;
  onDelete: (objectId: string) => Promise<void>;
};

const editable = ["Name", "Anchored", "CanCollide", "Transparency", "Reflectance", "Material", "Size", "Position", "Color"];

function displayValue(value: unknown) {
  if (typeof value === "object" && value !== null) return JSON.stringify(value);
  return String(value ?? "");
}

export default function StudioExplorer({ nodes, connected, onRefresh, onSetProperty, onCreate, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const byId = useMemo(() => new Map<string, StudioNode>(nodes.map((node) => [node.id, node])), [nodes]);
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
    <div className="page-heading"><div><div className="kicker">ROBLOX STUDIO</div><h1>Explorer</h1><p>Árvore real da Place conectada e propriedades sincronizadas.</p></div><div className="row-actions"><button className="btn secondary small" onClick={() => { const parent = selected && ["Workspace", "Folder", "Model"].includes(selected.className) ? selected : nodes.find((node) => node.className === "Workspace"); if (parent) void onCreate(parent.id, "Part"); }} disabled={!connected}><Plus size={14}/> Criar Part</button><button className="btn secondary small" onClick={onRefresh} disabled={!connected}><RefreshCw size={14}/> Atualizar</button></div></div>
    <div className="explorer-layout">
      <section className="explorer-tree"><div className="panel-head">EXPLORER <span>{nodes.length} objetos</span></div><label className="search-box"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar objeto..."/></label>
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
