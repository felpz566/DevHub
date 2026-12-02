"use client";

import Editor, { type BeforeMount } from "@monaco-editor/react";
import type * as Monaco from "monaco-editor";
import StudioExplorer, { CodeExplorerPanel, type StudioNode } from "./studio-explorer";
import CodeToolbox from "./code-toolbox";
import AIAssistant from "./ai-assistant";
import {
  Activity, ArrowUpRight, Blocks, Box, Braces, Check, ChevronDown,
  ChevronRight, Circle, CircleHelp, Code2, Command, Copy, Download, Eye,
  FileCode2, FilePlus2, Folder, FolderOpen, Gauge, GitBranch, LayoutDashboard,
  Layers3, LayoutTemplate, Menu, MoreHorizontal, Monitor, MousePointer2, Palette, PanelLeft,
  Plug, Plus, Radio, RefreshCw, Save, Search, Settings2, ShieldCheck,
  SlidersHorizontal, Sparkles, Square, Terminal, Trash2, X, Zap
} from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

type Page = "Overview" | "Code Editor" | "UI Designer" | "UI Animator" | "Components" | "Project Explorer" | "Connect" | "AI Assistant" | "Settings";
type ElementType = "Frame" | "TextLabel" | "TextButton" | "ImageLabel" | "Toggle" | "Slider";
type UIElement = { id: number; type: ElementType; name: string; x: number; y: number; width: number; height: number; text: string; color: string; visible: boolean };

const groups = [
  { title: "AMBIENTE DE TRABALHO", items: [{ label: "Overview" as Page, icon: LayoutDashboard }, { label: "Code Editor" as Page, icon: Code2 }, { label: "Project Explorer" as Page, icon: FolderOpen }] },
  { title: "DESIGN", items: [{ label: "UI Designer" as Page, icon: LayoutTemplate }, { label: "UI Animator" as Page, icon: Activity }, { label: "Components" as Page, icon: Blocks }] },
  { title: "ROBLOX STUDIO", items: [{ label: "Connect" as Page, icon: Plug }] },
  { title: "ASSISTENTE", items: [{ label: "AI Assistant" as Page, icon: Sparkles }] }
];
const descriptions: Record<Page, string> = {
  Overview: "Seu ambiente de desenvolvimento Roblox, em um só lugar.",
  "Code Editor": "Escreva, edite e explore seus scripts Luau.",
  "UI Designer": "Monte interfaces visualmente e ajuste cada propriedade.",
  "UI Animator": "Crie animações de interface usando quadros-chave.",
  Components: "Uma biblioteca de componentes reutilizáveis para Roblox.",
  "Project Explorer": "Explore a estrutura da sua experiência Roblox.",
  Connect: "A conexão entre DevHub e Roblox Studio.",
  "AI Assistant": "Uma parceira de programação conectada aos modelos da OpenRouter.",
  Settings: "Personalize seu ambiente de trabalho."
};
const starterCode = '-- Welcome to DevHub\n-- Your Luau workspace starts here.\n\nlocal Players = game:GetService("Players")\nlocal ReplicatedStorage = game:GetService("ReplicatedStorage")\n\nlocal function greetPlayer(player: Player)\n    print("Welcome to the game, " .. player.Name .. "!")\nend\n\nPlayers.PlayerAdded:Connect(greetPlayer)';

function usePersistentState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) setValue(JSON.parse(stored) as T);
    } catch (error) {
      console.warn("Não foi possível recuperar o estado local do DevHub:", error);
    } finally {
      setHydrated(true);
    }
  }, [key]);
  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) { console.warn("Não foi possível salvar o projeto localmente:", error); }
  }, [hydrated, key, value]);
  return [value, setValue];
}

function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) { return <span className={"pill pill-" + tone}>{children}</span>; }
const pageLabels: Record<Page, string> = { Overview: "Visão geral", "Code Editor": "Editor de código", "UI Designer": "Editor de interface", "UI Animator": "Animador de interface", Components: "Componentes", "Project Explorer": "Explorador do projeto", Connect: "Conectar", "AI Assistant": "Assistente IA", Settings: "Settings" };
function Heading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) { return <div className="page-heading"><div><div className="kicker">AMBIENTE DEVHUB</div><h1>{pageLabels[title as Page] || title}</h1><p>{subtitle}</p></div>{action && <div className="heading-action">{action}</div>}</div>; }
function Stat({ icon: Icon, label, value, note }: { icon: typeof Code2; label: string; value: string; note: string }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17} /></span></div><strong>{value}</strong><small>{note}</small></div>; }

function Overview({ go, studioConnected }: { go: (p: Page) => void; studioConnected: boolean }) {
  const tools = [
    { title: "Code Editor", desc: "Editor Luau com preenchimento automático.", icon: Code2, tag: "SCRIPTING" },
    { title: "UI Designer", desc: "Crie telas com frames e componentes.", icon: LayoutTemplate, tag: "DESIGN" },
    { title: "UI Animator", desc: "Anime propriedades usando uma linha do tempo.", icon: Activity, tag: "ANIMAÇÃO" },
    { title: "Components", desc: "Explore componentes reutilizáveis de interface.", icon: Blocks, tag: "BIBLIOTECA" }
  ];
  return <div className="page-content">
    <section className="hero"><div className="hero-copy"><div className="hero-label">ESPAÇO DE DESENVOLVIMENTO ROBLOX</div><h2>Suas ideias.<br /><span>Seu universo.</span></h2><p>Programe, desenhe e anime suas experiências Roblox em um só ambiente.</p><div className="row-actions"><button className="btn primary" onClick={() => go("Code Editor")}><Code2 size={16} /> Abrir editor de código</button><button className="btn quiet" onClick={() => go("Connect")}>Conectar Studio <ChevronRight size={15} /></button></div></div><div className="hero-art"><div className="hero-ring ring-a" /><div className="hero-ring ring-b" /><div className="hero-cube"><Box size={58} /></div><div className="float-chip chip-a"><Code2 size={18} /></div><div className="float-chip chip-b"><LayoutTemplate size={18} /></div><div className="float-chip chip-c"><Zap size={18} /></div></div></section>
    <div className="stats-grid"><Stat icon={FileCode2} label="Scripts no espaço de trabalho" value="03" note="Arquivos de exemplo disponíveis" /><Stat icon={Layers3} label="Elementos de interface" value="12" note="Na área de criação" /><Stat icon={Plug} label="Conexão com o Studio" value={studioConnected ? "Conectado" : "Offline"} note={studioConnected ? "Explorer sincronizando automaticamente" : "Acesse Conectar para parear o plugin"} /><Stat icon={Activity} label="Estado do ambiente" value="Ready" note="Modo de demonstração" /></div>
    <div className="section-heading"><div><h3>Continue de onde parou</h3><p>Abra uma ferramenta e continue criando.</p></div><span>FERRAMENTAS</span></div>
    <div className="tool-grid">{tools.map((tool) => <button className="tool-card" key={tool.title} onClick={() => go(tool.title as Page)}><div className="tool-icon"><tool.icon size={20} /></div><span className="tool-tag">{tool.tag}</span><h4>{pageLabels[tool.title as Page]}</h4><p>{tool.desc}</p><span className="tool-open">Abrir ferramenta <ArrowUpRight size={14} /></span></button>)}</div>
    <div className="connect-banner"><div className="banner-icon"><Plug size={21} /></div><div><h3>Pronto para integrar o Studio?</h3><p>Inicie o plugin DevHub no Roblox Studio para estabelecer a conexão.</p></div><button className="btn secondary" onClick={() => go("Connect")}>Ver conexão <ChevronRight size={15} /></button></div>
  </div>;
}

