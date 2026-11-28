"use client";

import { useState } from "react";

type Section =
  | "dashboard"
  | "editor"
  | "designer"
  | "animator"
  | "components"
  | "explorer"
  | "assistant"
  | "connect"
  | "settings";

const navigation: { id: Section; label: string; icon: string; group: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "⌂", group: "Workspace" },
  { id: "editor", label: "Code Editor", icon: "⌘", group: "Workspace" },
  { id: "designer", label: "UI Designer", icon: "▧", group: "Creation" },
  { id: "animator", label: "UI Animator", icon: "◷", group: "Creation" },
  { id: "components", label: "Components", icon: "▦", group: "Creation" },
  { id: "explorer", label: "Explorer", icon: "⌘", group: "Project" },
  { id: "assistant", label: "AI Assistant", icon: "✳", group: "Project" },
];

const sectionInfo: Record<Section, { title: string; description: string }> = {
  dashboard: { title: "Dashboard", description: "Your Roblox development workspace at a glance." },
  editor: { title: "Code Editor", description: "A dedicated workspace for your Luau scripts." },
  designer: { title: "UI Designer", description: "Design interfaces visually and prepare them for Studio." },
  animator: { title: "UI Animator", description: "Create polished interface animations with keyframes." },
  components: { title: "Components", description: "A growing library of reusable Roblox UI components." },
  explorer: { title: "Project Explorer", description: "Browse the hierarchy and inspect your Studio project." },
  assistant: { title: "AI Assistant", description: "An assistant that will understand your project context." },
  connect: { title: "Connect to Studio", description: "Manage the connection between DevHub and Roblox Studio." },
  settings: { title: "Settings", description: "Manage your workspace preferences." },
};

function Icon({ children }: { children: string }) {
  return <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center text-[17px] leading-none">{children}</span>;
}

function StatusDot({ connected = false }: { connected?: boolean }) {
  return <span className={`inline-block h-2 w-2 rounded-full ${connected ? "bg-emerald-400" : "bg-zinc-500"}`} />;
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-white/[0.075] bg-[#111318] ${className}`}>{children}</section>;
}

function StatCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: string }) {
  return (
    <Panel className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-400">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.045] text-lg text-violet-300">{icon}</span>
      </div>
      <div className="mt-5 text-3xl font-semibold tracking-tight text-zinc-100">{value}</div>
      <p className="mt-1 text-xs text-zinc-500">{detail}</p>
    </Panel>
  );
}

function EmptyWorkspace({ icon, title, description, action, onAction }: { icon: string; title: string; description: string; action: string; onAction?: () => void }) {
  return (
    <div className="flex min-h-[390px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111318]/60 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/15 bg-violet-400/[0.08] text-2xl text-violet-300">{icon}</div>
      <h3 className="mt-5 text-lg font-semibold text-zinc-100">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">{description}</p>
      <button onClick={onAction} className="mt-6 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/10">{action}</button>
    </div>
  );
}

