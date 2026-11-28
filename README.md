# DevHub

**An open-source development workspace for Roblox scripters and UI creators.**

DevHub connects a web-based development environment to Roblox Studio through a Studio plugin and a shared API.

## Goals

- **Code Editor:** edit Luau scripts with a powerful browser-based editor.
- **UI Designer:** create and configure Roblox interfaces visually.
- **UI Animator:** build interface animations with timelines, keyframes, easing, and live previews.
- **Project Explorer:** inspect and navigate the Roblox Studio data model.
- **DevHub AI:** understand project context and help create or modify scripts and instances.
- **Studio Sync:** synchronize changes between the web workspace and Roblox Studio.

## Architecture

```text
DevHub/
├── apps/
│   └── web/          # Next.js application
├── packages/
│   ├── shared/       # Shared types and utilities
│   ├── protocol/     # Web ↔ API ↔ Studio message contracts
│   └── ui/           # Shared UI components
├── plugin/           # Roblox Studio plugin (Luau)
├── docs/             # Architecture and development docs
└── turbo.json
```

## Getting started

Requirements: Node.js LTS and a package manager (npm is supported).

```bash
npm install
npm run dev
```

The web app runs at [http://localhost:3000](http://localhost:3000).

## Project status

DevHub is in its initial foundation phase. The first milestone is establishing the web workspace and shared project structure. Studio connectivity, synchronization, and editing features will be added incrementally.

## Contributing

Contributions are welcome. Please open an issue to discuss substantial changes before submitting a pull request.

## License

MIT
