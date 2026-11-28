# DevHub

**An open-source development workspace for Roblox scripters and UI creators.**

DevHub is a web-based toolkit designed to work alongside Roblox Studio through a Studio plugin and a shared API.

## Frontend preview

The first interactive frontend is now in place. It currently runs with local demo state and sample project data; no backend or live Studio connection is wired yet.

### Workspace tools

- **Overview:** workspace dashboard, tool shortcuts, and connection summary.
- **Code Editor:** Monaco-based Luau editor with syntax highlighting, sample scripts, and basic autocomplete suggestions.
- **UI Designer:** visual canvas with Frames, TextLabels, TextButtons, ImageLabels, toggles, and sliders; select elements and edit their names, text, size, position, color, and visibility.
- **UI Animator:** animation preview, timeline, keyframes, easing selection, and duration controls.
- **Components:** interactive previews for toggles, sliders, progress bars, notifications, cards, and buttons.
- **Project Explorer:** sample Roblox DataModel hierarchy and read-only property preview.
- **Connect:** connection status and setup instructions. The Studio plugin will initiate the connection from inside Roblox Studio.
- **Settings:** local editor and workspace preferences.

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

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

The web app runs at [http://localhost:3000](http://localhost:3000).

## Current limitations

The frontend is currently a prototype:
- UI edits, animation keyframes, settings, and code changes live in browser state only.
- The Project Explorer uses sample data.
- The Connect page displays a disconnected placeholder until the plugin/API handshake is implemented.
- Framework tools and AI assistant are intentionally deferred to a later phase.

## License

MIT