export default function Home() {
  const [active, setActive] = useState<Section>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectName, setProjectName] = useState("Meu projeto Roblox");
  const [prompt, setPrompt] = useState("");
  const [toast, setToast] = useState("");

  const navigate = (section: Section) => {
    setActive(section);
    setMobileOpen(false);
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  const info = sectionInfo[active];

  const sidebar = (
    <aside className="flex h-full w-[258px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0d0f13]">
      <div className="flex h-[72px] items-center gap-3 border-b border-white/[0.07] px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-sm font-bold text-white shadow-lg shadow-violet-950/30">D</div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight text-white">DevHub</div>
          <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-600">Roblox workspace</div>
        </div>
        <span className="ml-auto rounded-md border border-white/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-zinc-500">BETA</span>
      </div>

      <div className="px-3 pt-5">
        <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">Workspace</div>
        {navigation.filter((item) => item.group === "Workspace").map((item) => (
          <button key={item.id} onClick={() => navigate(item.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active === item.id ? "bg-violet-500/15 font-medium text-violet-200" : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100"}`}>
            <Icon>{item.icon}</Icon>{item.label}
            {item.id === "dashboard" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400" />}
          </button>
        ))}
        <div className="mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">Creation</div>
        {navigation.filter((item) => item.group === "Creation").map((item) => (
          <button key={item.id} onClick={() => navigate(item.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active === item.id ? "bg-violet-500/15 font-medium text-violet-200" : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100"}`}>
            <Icon>{item.icon}</Icon>{item.label}
          </button>
        ))}
        <div className="mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">Project</div>
        {navigation.filter((item) => item.group === "Project").map((item) => (
          <button key={item.id} onClick={() => navigate(item.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active === item.id ? "bg-violet-500/15 font-medium text-violet-200" : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100"}`}>
            <Icon>{item.icon}</Icon>{item.label}
          </button>
        ))}
      </div>

      <div className="mt-auto px-3 pb-4">
        <div className="mb-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-300"><StatusDot /> Studio desconectado</div>
          <p className="mt-2 text-[11px] leading-5 text-zinc-600">Abra o plugin DevHub no Roblox Studio para iniciar uma sessão.</p>
        </div>
        <button onClick={() => navigate("connect")} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition ${active === "connect" ? "bg-violet-500 text-white shadow-lg shadow-violet-950/30" : "bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"}`}>
          <Icon>↔</Icon>Conectar
          <span className="ml-auto text-[10px] opacity-70">Studio</span>
        </button>
        <button onClick={() => navigate("settings")} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active === "settings" ? "bg-white/10 text-white" : "text-zinc-500 hover:bg-white/[0.045] hover:text-zinc-200"}`}>
          <Icon>⚙</Icon>Settings
        </button>
        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] px-2 pt-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-semibold text-white">F</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-zinc-200">DevHub workspace</div>
            <div className="text-[10px] text-zinc-600">Free workspace</div>
          </div>
          <span className="text-zinc-600">···</span>
        </div>
      </div>
    </aside>
  );

  return (
    <main className="min-h-screen bg-[#090b0f] text-zinc-100">
      <div className="flex min-h-screen">
        <div className="hidden lg:block">{sidebar}</div>
        {mobileOpen && <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[280px]" onClick={(event) => event.stopPropagation()}>{sidebar}</div></div>}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/[0.07] bg-[#090b0f]/90 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 lg:hidden" aria-label="Abrir menu">☰</button>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-zinc-100">{info.title}</div>
                <div className="hidden truncate text-[11px] text-zinc-600 sm:block">{info.description}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 sm:flex">
                <StatusDot />
                <span className="text-[11px] text-zinc-500">Studio offline</span>
              </div>
              <button onClick={() => navigate("connect")} className="rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20">Conectar Studio</button>
              <button onClick={() => navigate("settings")} className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] text-zinc-400 hover:bg-white/5" aria-label="Configurações">⚙</button>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1500px] flex-1 p-4 sm:p-7 xl:p-9">
            {active === "dashboard" && (
              <div className="space-y-7">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-[0.17em] text-violet-300">Overview</div>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Bem-vindo ao DevHub.</h1>
                    <p className="mt-2 text-sm text-zinc-500">Tudo o que você precisa para criar no Roblox, em um só lugar.</p>
                  </div>
                  <button onClick={() => navigate("connect")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-400">↔ Conectar ao Roblox Studio</button>
                </div>

                <Panel className="overflow-hidden">
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/15 bg-amber-400/[0.08] text-xl text-amber-300">⌁</div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold text-zinc-100">Roblox Studio</h2>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700/70 bg-zinc-800/50 px-2.5 py-1 text-[10px] font-medium text-zinc-400"><StatusDot /> Não conectado</span>
                        </div>
                        <p className="mt-1 max-w-xl text-sm leading-6 text-zinc-500">A conexão é iniciada pelo plugin dentro do Roblox Studio. Quando o plugin estiver ativo, o status e as informações da sessão aparecerão aqui.</p>
                      </div>
                    </div>
                    <button onClick={() => navigate("connect")} className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/[0.08]">Ver conexão <span className="ml-2 text-zinc-500">→</span></button>
                  </div>
                  <div className="grid grid-cols-2 border-t border-white/[0.07] sm:grid-cols-4">
                    {[["Plugin", "Aguardando"], ["Sessão", "—"], ["Projeto", "—"], ["Último sinal", "—"]].map(([label, value]) => (
                      <div key={label} className="border-r border-white/[0.06] px-5 py-4 last:border-r-0">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-600">{label}</div>
                        <div className="mt-1.5 text-xs font-medium text-zinc-400">{value}</div>
                      </div>
                    ))}
                  </div>
                </Panel>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Scripts sincronizados" value="0" detail="Aguardando conexão com Studio" icon="⌘" />
                  <StatCard label="Elementos de UI" value="0" detail="Nenhum elemento importado" icon="▧" />
                  <StatCard label="Animações" value="0" detail="Seu próximo movimento começa aqui" icon="◷" />
                  <StatCard label="Componentes" value="0" detail="Biblioteca pronta para crescer" icon="▦" />
                </div>

                <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
                  <Panel className="p-5 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div><h2 className="font-semibold">Seu workspace</h2><p className="mt-1 text-xs text-zinc-500">Acesse rapidamente as ferramentas do DevHub.</p></div>
                      <span className="text-xs text-zinc-600">04 ferramentas</span>
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {[
                        ["⌘", "Code Editor", "Editor avançado para scripts Luau.", "editor"],
                        ["▧", "UI Designer", "Monte interfaces visualmente.", "designer"],
                        ["◷", "UI Animator", "Anime suas interfaces com keyframes.", "animator"],
                        ["▦", "Components", "Explore componentes reutilizáveis.", "components"],
                      ].map(([icon, title, desc, id]) => (
                        <button key={id} onClick={() => navigate(id as Section)} className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-left transition hover:border-violet-400/30 hover:bg-violet-400/[0.04]">
                          <div className="flex items-center justify-between"><span className="text-lg text-violet-300">{icon}</span><span className="text-zinc-700 transition group-hover:translate-x-1 group-hover:text-violet-300">↗</span></div>
                          <div className="mt-3 text-sm font-semibold text-zinc-200">{title}</div>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">{desc}</p>
                        </button>
                      ))}
                    </div>
                  </Panel>
                  <Panel className="p-5 sm:p-6">
                    <h2 className="font-semibold">Comece por aqui</h2>
                    <p className="mt-1 text-xs text-zinc-500">Configure seu ambiente de desenvolvimento.</p>
                    <div className="mt-5 space-y-4">
                      {[
                        ["01", "Instale o plugin DevHub", "O plugin será instalado pelo Roblox Studio."],
                        ["02", "Abra a aba Conectar", "Acompanhe o status da sua sessão."],
                        ["03", "Comece a desenvolver", "Use as ferramentas com seu projeto conectado."],
                      ].map(([number, title, desc], index) => (
                        <div key={number} className="flex gap-3">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[10px] font-semibold text-zinc-400">{number}</div>
                          <div className="flex-1 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0">
                            <div className="text-xs font-medium text-zinc-300">{title}</div>
                            <p className="mt-1 text-[11px] leading-5 text-zinc-600">{desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => navigate("connect")} className="mt-5 w-full rounded-xl border border-violet-400/20 bg-violet-500/10 py-2.5 text-xs font-medium text-violet-200 hover:bg-violet-500/15">Abrir Conectar Studio →</button>
                  </Panel>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700"><span>DevHub Preview · Early access</span><span>Feito para a comunidade de desenvolvedores Roblox.</span></div>
              </div>
            )}

            {active === "connect" && (
              <div className="mx-auto max-w-4xl space-y-6">
                <div><div className="text-xs font-medium uppercase tracking-[0.17em] text-violet-300">Studio Bridge</div><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Conectar ao Roblox Studio</h1><p className="mt-2 text-sm text-zinc-500">A conexão começa no plugin DevHub, diretamente dentro do Roblox Studio.</p></div>
                <Panel className="overflow-hidden">
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-2xl">⌁</div>
                        <div><div className="text-sm font-semibold">Roblox Studio</div><div className="mt-1 flex items-center gap-2 text-xs text-zinc-500"><StatusDot /> Desconectado</div></div>
                      </div>
                      <span className="rounded-full border border-zinc-700/70 bg-zinc-800/50 px-3 py-1.5 text-[11px] text-zinc-400">Aguardando plugin</span>
                    </div>
                    <div className="my-7 h-px bg-white/[0.07]" />
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[["Status da conexão", "Offline"], ["Plugin", "Aguardando"], ["Projeto ativo", "Nenhum projeto"], ["Tempo conectado", "—"], ["Latência", "—"], ["Último heartbeat", "—"]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/[0.06] bg-black/10 p-4"><div className="text-[10px] uppercase tracking-wider text-zinc-600">{label}</div><div className="mt-2 text-sm font-medium text-zinc-300">{value}</div></div>)}
                    </div>
                  </div>
                </Panel>
                <Panel className="p-6 sm:p-7">
                  <h2 className="font-semibold">Como conectar</h2>
                  <p className="mt-1 text-xs text-zinc-500">Não é necessário iniciar a conexão pelo site.</p>
                  <div className="mt-6 grid gap-5 sm:grid-cols-3">
                    {[["01", "Abra o Roblox Studio", "Inicie o Studio e abra o projeto que deseja conectar."], ["02", "Abra o plugin DevHub", "Na barra de plugins, selecione o DevHub."], ["03", "Inicie a conexão", "Use a opção Conectar no painel do plugin."]].map(([n, title, desc]) => <div key={n}><div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-semibold text-violet-300">{n}</div><div className="text-sm font-medium text-zinc-200">{title}</div><p className="mt-2 text-xs leading-5 text-zinc-500">{desc}</p></div>)}
                  </div>
                  <div className="mt-7 rounded-xl border border-amber-400/10 bg-amber-400/[0.04] p-4">
                    <div className="flex gap-3"><span className="text-amber-300">ⓘ</span><div><div className="text-xs font-semibold text-amber-200">Plugin ainda em desenvolvimento</div><p className="mt-1 text-xs leading-5 text-zinc-500">Esta tela já está preparada para exibir o estado real da conexão. A comunicação com o plugin, autenticação e atualização das estatísticas ainda serão implementadas. Nenhuma conexão fictícia será exibida como ativa.</p></div></div>
                  </div>
                </Panel>
              </div>
            )}

            {active === "editor" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Code Editor</h1><p className="mt-2 text-sm text-zinc-500">Um espaço de trabalho dedicado a Luau.</p></div><EmptyWorkspace icon="⌘" title="Seu editor Luau começa aqui" description="Quando o DevHub estiver conectado ao Roblox Studio, seus scripts poderão aparecer aqui para edição e sincronização." action="Conectar ao Studio" onAction={() => navigate("connect")} /></div>}
            {active === "designer" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">UI Designer</h1><p className="mt-2 text-sm text-zinc-500">Crie interfaces Roblox com precisão visual.</p></div><div className="grid gap-4 md:grid-cols-[1fr_280px]"><EmptyWorkspace icon="▧" title="Canvas de interface" description="O editor visual permitirá adicionar Frames, TextLabels, ImageLabels, botões, layouts e constraints." action="Ver conexão" onAction={() => navigate("connect")} /><Panel className="p-5"><h3 className="text-sm font-semibold">Ferramentas planejadas</h3><div className="mt-4 space-y-3 text-xs text-zinc-500">{["Hierarquia de elementos", "Propriedades e dimensões", "Layouts e constraints", "Preview responsivo", "Sincronização com Studio"].map((x) => <div key={x} className="flex items-center gap-2"><span className="text-violet-300">✦</span>{x}</div>)}</div></Panel></div></div>}
            {active === "animator" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">UI Animator</h1><p className="mt-2 text-sm text-zinc-500">Animações de interface com timeline, keyframes e easing.</p></div><EmptyWorkspace icon="◷" title="Timeline de animação" description="Crie sequências para propriedades de UI, visualize o resultado e sincronize as animações com Roblox Studio." action="Conectar ao Studio" onAction={() => navigate("connect")} /></div>}
            {active === "components" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Component Library</h1><p className="mt-2 text-sm text-zinc-500">Componentes reutilizáveis para acelerar a criação de interfaces.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[["Toggle", "Alternância de estado"], ["Slider", "Controle de valores"], ["Dropdown", "Seleção de opções"], ["Notification", "Avisos e alertas"], ["Progress Bar", "Progresso de tarefas"], ["Tabs", "Navegação por abas"]].map(([name, desc]) => <Panel key={name} className="p-5"><div className="flex items-center justify-between"><div className="text-sm font-semibold">{name}</div><span className="rounded-md border border-white/10 px-2 py-1 text-[9px] text-zinc-500">PLANEJADO</span></div><p className="mt-2 text-xs text-zinc-500">{desc}</p></Panel>)}</div></div>}
            {active === "explorer" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Project Explorer</h1><p className="mt-2 text-sm text-zinc-500">A estrutura do seu jogo, organizada em uma única visão.</p></div><Panel className="p-5"><div className="flex items-center gap-2 border-b border-white/[0.07] pb-4"><span className="text-violet-300">⌘</span><span className="text-sm font-medium">Explorer</span><span className="ml-auto text-[10px] text-zinc-600">0 instâncias</span></div><div className="flex min-h-[300px] flex-col items-center justify-center text-center"><div className="text-3xl text-zinc-700">⌁</div><div className="mt-3 text-sm font-medium text-zinc-300">Nenhum projeto conectado</div><p className="mt-2 max-w-sm text-xs leading-5 text-zinc-600">Conecte o plugin pelo Roblox Studio para visualizar Workspace, ReplicatedStorage, ServerScriptService e outros serviços.</p><button onClick={() => navigate("connect")} className="mt-5 rounded-lg bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/20">Abrir conexão</button></div></Panel></div>}
            {active === "assistant" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">AI Assistant</h1><p className="mt-2 text-sm text-zinc-500">Um assistente que entende seu projeto Roblox.</p></div><Panel className="flex min-h-[480px] flex-col p-5 sm:p-7"><div className="flex flex-1 flex-col items-center justify-center text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-2xl text-violet-300">✳</div><h2 className="mt-4 text-lg font-semibold">O que vamos construir?</h2><p className="mt-2 max-w-md text-xs leading-5 text-zinc-500">A IA poderá analisar a hierarquia do seu projeto e ajudar a criar scripts, instâncias e sistemas.</p><div className="mt-6 flex flex-wrap justify-center gap-2">{["Criar um RemoteEvent", "Analisar um script", "Explicar a hierarquia"].map((x) => <button key={x} onClick={() => setPrompt(x)} className="rounded-full border border-white/10 px-3 py-2 text-[11px] text-zinc-400 hover:border-violet-400/30 hover:text-zinc-200">{x}</button>)}</div></div><form onSubmit={(e) => { e.preventDefault(); if (prompt.trim()) notify("O assistente será conectado ao contexto do Studio em uma próxima etapa."); }} className="flex gap-2 rounded-xl border border-white/10 bg-black/20 p-2"><input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Peça algo sobre seu projeto..." className="min-w-0 flex-1 bg-transparent px-2 text-sm text-zinc-200 outline-none placeholder:text-zinc-600" /><button className="rounded-lg bg-violet-500 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-400">Enviar</button></form></Panel></div>}
            {active === "settings" && <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Settings</h1><p className="mt-2 text-sm text-zinc-500">Preferências do seu workspace DevHub.</p></div><Panel className="max-w-2xl p-6"><h2 className="font-semibold">Workspace</h2><label className="mt-5 block text-xs text-zinc-500">Nome do projeto padrão</label><input value={projectName} onChange={(e) => setProjectName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm outline-none focus:border-violet-400/40" /><p className="mt-2 text-[11px] text-zinc-600">Este nome será usado como referência visual até a conexão com Studio estar disponível.</p><button onClick={() => notify("Preferências salvas nesta sessão.")} className="mt-5 rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-400">Salvar alterações</button></Panel></div>}
          </div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl border border-white/10 bg-[#191b22] px-4 py-3 text-xs text-zinc-200 shadow-2xl">{toast}</div>}
    </main>
  );
}