function CodePage({ studioConnected, messages, sendCommand, studioNodes, onSetProperty, onRefreshTree }: { studioConnected: boolean; messages: Array<{ id: string; payload: unknown; createdAt: number }>; sendCommand: (payload: unknown) => Promise<void>; studioNodes: StudioNode[]; onSetProperty: (objectId: string, property: string, value: unknown) => Promise<void>; onRefreshTree: () => Promise<void> }) {
  const [codeByFile, setCodeByFile] = usePersistentState<Record<string, string>>("devhub:code-files", {});
  const [file, setFile] = usePersistentState("devhub:active-file", "ServerScript");
  const [saved, setSaved] = usePersistentState("devhub:code-saved", true);
  const code = codeByFile[file] ?? starterCode;
  const [panel, setPanel] = useState("Output");
  const [ideView, setIdeView] = useState<"explorer" | "search" | "toolbox">("explorer");
  const [ideSidebar, setIdeSidebar] = useState(true);
  const [bottomPanelOpen, setBottomPanelOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [baseHash, setBaseHash] = usePersistentState<string | null>("devhub:studio-script-base-hash", null);
  const [pendingReadId, setPendingReadId] = useState<string | null>(null);
  const [pendingWriteId, setPendingWriteId] = useState<string | null>(null);
  const [pendingCreateId, setPendingCreateId] = useState<string | null>(null);
  const [studioMessage, setStudioMessage] = useState("");
  const [activeStudioObjectId, setActiveStudioObjectId] = useState<string | null>(null);
  useEffect(() => {
    if (!pendingReadId) return;
    const result = messages.find((entry) => (entry.payload as { requestId?: string })?.requestId === pendingReadId);
    if (!result) return;
    const payload = result.payload as { type?: string; source?: string; hash?: string; error?: string };
    if (payload.type === "script:read:result" && typeof payload.source === "string" && payload.hash) {
      setCodeByFile((current) => ({ ...current, [file]: payload.source as string }));
      setBaseHash(payload.hash);
      setSaved(true);
      setStudioMessage("Script carregado do Studio.");
    } else if (payload.type === "command:result" && payload.error) {
      setStudioMessage(payload.error);
    }
    setPendingReadId(null);
  }, [messages, pendingReadId, file, setCodeByFile, setBaseHash, setSaved]);
  useEffect(() => {
    if (!pendingWriteId) return;
    const result = messages.find((entry) => (entry.payload as { requestId?: string })?.requestId === pendingWriteId);
    if (!result) return;
    const payload = result.payload as { type?: string; hash?: string; error?: string };
    if (payload.type === "script:write:result" && payload.hash) {
      setBaseHash(payload.hash);
      setStudioMessage("Alterações aplicadas no Roblox Studio.");
    } else if (payload.type === "command:result" && payload.error) {
      setStudioMessage(payload.error);
    }
    setPendingWriteId(null);
  }, [messages, pendingWriteId, setBaseHash]);

  useEffect(() => {
    if (!pendingCreateId) return;
    const result = messages.find((entry) => (entry.payload as { requestId?: string })?.requestId === pendingCreateId);
    if (!result) return;
    const payload = result.payload as { type?: string; objectId?: string; name?: string; source?: string; hash?: string; error?: string; ok?: boolean };
    if (payload.type === "script:create:result" && payload.objectId && payload.hash) {
      const createdName = payload.name || "NovoScript";
      setFile(createdName);
      setCodeByFile((current) => ({ ...current, [createdName]: payload.source || "" }));
      setActiveStudioObjectId(payload.objectId);
      setBaseHash(payload.hash);
      setSaved(true);
      setStudioMessage("Script criado no Roblox Studio e aberto no editor.");
    } else if (payload.type === "command:result") {
      setStudioMessage(payload.error || (payload.ok ? "Objeto criado no Roblox Studio." : "Não foi possível criar o objeto."));
    }
    setPendingCreateId(null);
  }, [messages, pendingCreateId, setFile, setCodeByFile, setBaseHash, setSaved]);

  const readFromStudio = async (objectId?: string) => {
    const requestId = crypto.randomUUID();
    setPendingReadId(requestId);
    if (objectId) { setActiveStudioObjectId(objectId); const node = studioNodes.find((entry) => entry.id === objectId); if (node) setFile(node.name); }
    else setActiveStudioObjectId(null);
    setStudioMessage("Lendo script do Roblox Studio...");
    await sendCommand(objectId ? { type: "script:read", requestId, objectId } : { type: "script:read", requestId, path: ["ServerScriptService", "ServerScript"] });
  };
  const writeToStudio = async () => {
    if (!baseHash) { setStudioMessage("Leia o script do Studio antes de enviar alterações."); return; }
    const requestId = crypto.randomUUID();
    setPendingWriteId(requestId);
    await sendCommand(activeStudioObjectId ? { type: "script:write", requestId, objectId: activeStudioObjectId, source: code, baseHash } : { type: "script:write", requestId, path: ["ServerScriptService", "ServerScript"], source: code, baseHash });
    setStudioMessage("Solicitação enviada. Confirme a escrita no Roblox Studio.");
  };
  const beforeMount: BeforeMount = (monaco) => {
    if (!monaco.languages.getLanguages().some((language: { id: string }) => language.id === "luau")) {
      monaco.languages.register({ id: "luau", extensions: [".lua", ".luau"], aliases: ["Luau"] });
      monaco.languages.setMonarchTokensProvider("luau", {
        keywords: ["and","break","do","else","elseif","end","false","for","function","if","in","local","nil","not","or","repeat","return","then","true","until","while","continue","type","export"],
        tokenizer: { root: [["--.*$", "comment"], ['"[^"]*"', "string"], ["'[^']*'", "string"], ["\\b(local|function|return|if|then|else|elseif|end|for|while|do|repeat|until|type|export)\\b", "keyword"], ["\\b(game|workspace|script|Players|Instance|Vector3|CFrame|UDim2|Color3|TweenService)\\b", "type.identifier"], ["\\b[0-9]+(\\.[0-9]+)?\\b", "number"], ["[a-zA-Z_$][\\w$]*", "identifier"]]}
      });
      monaco.languages.registerCompletionItemProvider("luau", {
        triggerCharacters: [".", ":", "("],
        provideCompletionItems: (model: Monaco.editor.ITextModel, position: Monaco.Position) => {
          const source = model.getValue();
          const beforeCursor = model.getValueInRange({
            startLineNumber: 1, startColumn: 1,
            endLineNumber: position.lineNumber, endColumn: position.column
          });
          const word = model.getWordUntilPosition(position);
          const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
          const suggestions: Array<Record<string, unknown>> = [];
          const add = (label: string, insertText: string, detail: string, kind: number, sortText = "0") => {
            suggestions.push({ label, insertText, detail, kind, range, sortText, insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet });
          };

          for (const match of source.matchAll(/\blocal\s+(?:function\s+)?([A-Za-z_][\w]*)/g)) {
            add(match[1], match[1], "Definição local neste arquivo", monaco.languages.CompletionItemKind.Variable, "1");
          }
          for (const match of source.matchAll(/\bfunction\s+[A-Za-z_][\w.:]*\s*\(([^)]*)\)|\blocal\s+function\s+[A-Za-z_][\w]*\s*\(([^)]*)\)/g)) {
            for (const arg of (match[1] || match[2] || "").split(",")) {
              const name = arg.trim().match(/^([A-Za-z_][\w]*)/);
              if (name) add(name[1], name[1], "Parâmetro de função", monaco.languages.CompletionItemKind.Variable, "1");
            }
          }
          for (const match of source.matchAll(/\bfor\s+([A-Za-z_][\w]*)/g)) add(match[1], match[1], "Variável de iteração", monaco.languages.CompletionItemKind.Variable, "1");

          const builtins: Array<[string, string, string, number]> = [
            ["game","game","DataModel",monaco.languages.CompletionItemKind.Variable],
            ["workspace","workspace","Workspace",monaco.languages.CompletionItemKind.Module],
            ["script","script","Script atual",monaco.languages.CompletionItemKind.Variable],
            ["Enum","Enum","Enums do Roblox",monaco.languages.CompletionItemKind.Module],
            ["Instance.new",'Instance.new("${1:Part}")',"Cria uma instância",monaco.languages.CompletionItemKind.Function],
            ["GetService",'GetService("${1:ServiceName}")',"Obtém um serviço",monaco.languages.CompletionItemKind.Method],
            ["WaitForChild",'WaitForChild("${1:ChildName}")',"Aguarda um filho",monaco.languages.CompletionItemKind.Method],
            ["FindFirstChild",'FindFirstChild("${1:ChildName}")',"Procura um filho",monaco.languages.CompletionItemKind.Method],
            ["Connect","Connect(function(${1})\\n\\t${2}\\nend)","Conecta um callback",monaco.languages.CompletionItemKind.Method],
            ["task.wait","task.wait(${1:1})","Aguarda a thread",monaco.languages.CompletionItemKind.Function],
            ["task.spawn","task.spawn(function()\\n\\t${1}\\nend)","Executa em nova thread",monaco.languages.CompletionItemKind.Function],
            ["task.defer","task.defer(function()\\n\\t${1}\\nend)","Agenda para o próximo ciclo",monaco.languages.CompletionItemKind.Function],
            ["task.delay","task.delay(${1:1}, function()\\n\\t${2}\\nend)","Agenda uma execução",monaco.languages.CompletionItemKind.Function],
            ["print","print(${1})","Imprime valores",monaco.languages.CompletionItemKind.Function],
            ["warn","warn(${1})","Emite um aviso",monaco.languages.CompletionItemKind.Function],
            ["error","error(${1})","Lança um erro",monaco.languages.CompletionItemKind.Function],
            ["assert","assert(${1:condition}, ${2:message})","Valida uma condição",monaco.languages.CompletionItemKind.Function],
            ["require","require(${1:module})","Carrega um ModuleScript",monaco.languages.CompletionItemKind.Function],
            ["typeof","typeof(${1:value})","Retorna o tipo Luau",monaco.languages.CompletionItemKind.Function],
            ["type","type(${1:value})","Retorna o tipo básico",monaco.languages.CompletionItemKind.Function],
            ["tostring","tostring(${1:value})","Converte para string",monaco.languages.CompletionItemKind.Function],
            ["tonumber","tonumber(${1:value})","Converte para número",monaco.languages.CompletionItemKind.Function],
            ["pairs","pairs(${1:table})","Itera por pares",monaco.languages.CompletionItemKind.Function],
            ["ipairs","ipairs(${1:table})","Itera por índices",monaco.languages.CompletionItemKind.Function],
            ["pcall","pcall(function()\\n\\t${1}\\nend)","Executa protegendo erros",monaco.languages.CompletionItemKind.Function],
            ["xpcall","xpcall(${1:callback}, ${2:errorHandler})","Executa com handler de erro",monaco.languages.CompletionItemKind.Function],
            ["select","select(${1:index}, ${2:...})","Seleciona argumentos",monaco.languages.CompletionItemKind.Function],
            ["setmetatable","setmetatable(${1:table}, ${2:metatable})","Define metatable",monaco.languages.CompletionItemKind.Function],
            ["getmetatable","getmetatable(${1:table})","Obtém metatable",monaco.languages.CompletionItemKind.Function]
          ];
          for (const [label, insertText, detail, kind] of builtins) add(label, insertText, detail, kind, "2");

          const services = ["Players","ReplicatedStorage","ReplicatedFirst","ServerScriptService","ServerStorage","StarterGui","StarterPack","StarterPlayer","StarterPlayerScripts","StarterCharacterScripts","Workspace","Lighting","TweenService","RunService","UserInputService","ContextActionService","HttpService","DataStoreService","MessagingService","MarketplaceService","CollectionService","PhysicsService","PathfindingService","TextService","TextChatService","SoundService","Debris","Teams","TeleportService","BadgeService","MemoryStoreService","ProximityPromptService","GuiService","LocalizationService","PolicyService","AnalyticsService"];
          for (const service of services) add(service, 'game:GetService("${1:' + service + '}")', "Serviço Roblox", monaco.languages.CompletionItemKind.Reference, "1");

          const libraries = ["math","string","table","utf8","buffer","bit32","coroutine","os","debug","task"];
          for (const library of libraries) add(library, library, "Biblioteca padrão Luau", monaco.languages.CompletionItemKind.Module, "2");
          const types = ["any","unknown","never","nil","boolean","number","string","thread","table","function","Instance","Player","Players","Model","Folder","BasePart","Part","MeshPart","Tool","Humanoid","Camera","Workspace","DataModel","Script","LocalScript","ModuleScript","RBXScriptConnection","RBXScriptSignal","Vector2","Vector3","Vector2int16","Vector3int16","CFrame","UDim","UDim2","Color3","BrickColor","Ray","RaycastParams","OverlapParams","TweenInfo","DateTime","Region3","Enum","Font","PhysicalProperties","NumberRange","NumberSequence","ColorSequence","PathWaypoint"];
          for (const type of types) add(type, type, "Tipo Luau / Roblox", monaco.languages.CompletionItemKind.Class, "3");

          const robloxMembers = ["Name","Parent","ClassName","Archivable","AncestryChanged","AttributeChanged","Changed","ChildAdded","ChildRemoved","DescendantAdded","DescendantRemoving","Destroying","GetAttribute","SetAttribute","GetAttributes","GetChildren","GetDescendants","FindFirstChild","FindFirstChildOfClass","FindFirstChildWhichIsA","WaitForChild","IsA","IsDescendantOf","ClearAllChildren","Clone","Destroy","GetFullName","GetDebugId","PivotTo","GetPivot","Position","CFrame","Orientation","Size","AssemblyLinearVelocity","AssemblyAngularVelocity","Anchored","CanCollide","Transparency","Visible","Enabled","AbsolutePosition","AbsoluteSize","Text","TextColor3","BackgroundColor3","MouseButton1Click","Activated","InputBegan","InputEnded","Connect","Once","Wait","Disconnect","Fire","FireServer","FireClient","FireAllClients","InvokeServer","InvokeClient","PlayerAdded","PlayerRemoving","CharacterAdded","CharacterRemoving","Heartbeat","RenderStepped","Stepped","PreRender","PreSimulation","PostSimulation"];
          if (beforeCursor.endsWith(".") || beforeCursor.endsWith(":")) {
            for (const member of robloxMembers) add(member, member, "Membro Roblox / Instance", monaco.languages.CompletionItemKind.Property, "0");
          }
          return { suggestions };
        }
      });
    }
  };
  const switchFile = (name: string, value: string) => { setCodeByFile((current) => current[name] === undefined ? { ...current, [name]: value } : current); setFile(name); setSaved(true); };
  const copyCode = async () => { try { await navigator.clipboard.writeText(code); setPanel("Output"); } catch { setPanel("Problems"); } };
  return <div className="page-content ide-page">
    <div className="ide-titlebar">
      <div className="ide-title-left"><span className="ide-app-mark">DH</span><span>DevHub</span><span className="ide-title-divider">/</span><b>{file}.luau</b></div>
      <div className="ide-title-actions">
        {studioConnected && <><button className="ide-action" onClick={() => void readFromStudio()}>Ler do Studio</button><button className="ide-action" onClick={writeToStudio} disabled={!baseHash}>Enviar ao Studio</button></>}
        <button className="ide-action" onClick={copyCode}>Copiar</button>
      </div>
    </div>
    <div className="ide-workbench">
      <nav className="ide-activity-bar" aria-label="Atividades do editor">
        <button className={ideView === "explorer" ? "active" : ""} title="Explorer" onClick={() => { setIdeView("explorer"); setIdeSidebar(true); }}><FolderOpen size={21}/></button>
        <button className={ideView === "search" ? "active" : ""} title="Pesquisar" onClick={() => { setIdeView("search"); setIdeSidebar(true); }}><Search size={21}/></button>
        <button className={ideView === "toolbox" ? "active" : ""} title="Toolbox" onClick={() => { setIdeView("toolbox"); setIdeSidebar(true); }}><Blocks size={21}/></button>
        <button className="ide-activity-bottom" title="Alternar painel lateral" onClick={() => setIdeSidebar((value) => !value)}><PanelLeft size={19}/></button>
      </nav>
      {ideSidebar && <aside className="ide-side-panel">
        <div className="ide-side-heading"><span>{ideView === "explorer" ? "EXPLORER" : ideView === "search" ? "PESQUISAR" : "TOOLBOX"}</span><button className="icon-btn" title="Ocultar painel" onClick={() => setIdeSidebar(false)}><X size={15}/></button></div>
        {ideView === "explorer" ? <>
          <div className="ide-section-title">ROBLOX STUDIO <button className="icon-btn" title="Atualizar Explorer" onClick={() => void onRefreshTree()}><RefreshCw size={13}/></button></div>
          <CodeExplorerPanel nodes={studioNodes} connected={studioConnected} onRefresh={() => void onRefreshTree()} onSetProperty={onSetProperty} onOpenScript={(id) => void readFromStudio(id)} onCreateObject={async (parentId, className, name) => {
            const requestId = crypto.randomUUID();
            setPendingCreateId(requestId);
            await sendCommand({ type: "instance:create", requestId, parentId, className, name, source: "" });
            setStudioMessage(className.includes("Script") ? "Criando script no Roblox Studio..." : "Criando objeto no Roblox Studio...");
          }} />
          <div className="ide-section-title ide-local-title">ARQUIVOS ABERTOS</div>
          <div className="ide-file-list">{[["ServerScript", starterCode], ["LocalScript", '-- LocalScript\nlocal Players = game:GetService("Players")\nlocal player = Players.LocalPlayer\n\nprint("Hello, " .. player.Name)'], ["Utility", 'local Utility = {}\n\nfunction Utility.formatName(name: string): string\n    return string.upper(name)\nend\n\nreturn Utility']].map(([name, value]) => <button key={name} className={"ide-file-row" + (file === name ? " selected" : "")} onClick={() => switchFile(name, value)}><FileCode2 size={15}/><span>{name}.luau</span>{file === name && !saved && <i/>}</button>)}</div>
        </> : ideView === "toolbox" ? <CodeToolbox/> : <div className="ide-search-panel"><label>Pesquisar no arquivo</label><input placeholder="Buscar no código..." onChange={(event) => setSearchQuery(event.target.value)}/><small>{searchQuery ? "Use Ctrl + F no editor para localizar ocorrências." : "Digite para pesquisar no projeto."}</small></div>}
      </aside>}
      <main className="ide-editor-column">
        <div className="ide-tabs-row">
          <div className="ide-open-tab"><FileCode2 size={15}/><span>{file}.luau</span>{!saved && <i/>}<button className="icon-btn" title="Fechar aba" onClick={() => setSaved(true)}><X size={13}/></button></div>
          <div className="ide-tab-actions"><span>Luau</span><button className="icon-btn" title="Salvar" onClick={() => setSaved(true)}><Save size={15}/></button><button className="icon-btn" title="Mais opções"><MoreHorizontal size={16}/></button></div>
        </div>
        <div className="ide-breadcrumb"><span>workspace</span><ChevronRight size={12}/><span>{file}.luau</span></div>
        <div className="ide-monaco-wrap"><Editor height="100%" width="100%" language="luau" theme="vs-dark" value={code} beforeMount={beforeMount} onChange={(v) => { setCodeByFile((current) => ({ ...current, [file]: v || "" })); setSaved(false); }} options={{ fontSize: 13, fontFamily: "'JetBrains Mono', monospace", minimap: { enabled: true, scale: 0.8 }, padding: { top: 18, bottom: 12 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4, insertSpaces: true, wordWrap: "off", suggestOnTriggerCharacters: true, quickSuggestions: { other: true, comments: false, strings: true }, suggestSelection: "first", wordBasedSuggestions: "currentDocument", parameterHints: { enabled: true, cycle: true }, tabCompletion: "on", formatOnPaste: true, autoClosingBrackets: "always", autoClosingQuotes: "always", bracketPairColorization: { enabled: true }, guides: { indentation: true, bracketPairs: true }, folding: true, lineNumbers: "on", smoothScrolling: true, cursorBlinking: "smooth", renderWhitespace: "selection", multiCursorModifier: "ctrlCmd" }} /></div>
        <div className={"ide-bottom-panel" + (bottomPanelOpen ? " open" : "")}>
          <div className="ide-bottom-tabs">{["PROBLEMS","OUTPUT","TERMINAL"].map((name) => <button key={name} className={panel.toUpperCase() === name ? "active" : ""} onClick={() => { setPanel(name === "PROBLEMS" ? "Problems" : name === "TERMINAL" ? "Terminal" : "Output"); setBottomPanelOpen(true); }}>{name}</button>)}<button className="ide-panel-toggle" onClick={() => setBottomPanelOpen((value) => !value)}>{bottomPanelOpen ? "Ocultar" : "Mostrar"}</button></div>
          {bottomPanelOpen && <div className="ide-bottom-content">{studioMessage || (panel === "Output" ? <>DevHub · Ambiente Luau pronto.<br/><span>Nenhum destino de execução conectado. Conecte o Roblox Studio para executar scripts.</span></> : panel === "Problems" ? "Nenhum problema encontrado nesta prévia." : "Terminal integrado · execução local indisponível nesta versão.")}</div>}
        </div>
        <div className="ide-statusbar"><span><GitBranch size={12}/> main</span><span>Luau</span><span>UTF-8</span><span>Spaces: 4</span><span className="ide-status-right">{saved ? "Salvo" : "Alterações não salvas"}</span></div>
      </main>
    </div>
  </div>;
}

