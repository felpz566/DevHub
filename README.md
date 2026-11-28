# DevHub

**An open-source development workspace for Roblox scripters and UI creators.**

DevHub is a web-based toolkit designed to work alongside Roblox Studio through a Studio plugin and a shared API.

## Frontend preview

The web app includes a Supabase-backed pairing API, protected session tokens, an HTTP message queue, and browser-local project persistence. The Studio plugin provides one-time code pairing, a live Explorer snapshot, incremental instance/property events, and guarded commands for basic instance and script operations.

### Workspace tools

- **Overview:** workspace dashboard, tool shortcuts, and connection summary.
- **Code Editor:** Monaco-based Luau editor with syntax highlighting, sample scripts, and basic autocomplete suggestions.
- **UI Designer:** visual canvas with Frames, TextLabels, TextButtons, ImageLabels, toggles, and sliders; select elements and edit their names, text, size, position, color, and visibility.
- **UI Animator:** animation preview, timeline, keyframes, easing selection, and duration controls.
- **Components:** interactive previews for toggles, sliders, progress bars, notifications, cards, and buttons.
- **Project Explorer:** live Roblox DataModel hierarchy, search, instance creation/deletion, editable supported properties, and a lightweight viewport preview. MeshPart remains visible and editable but is intentionally not rendered in the viewport.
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

The web workspace is still evolving:
- Editor contents, UI elements, animation keyframes, and workspace preferences persist in the current browser using localStorage; cloud project sync is not implemented yet.
- The viewport is an approximate browser-side preview, not the Roblox rendering engine. MeshPart geometry, Terrain, CSG and complex assets are not rendered.
- Live Studio operations require the DevHub Studio plugin, HTTP Requests enabled in Studio, and the plugin running in the open Place. Script source access depends on Roblox plugin permissions.
- Framework tools and AI assistant are intentionally deferred to a later phase.

## Studio bridge status

- `POST /connect/api` creates sessions, consumes one-time pairing codes, renews plugin heartbeats, and queues messages for the web/plugin clients.
- After pairing, the plugin sends the DataModel snapshot in chunks.
- `DescendantAdded`, `DescendantRemoving`, and supported property-change signals keep the browser Explorer updated incrementally.
- The browser can create/delete basic instances and edit a restricted set of properties through the plugin. Core Roblox services cannot be deleted.
- Script writes require explicit approval in the Studio plugin and use a base hash to detect conflicting edits.
- Supabase tables are protected by RLS and accessed from the server with `SUPABASE_SECRET_KEY`.
- Pairing attempts are rate-limited; browser and plugin credentials are separate and only token hashes are stored.
- Message contracts are defined in `packages/protocol`.

## License

MIT
