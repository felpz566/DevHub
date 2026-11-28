const tools = [
  {
    name: "Code Editor",
    description: "Write and manage Luau scripts in a focused workspace.",
    status: "Planned",
  },
  {
    name: "UI Designer",
    description: "Build Roblox interfaces with visual components and properties.",
    status: "Planned",
  },
  {
    name: "UI Animator",
    description: "Create interface animations with keyframes and easing.",
    status: "Planned",
  },
  {
    name: "Project Explorer",
    description: "Browse your Roblox Studio hierarchy from the web.",
    status: "Planned",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8 sm:px-10">
      <header className="flex items-center justify-between border-b border-white/10 pb-6">
        <a href="/" className="text-lg font-semibold tracking-tight">
          Dev<span className="text-violet-400">Hub</span>
        </a>
        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">
          Open source · Early development
        </span>
      </header>

      <section className="flex flex-1 flex-col justify-center py-20">
        <p className="mb-4 text-sm font-medium tracking-wide text-violet-300">
          THE WORKSPACE FOR ROBLOX CREATORS
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          Build better Roblox experiences.
          <span className="text-zinc-500"> All in one workspace.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
          A connected toolkit for scripters and UI creators — from Luau editing
          to interface design, animation, and Roblox Studio synchronization.
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {tools.map((tool) => (
            <article
              key={tool.name}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-violet-400/40"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-medium">{tool.name}</h2>
                <span className="text-xs text-zinc-500">{tool.status}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {tool.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 pt-5 text-sm text-zinc-500">
        DevHub is being built in the open. Made for the Roblox developer
        community.
      </footer>
    </main>
  );
}