const initialElements: UIElement[] = [
  { id: 1, type: "Frame", name: "MainFrame", x: 50, y: 42, width: 310, height: 220, text: "", color: "#171923", visible: true },
  { id: 2, type: "TextLabel", name: "Title", x: 74, y: 62, width: 260, height: 36, text: "Welcome!", color: "#f4f4f5", visible: true },
  { id: 3, type: "TextButton", name: "PlayButton", x: 120, y: 134, width: 170, height: 42, text: "Play game", color: "#8b5cf6", visible: true }
];
function DesignerPage({ studioNodes, connected }: { studioNodes: StudioNode[]; connected: boolean }) {
  const [items, setItems] = usePersistentState("devhub:designer-elements", initialElements);
  const [selectedId, setSelectedId] = usePersistentState("devhub:designer-selection", 1);
  const [preview, setPreview] = usePersistentState("devhub:designer-preview", false);
  const [zoom, setZoom] = useState(0.65);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ pointerId: number; id: number; x: number; y: number; startX: number; startY: number } | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const selected = items.find((i) => i.id === selectedId);
  const [selectedStudioUiId, setSelectedStudioUiId] = useState<string | null>(null);
  const [expandedUiIds, setExpandedUiIds] = useState<string[]>([]);
  const uiClassNames = new Set([
    "ScreenGui", "SurfaceGui", "BillboardGui", "Frame", "ScrollingFrame", "CanvasGroup",
    "TextLabel", "TextButton", "TextBox", "ImageLabel", "ImageButton", "ViewportFrame",
    "VideoFrame", "UIListLayout", "UIGridLayout", "UITableLayout", "UIPageLayout",
    "UIPadding", "UICorner", "UIStroke", "UIGradient", "UIScale", "UIAspectRatioConstraint",
    "UISizeConstraint", "UITextSizeConstraint"
  ]);
  const uiNodes = studioNodes.filter((node) => uiClassNames.has(node.className));
  const uiIds = new Set(uiNodes.map((node) => node.id));
  const uiChildren = new Map<string, StudioNode[]>();
  for (const node of uiNodes) {
    if (node.parentId && uiIds.has(node.parentId)) {
      uiChildren.set(node.parentId, [...(uiChildren.get(node.parentId) || []), node]);
    }
  }
  const uiRoots = uiNodes.filter((node) => !node.parentId || !uiIds.has(node.parentId));
  const selectedStudioUi = uiNodes.find((node) => node.id === selectedStudioUiId);
  const renderUiNode = (node: StudioNode, depth: number): ReactNode => {
    const descendants = uiChildren.get(node.id) || [];
    const open = expandedUiIds.includes(node.id);
    return <div key={node.id}>
      <button className={"designer-ui-row" + (selectedStudioUiId === node.id ? " selected" : "")} style={{ paddingLeft: 7 + depth * 12 }} onClick={() => setSelectedStudioUiId(node.id)}>
        <span className="designer-ui-chevron" onClick={(event) => { event.stopPropagation(); setExpandedUiIds((current) => open ? current.filter((id) => id !== node.id) : [...current, node.id]); }}>
          {descendants.length ? open ? <ChevronDown size={12}/> : <ChevronRight size={12}/> : <span className="designer-ui-spacer"/>}
        </span>
        {node.className.endsWith("Gui") ? <Monitor size={13}/> : <Layers3 size={13}/>}
        <span className="designer-ui-name">{node.name}</span>
        <small>{node.className}</small>
      </button>
      {open && descendants.map((child) => renderUiNode(child, depth + 1))}
    </div>;
  };
  const update = (patch: Partial<UIElement>) => setItems((all) => all.map((i) => i.id === selectedId ? { ...i, ...patch } : i));
  const add = (type: ElementType) => {
    const id = Math.max(0, ...items.map((i) => i.id)) + 1;
    const item: UIElement = { id, type, name: type + id, x: 85, y: 80 + items.length * 9, width: type === "Frame" ? 210 : 160, height: type === "Frame" ? 130 : 38, text: type === "TextLabel" ? "New label" : type === "TextButton" ? "Button" : type === "Toggle" ? "Enable feature" : type === "Slider" ? "Volume" : "", color: type === "Frame" ? "#171923" : type === "TextButton" ? "#8b5cf6" : "#f4f4f5", visible: true };
    setItems((all) => [...all, item]); setSelectedId(id);
  };
  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target instanceof HTMLElement ? event.target.closest<HTMLButtonElement>(".canvas-element") : null;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size >= 2) {
      const points = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y), zoom };
      drag.current = null;
      return;
    }
    if (target && !preview) {
      const id = Number(target.dataset.elementId);
      const item = items.find((entry) => entry.id === id);
      if (!item) return;
      setSelectedId(id);
      drag.current = { pointerId: event.pointerId, id, x: item.x, y: item.y, startX: event.clientX, startY: event.clientY };
    } else {
      drag.current = null;
    }
  };
  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size >= 2 && pinch.current) {
      const points = [...pointers.current.values()];
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      setZoom(Math.max(0.35, Math.min(1.5, pinch.current.zoom * distance / Math.max(1, pinch.current.distance))));
      return;
    }
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId || preview) return;
    const scale = Math.max(0.1, zoom);
    const dx = (event.clientX - activeDrag.startX) / scale;
    const dy = (event.clientY - activeDrag.startY) / scale;
    setItems((all) => all.map((item) => item.id === activeDrag.id ? { ...item, x: Math.max(0, Math.round(activeDrag.x + dx)), y: Math.max(0, Math.round(activeDrag.y + dy)) } : item));
  };
  const pointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };
  const fitCanvas = () => {
    const width = canvasAreaRef.current?.clientWidth || 800;
    setZoom(Math.max(0.35, Math.min(1.1, (width - 36) / 800)));
  };
  return <div className="page-content"><Heading title="UI Designer" subtitle="Monte sua interface visualmente. Arraste os elementos e ajuste o zoom." action={<><button className="btn secondary small" onClick={() => setPreview(!preview)}><Eye size={14} /> {preview ? "Editar" : "Prévia"}</button><button className="btn primary small" onClick={() => add("Frame")}><Plus size={14} /> Adicionar frame</button></>} />
    <div className="designer-layout"><aside className="designer-tools">
      <div className="designer-ui-list">
        <div className="panel-head">UI DO STUDIO <span>{uiNodes.length}</span></div>
        <div className="designer-ui-tree">
          {uiRoots.map((node) => renderUiNode(node, 0))}
          {!uiNodes.length && <div className="designer-ui-empty">{connected ? "Nenhuma ScreenGui ou GuiObject encontrada." : "Conecte o Studio para listar as interfaces."}</div>}
        </div>
        {selectedStudioUi && <div className="designer-ui-selection"><b>{selectedStudioUi.name}</b><small>{selectedStudioUi.className}</small></div>}
      </div>
      <div className="panel-head">COMPONENTES</div><span className="toolbox-label">CONTAINERS</span><button onClick={() => add("Frame")}><Square size={15} /> Frame <Plus size={13} /></button><span className="toolbox-label">BÁSICOS</span><button onClick={() => add("TextLabel")}><span className="text-glyph">T</span> TextLabel <Plus size={13} /></button><button onClick={() => add("TextButton")}><MousePointer2 size={15} /> TextButton <Plus size={13} /></button><button onClick={() => add("ImageLabel")}><Palette size={15} /> ImageLabel <Plus size={13} /></button><span className="toolbox-label">INTERATIVOS</span><button onClick={() => add("Toggle")}><Radio size={15} /> Toggle <Plus size={13} /></button><button onClick={() => add("Slider")}><SlidersHorizontal size={15} /> Slider <Plus size={13} /></button><div className="toolbox-tip">Escolha um componente para adicionar à área de criação.</div><div className="designer-layers"><div className="panel-head">HIERARQUIA <span>{items.length}</span></div>{items.map((item) => <button key={item.id} className={"designer-layer" + (selectedId === item.id ? " selected" : "")} onClick={() => setSelectedId(item.id)}><Layers3 size={13} /><span>{item.name}</span><small>{item.type}</small></button>)}</div></aside>
    <section className="design-stage"><div className="stage-toolbar"><span><Monitor size={14} /> {selectedStudioUi?.name || "ScreenGui"} <ChevronRight size={13} /> {selectedStudioUi?.className || "MainFrame"}</span><div className="zoom-controls"><button className="icon-btn" onClick={() => setZoom((value) => Math.max(0.35, Number((value - 0.1).toFixed(2))))} aria-label="Diminuir zoom">−</button><span>{Math.round(zoom * 100)}%</span><button className="icon-btn" onClick={() => setZoom((value) => Math.min(1.5, Number((value + 0.1).toFixed(2))))} aria-label="Aumentar zoom">+</button><button className="icon-btn fit-button" onClick={fitCanvas}>Ajustar</button></div></div>
    <div className="canvas-area" ref={canvasAreaRef}><div className="canvas-zoom-shell" style={{ width: 800 * zoom, height: 500 * zoom }}><div className={"design-canvas" + (preview ? " preview" : "")} style={{ transform: `scale(${zoom})` }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}>{items.map((item) => <button key={item.id} data-element-id={item.id} type="button" onClick={() => !preview && setSelectedId(item.id)} className="canvas-element" style={{ left: item.x, top: item.y, width: item.width, height: item.height, display: item.visible ? "flex" : "none", color: item.type === "Frame" ? "#a1a1aa" : item.color, background: item.type === "Frame" ? item.color : item.type === "TextButton" ? item.color : "transparent", border: !preview && selectedId === item.id ? "1px solid #aab4c2" : item.type === "Frame" ? "1px solid #343746" : "1px solid transparent", borderRadius: item.type === "TextButton" || item.type === "Toggle" ? 7 : 3, boxShadow: !preview && selectedId === item.id ? "0 0 0 3px #aab4c233" : "none" }}>{item.type === "Frame" ? item.name : item.type === "Toggle" ? <>{item.text}<i className="mini-switch" /></> : item.type === "Slider" ? <>{item.text}<i className="mini-slider" /></> : item.text || item.name}</button>)}</div></div><span className="canvas-dimensions">Área de criação · 800 × 500 · Arraste para mover · Pinça para zoom</span></div><div className="stage-foot"><span><MousePointer2 size={13} /> Toque e arraste</span><span>Zoom por pinça</span><span>{items.length} elementos</span></div></section>
    <aside className="properties-panel"><div className="panel-head">PROPRIEDADES <Settings2 size={14} /></div>{selected ? <div className="properties-content"><div className="selected-object"><div><Box size={17} /></div><span><strong>{selected.name}</strong><small>{selected.type}</small></span></div><label className="field">Nome<input value={selected.name} onChange={(e) => update({ name: e.target.value })} /></label>{selected.type !== "Frame" && <label className="field">Texto<input value={selected.text} onChange={(e) => update({ text: e.target.value })} /></label>}<div className="property-label">TAMANHO</div><div className="field-grid"><label className="field">Largura<input type="number" value={selected.width} onChange={(e) => update({ width: Number(e.target.value) })} /></label><label className="field">Altura<input type="number" value={selected.height} onChange={(e) => update({ height: Number(e.target.value) })} /></label></div><div className="property-label">POSIÇÃO</div><div className="field-grid"><label className="field">X<input type="number" value={selected.x} onChange={(e) => update({ x: Number(e.target.value) })} /></label><label className="field">Y<input type="number" value={selected.y} onChange={(e) => update({ y: Number(e.target.value) })} /></label></div><div className="property-label">APARÊNCIA</div><label className="field">Cor<div className="color-input"><input type="color" value={selected.color} onChange={(e) => update({ color: e.target.value })} /><span>{selected.color}</span></div></label><label className="toggle-line">Visível<input type="checkbox" checked={selected.visible} onChange={(e) => update({ visible: e.target.checked })} /></label><button className="delete-btn" onClick={() => { setItems((all) => all.filter((i) => i.id !== selectedId)); setSelectedId(items.find((i) => i.id !== selectedId)?.id || 0); }}>Excluir elemento</button></div> : <p className="empty-props">Selecione um elemento para editar suas propriedades.</p>}</aside></div>
  </div>;
}
function AnimatorPage() {
  const [duration, setDuration] = usePersistentState("devhub:animation-duration", 1.2);
  const [easing, setEasing] = usePersistentState("devhub:animation-easing", "Quad");
  const [playing, setPlaying] = useState(false);
  const [keys, setKeys] = usePersistentState("devhub:animation-keyframes", [0, 0.4, 1.2]);
  const [selected, setSelected] = usePersistentState("devhub:animation-selected-keyframe", 1);
  return <div className="page-content"><Heading title="UI Animator" subtitle="Crie animações de interface com quadros-chave e transições." action={<button className="btn primary small" onClick={() => setKeys((v) => [...v, Math.min(duration, (v[v.length - 1] || 0) + .2)].sort((a,b) => a-b))}><Plus size={14} /> Add keyframe</button>} />
    <div className="animator-grid"><section className="preview-card"><div className="panel-head">PRÉVIA <span>MAINFRAME</span></div><div className="animation-stage"><div className={"animated-card" + (playing ? " playing" : "")}><Zap size={17} /><strong>Bem-vindo de volta</strong><span>Sua próxima aventura começa aqui.</span><button>Continuar</button></div></div><div className="preview-controls"><button className="btn primary small" onClick={() => setPlaying(!playing)}>{playing ? "Pause preview" : <><Activity size={14} /> Play preview</>}</button><span>{duration.toFixed(1)}s duration</span></div></section><section className="animation-settings"><div className="panel-head">CONFIGURAÇÕES DA ANIMAÇÃO</div><label className="field">Propriedade de destino<select defaultValue="Position"><option>Position</option><option>Size</option><option>Rotation</option><option>BackgroundTransparency</option><option>TextTransparency</option></select></label><label className="field">Tipo de transição<select value={easing} onChange={(e) => setEasing(e.target.value)}>{["Linear","Sine","Quad","Cubic","Quart","Quint","Bounce","Elastic","Back"].map((v) => <option key={v}>{v}</option>)}</select></label><label className="field">Duration <b>{duration.toFixed(1)}s</b><input className="range" type="range" min=".2" max="5" step=".1" value={duration} onChange={(e) => setDuration(Number(e.target.value))} /></label><div className="info-note"><Circle size={13} /> Preview-only until Studio sync is implemented.</div></section></div>
    <section className="timeline"><div className="timeline-head"><div className="panel-head">TIMELINE <span>WELCOME PANEL</span></div><button className="icon-btn" onClick={() => setKeys([0])}><RefreshCw size={14} /></button></div><div className="ruler"><span>0.0s</span><span>0.3s</span><span>0.6s</span><span>0.9s</span><span>{duration.toFixed(1)}s</span></div><div className="track"><div className="track-name"><Eye size={13} /> MainFrame <small>Position</small></div><div className="track-lane">{keys.map((time, i) => <button key={i} className={"key-dot" + (selected === i ? " chosen" : "")} style={{ left: (Math.min(98, time / duration * 100)) + "%" }} onClick={() => setSelected(i)} title={"Keyframe at " + time.toFixed(1) + "s"} />)}</div></div><div className="timeline-foot"><span>{keys.length} keyframes</span><span>Selected: {(keys[selected] || 0).toFixed(2)}s</span><button onClick={() => setKeys((v) => v.filter((_, i) => i !== selected))}><Trash2 size={13} /> Remove selected</button></div></section>
  </div>;
}

