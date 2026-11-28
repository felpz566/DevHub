# DevHub Studio Plugin

The Roblox Studio plugin connects Studio projects to the DevHub web workspace.

Planned responsibilities:

- Establish an authenticated session with the DevHub API.
- Read the supported parts of the Studio data model.
- Apply validated edits requested by the web workspace.
- Keep the connection resilient with heartbeats and reconnection handling.

The plugin will be implemented in Luau. Network permissions, authentication, and safe handling of destructive edits must be designed before enabling project writes.
