# Architecture

## High-level flow

```text
Roblox Studio Plugin ⇄ DevHub API ⇄ Next.js Web App
                            ⇅
                     Shared Protocol
```

## Initial boundaries

- `apps/web`: user-facing Next.js application.
- `packages/shared`: common platform types and constants.
- `packages/protocol`: versioned messages exchanged between services and the Studio plugin.
- `packages/ui`: reusable web UI components.
- `plugin`: Roblox Studio integration, written in Luau.
- `docs`: technical decisions and implementation notes.

## First milestone: connection foundation

1. Define session creation and authentication.
2. Define a versioned plugin handshake.
3. Add heartbeat and reconnect behavior.
4. Expose a read-only Studio project snapshot.
5. Add explicit confirmation for destructive operations.

The web app must not assume a plugin is connected until the API confirms an authenticated session.