function ComponentsPage() {
  const [toggle, setToggle] = usePersistentState("devhub:components-toggle", true);
  const [volume, setVolume] = usePersistentState("devhub:components-volume", 65);
  const [progress, setProgress] = usePersistentState("devhub:components-progress", 42);
  const [filter, setFilter] = usePersistentState("devhub:components-filter", "All");
  const show = (category: string) => filter === "All" || filter === category;
  return <div className="page-content"><Heading title="Components" subtitle="Teste componentes reutilizáveis para seus projetos Roblox." action={<Pill tone="green"><Check size={12} /> Interactive previews</Pill>} /><div className="filters">{["All","Inputs","Feedback","Layout"].map((v) => <button key={v} className={filter === v ? "active" : ""} onClick={() => setFilter(v)}>{v}</button>)}</div><div className="component-grid">
    {show("Inputs") && <><div className="component-card"><div className="component-head"><div><small>INPUT · SWITCH</small><h3>Toggle</h3></div><Pill tone="green">Ready</Pill></div><p>Um controle liga/desliga para configurações e opções.</p><div className="component-demo demo-row"><span>Ativar notificações</span><button className={"switch" + (toggle ? " on" : "")} onClick={() => setToggle(!toggle)}><i /></button></div><div className="component-foot"><code>Toggle</code><span>{toggle ? "Enabled" : "Disabled"}</span></div></div><div className="component-card"><div className="component-head"><div><small>INPUT · RANGE</small><h3>Slider</h3></div><Pill tone="green">Ready</Pill></div><p>Permite escolher um valor dentro de um intervalo.</p><div className="component-demo"><div className="demo-row"><span>Volume</span><b>{volume}%</b></div><input className="range" type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></div><div className="component-foot"><code>Slider</code><span>0 — 100</span></div></div></>}
    {show("Feedback") && <><div className="component-card"><div className="component-head"><div><small>FEEDBACK · PROGRESS</small><h3>Progress Bar</h3></div><Pill tone="green">Ready</Pill></div><p>Exiba o progresso de carregamentos, tarefas ou atributos.</p><div className="component-demo"><div className="demo-row"><span>Progresso do nível</span><b>{progress}%</b></div><div className="progress-track"><i style={{ width: progress + "%" }} /></div><input className="range" type="range" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} /></div><div className="component-foot"><code>ProgressBar</code><span>Animated fill</span></div></div><div className="component-card"><div className="component-head"><div><small>FEEDBACK · NOTIFICATION</small><h3>Notification</h3></div><Pill tone="green">Ready</Pill></div><p>Uma mensagem curta para informar jogadores sobre um evento.</p><div className="component-demo"><div className="notification"><span><Check size={15} /></span><div><b>Changes saved</b><small>Suas preferências estão atualizadas.</small></div><X size={14} /></div></div><div className="component-foot"><code>Notification</code><span>Success variant</span></div></div></>}
    {show("Layout") && <><div className="component-card"><div className="component-head"><div><small>LAYOUT · CONTAINER</small><h3>Card</h3></div><Pill tone="green">Ready</Pill></div><p>Uma área para agrupar conteúdo e ações relacionadas.</p><div className="component-demo"><div className="mini-card"><small>SEU SALDO</small><b>2,450 <i>COINS</i></b><span>+12% this week</span></div></div><div className="component-foot"><code>Card</code><span>Default variant</span></div></div><div className="component-card"><div className="component-head"><div><small>LAYOUT · BUTTON</small><h3>Button</h3></div><Pill tone="green">Ready</Pill></div><p>Ações principais com hierarquia visual clara.</p><div className="component-demo demo-row"><button className="btn primary small"><Zap size={13} /> Primary</button><button className="btn secondary small">Secondary</button></div><div className="component-foot"><code>Button</code><span>2 variants</span></div></div></>}
  </div></div>;
}

function ExplorerPage({ nodes, connected, onRefresh, onSetProperty, onCreate, onDelete }: { nodes: StudioNode[]; connected: boolean; onRefresh: () => Promise<void>; onSetProperty: (objectId: string, property: string, value: unknown) => Promise<void>; onCreate: (parentId: string, className: string, name: string) => Promise<void>; onDelete: (objectId: string) => Promise<void> }) {
  return <StudioExplorer nodes={nodes} connected={connected} onRefresh={() => void onRefresh()} onSetProperty={onSetProperty} onCreate={onCreate} onDelete={onDelete} />;
}

function ConnectPage({ session, onSessionChange, connected, messages, treeStatus, onRequestTree, onDisconnect }: { session: { sessionId: string; token: string } | null; onSessionChange: (value: { sessionId: string; token: string } | null) => void; connected: boolean; messages: Array<{ id: string; payload: unknown; createdAt: number }>; treeStatus: { phase: "idle" | "receiving" | "ready" | "empty"; chunks: number; count: number }; onRequestTree: () => Promise<void>; onDisconnect: () => Promise<void> }) {
  const [pairingCode, setPairingCode] = useState("");
  const [connection, setConnection] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [message, setMessage] = useState("");

  const pair = async () => {
    const code = pairingCode.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) { setMessage("Digite o código de 6 números exibido pelo plugin."); return; }
    setConnection("connecting"); setMessage("");
    try {
      const response = await fetch("/connect/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "pair", pairingCode: code }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível conectar.");
      setConnection("connected");
      onSessionChange({ sessionId: data.sessionId, token: data.token });
      setMessage("Código aceito. Verificando a conexão ativa do plugin...");
    } catch (error) {
      setConnection("error");
      setMessage(error instanceof Error ? error.message : "Falha ao conectar.");
    }
  };
  return <div className="page-content"><Heading title="Connect" subtitle="Vincule o Roblox Studio ao DevHub usando o código gerado pelo plugin." />
    <section className="connection-card"><div className="connection-icon"><Plug size={27} /></div>
      <Pill tone={connected ? "green" : connection === "error" ? "red" : "amber"}>{connected ? "● Conectado" : connection === "connecting" ? "● Pareando..." : session ? "● Aguardando plugin" : "● Aguardando conexão"}</Pill>
      <h2>{connected ? "Studio conectado" : session ? "Aguardando o Studio" : "Conectar ao Roblox Studio"}</h2>
      <p>Abra o Roblox Studio, inicie o plugin DevHub e informe aqui o código de pareamento de 6 dígitos exibido pelo plugin.</p>
      <div className="pairing-form"><label htmlFor="pairing-code">Código de pareamento</label>
        <div><input id="pairing-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={pairingCode} onChange={(event) => setPairingCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          <button className="btn primary" onClick={pair} disabled={connection === "connecting"}>{connection === "connecting" ? "Conectando..." : "Vincular Studio"}</button></div>
        {message && <small className={connection === "error" ? "pairing-error" : "pairing-message"}>{message}</small>}
      </div>
      {session && <div className="studio-live-actions"><span className="pairing-message">A árvore e as alterações são sincronizadas automaticamente.</span><button className="btn quiet small" onClick={() => void onDisconnect()}>Desconectar</button></div>}
      {messages.length > 0 && <div className="studio-live-log"><b>Atividade recente</b>{messages.slice(-3).reverse().map((entry) => <div key={entry.id}>{String((entry.payload as { type?: string })?.type || "Mensagem recebida")}</div>)}</div>}
      <div className="connection-stats"><div><small>CONEXÃO</small><b className={connected ? "online" : "offline"}>{connected ? "Ativa" : "Aguardando"}</b></div><div><small>API</small><b>/connect/api</b></div><div><small>SESSÃO</small><b>{session ? session.sessionId.slice(0, 8) : "Nenhuma"}</b></div><div><small>SEGURANÇA</small><b>Token privado</b></div><div><small>ÁRVORE DO JOGO</small><b className={treeStatus.phase === "ready" ? "online" : treeStatus.phase === "receiving" ? "tree-receiving" : "offline"}>{treeStatus.phase === "ready" ? `Validada · ${treeStatus.count} objetos` : treeStatus.phase === "empty" ? "Recebida · vazia" : treeStatus.phase === "receiving" ? `Recebendo · ${treeStatus.chunks} blocos` : "Aguardando dados"}</b></div></div>
    </section>
    <div className="section-heading"><div><h3>Como conectar</h3><p>Siga estas etapas no Roblox Studio.</p></div></div>
    <div className="steps-grid">{[{n:"01",icon:Download,title:"Instale o plugin",desc:"Instale o plugin DevHub no Roblox Studio."},{n:"02",icon:Monitor,title:"Abra sua experiência",desc:"Abra o projeto em que deseja trabalhar e inicie o plugin."},{n:"03",icon:Radio,title:"Informe o código",desc:"Digite aqui o código de 6 dígitos mostrado pelo plugin."}].map((step) => <div className="step-card" key={step.n}><span>{step.n}</span><div><step.icon size={18} /></div><h4>{step.title}</h4><p>{step.desc}</p></div>)}</div>
    <div className="connection-footnote"><ShieldCheck size={16} /> O código é temporário e vincula somente esta sessão.</div>
  </div>;
}

function SettingsPage() {
  const [compact, setCompact] = usePersistentState("devhub:settings-compact", false);
  const [sounds, setSounds] = usePersistentState("devhub:settings-sounds", false);
  const [indent, setIndent] = usePersistentState("devhub:settings-indent", "4 spaces");
  return <div className="page-content"><Heading title="Settings" subtitle="Personalize seu ambiente DevHub." /><div className="settings-stack"><section className="settings-card"><div className="settings-card-head"><div><h3>Editor preferences</h3><p>Configure o comportamento do editor.</p></div><Code2 size={18} /></div><label className="settings-row"><span><b>Indentation</b><small>Indentação padrão para novos scripts</small></span><select value={indent} onChange={(e) => setIndent(e.target.value)}><option>2 spaces</option><option>4 spaces</option><option>Tabs</option></select></label><label className="settings-row"><span><b>Compact sidebar</b><small>Use uma barra lateral mais estreita</small></span><input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} /></label></section><section className="settings-card"><div className="settings-card-head"><div><h3>Workspace</h3><p>Controle os avisos da interface.</p></div><Settings2 size={18} /></div><label className="settings-row"><span><b>Interface sounds</b><small>Reproduzir sons nas ações do ambiente</small></span><input type="checkbox" checked={sounds} onChange={(e) => setSounds(e.target.checked)} /></label><div className="settings-row"><span><b>Appearance</b><small>Tema atual do DevHub</small></span><Pill tone="purple">Dark</Pill></div></section><div className="info-note"><CircleHelp size={15} /> As preferências ficam salvas apenas nesta prévia e ainda não são sincronizadas com uma conta.</div></div></div>;
}

export default function DevHubApp() {
  const [page, setPage] = usePersistentState<Page>("devhub:active-page", "Overview");
  const [studioSession, setStudioSession] = usePersistentState<{ sessionId: string; token: string } | null>("devhub:studio-session", null);
  const [studioConnected, setStudioConnected] = useState(false);
  const [studioMessages, setStudioMessages] = useState<Array<{ id: string; payload: unknown; createdAt: number }>>([]);
  const [studioNodes, setStudioNodes] = useState<StudioNode[]>([]);
  const [treeStatus, setTreeStatus] = useState<{ phase: "idle" | "receiving" | "ready" | "empty"; chunks: number; count: number }>({ phase: "idle", chunks: 0, count: 0 });
  useEffect(() => {
    if (!studioSession) {
      setStudioConnected(false);
      setStudioMessages([]);
      setStudioNodes([]);
      setTreeStatus({ phase: "idle", chunks: 0, count: 0 });
      processedMessagesRef.current.clear();
      treeSnapshotRef.current = null;
      treeRequestedSessionRef.current = null;
      return;
    }
    processedMessagesRef.current.clear();
    treeSnapshotRef.current = null;
    treeRequestedSessionRef.current = null;
    setStudioMessages([]);
    setStudioNodes([]);
    setTreeStatus({ phase: "idle", chunks: 0, count: 0 });
    let active = true;
    const poll = async () => {
      try {
        const base = { sessionId: studioSession.sessionId, token: studioSession.token, actor: "web" };
        const statusResponse = await fetch("/connect/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "status", ...base }), cache: "no-store" });
        const statusData = await statusResponse.json();
        if (active) setStudioConnected(Boolean(statusResponse.ok && statusData.connected));
        const messagesResponse = await fetch("/connect/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "poll", ...base, target: "web" }), cache: "no-store" });
        const messagesData = await messagesResponse.json();
        if (active && messagesResponse.ok && Array.isArray(messagesData.messages) && messagesData.messages.length) {
          setStudioMessages((current) => [...current, ...messagesData.messages].slice(-500));
        }
      } catch {
        if (active) setStudioConnected(false);
      }
    };
    void poll();
    const timer = window.setInterval(poll, 1800);
    return () => { active = false; window.clearInterval(timer); };
  }, [studioSession]);
  const processedMessagesRef = useRef(new Set<string>());
  const treeSnapshotRef = useRef<{ requestId: string; nodes: Map<string, StudioNode> } | null>(null);
  const treeRequestedSessionRef = useRef<string | null>(null);

  useEffect(() => {
    for (const entry of studioMessages) {
      if (processedMessagesRef.current.has(entry.id)) continue;
      processedMessagesRef.current.add(entry.id);
      const payload = entry.payload as Record<string, unknown>;

      if (payload.type === "tree:chunk" && Array.isArray(payload.nodes)) {
        const requestId = typeof payload.requestId === "string" ? payload.requestId : "legacy";
        if (!treeSnapshotRef.current || treeSnapshotRef.current.requestId !== requestId) {
          treeSnapshotRef.current = { requestId, nodes: new Map<string, StudioNode>() };
        }
        const incoming = payload.nodes as StudioNode[];
        for (const node of incoming) treeSnapshotRef.current.nodes.set(node.id, node);
        const receivedCount = treeSnapshotRef.current.nodes.size;
        const chunkCount = Number(payload.chunkIndex) || 1;
        setTreeStatus({ phase: "receiving", chunks: chunkCount, count: receivedCount });
        if (payload.done === true) {
          const validatedNodes = [...treeSnapshotRef.current.nodes.values()];
          setStudioNodes(validatedNodes);
          setTreeStatus({ phase: validatedNodes.length > 0 ? "ready" : "empty", chunks: chunkCount, count: validatedNodes.length });
          treeSnapshotRef.current = null;
        }
      } else if (payload.type === "instance:added" && payload.node && typeof payload.node === "object") {
        const node = payload.node as StudioNode;
        setStudioNodes((current) => [...current.filter((item) => item.id !== node.id), node]);
      } else if (payload.type === "instance:removed" && typeof payload.objectId === "string") {
        setStudioNodes((current) => {
          const removed = new Set([payload.objectId as string]);
          let changed = true;
          while (changed) {
            changed = false;
            for (const node of current) {
              if (node.parentId && removed.has(node.parentId) && !removed.has(node.id)) {
                removed.add(node.id);
                changed = true;
              }
            }
          }
          return current.filter((node) => !removed.has(node.id));
        });
      } else if (payload.type === "property:changed" && typeof payload.objectId === "string" && typeof payload.property === "string") {
        setStudioNodes((current) => current.map((node) => node.id === payload.objectId
          ? { ...node, name: payload.property === "Name" ? String(payload.value) : node.name, properties: { ...(node.properties || {}), [payload.property as string]: payload.value } }
          : node));
      }
    }
  }, [studioMessages]);

  const sendStudioCommand = async (payload: unknown) => {
    if (!studioSession) return;
    const response = await fetch("/connect/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send", actor: "web", target: "plugin", sessionId: studioSession.sessionId, token: studioSession.token, payload }), cache: "no-store" });
    if (!response.ok) throw new Error((await response.json()).error || "Falha ao enviar comando.");
  };
  const requestStudioTree = async () => {
    treeSnapshotRef.current = null;
    setStudioNodes([]);
    await sendStudioCommand({ type: "tree:get", requestId: crypto.randomUUID() });
  };

  useEffect(() => {
    if (!studioSession || !studioConnected || treeRequestedSessionRef.current === studioSession.sessionId) return;
    treeRequestedSessionRef.current = studioSession.sessionId;
    void sendStudioCommand({ type: "tree:get", requestId: crypto.randomUUID() }).catch(() => {
      treeRequestedSessionRef.current = null;
    });
  }, [studioConnected, studioSession]);
  const setStudioProperty = async (objectId: string, property: string, value: unknown) => {
    await sendStudioCommand({ type: "property:set", requestId: crypto.randomUUID(), objectId, property, value });
  };
  const createStudioInstance = async (parentId: string, className: string, name: string) => {
    await sendStudioCommand({ type: "instance:create", requestId: crypto.randomUUID(), parentId, className, name });
  };
  const deleteStudioInstance = async (objectId: string) => {
    if (window.confirm("Excluir este objeto da Place? Esta ação não pode ser desfeita.")) await sendStudioCommand({ type: "instance:delete", requestId: crypto.randomUUID(), objectId });
  };
  const disconnectStudio = async () => {
    if (!studioSession) return;
    try {
      await fetch("/connect/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "disconnect", actor: "web", sessionId: studioSession.sessionId, token: studioSession.token }), cache: "no-store" });
    } finally {
      setStudioSession(null);
      setStudioConnected(false);
      setStudioMessages([]);
    }
  };
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const content = page === "Overview" ? <Overview go={setPage} studioConnected={studioConnected} /> : page === "Code Editor" ? <CodePage studioConnected={studioConnected} messages={studioMessages} sendCommand={sendStudioCommand} studioNodes={studioNodes} onSetProperty={setStudioProperty} onRefreshTree={requestStudioTree} /> : page === "UI Designer" ? <DesignerPage studioNodes={studioNodes} connected={studioConnected} /> : page === "UI Animator" ? <AnimatorPage /> : page === "Components" ? <ComponentsPage /> : page === "Project Explorer" ? <ExplorerPage nodes={studioNodes} connected={studioConnected} onRefresh={requestStudioTree} onSetProperty={setStudioProperty} onCreate={createStudioInstance} onDelete={deleteStudioInstance} /> : page === "Connect" ? <ConnectPage session={studioSession} onSessionChange={setStudioSession} connected={studioConnected} messages={studioMessages} treeStatus={treeStatus} onRequestTree={requestStudioTree} onDisconnect={disconnectStudio} /> : page === "AI Assistant" ? <AIAssistant /> : <SettingsPage />;
  return <div className="app-shell">{mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close menu" />}<aside className={"sidebar" + (mobileOpen ? " mobile-open" : "")}><div className="brand"><span>Dev<span>Hub</span></span><button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)}><X size={17} /></button></div><nav>{groups.map((group) => <div className="nav-group" key={group.title}><div className="nav-label">{group.title}</div>{group.items.map((item) => <button key={item.label} className={"nav-item" + (page === item.label ? " active" : "")} onClick={() => { setPage(item.label); setMobileOpen(false); }}><item.icon size={17} /><span>{pageLabels[item.label]}</span>{item.label === "Connect" && <i className="nav-dot" />}</button>)}</div>)}</nav><div className="sidebar-bottom"><div className="sidebar-status">{studioConnected ? <Pill tone="green">● Studio conectado</Pill> : <Pill tone="amber">● Studio desconectado</Pill>}<small>Conexão Roblox Studio</small></div><button className={"nav-item" + (page === "Settings" ? " active" : "")} onClick={() => setPage("Settings")}><Settings2 size={17} /> Settings</button></div></aside><main className="main-area"><header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-btn" onClick={() => setMobileOpen(true)}><Menu size={19} /></button><span>Ambiente</span><ChevronRight size={13} /><b>{pageLabels[page]}</b></div><div className="topbar-right"><label className="search-box"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ferramentas..." /><kbd>⌘ K</kbd></label><button className="icon-btn" title="Ajuda"><CircleHelp size={17} /></button></div></header><div className="main-scroll"><div className="content-container">{page === "Overview" && <div className="global-heading"><div className="kicker">DEVHUB / VISÃO GERAL</div><h1>Visão geral</h1><p>{descriptions.Overview}</p></div>}{content}</div></div></main></div>;
}
