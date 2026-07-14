---
name: Discord bot pattern
description: How to host a Discord bot in this workspace when no dedicated artifact type exists for it.
---

There is no `createArtifact` type for chat bots / background workers (only expo, openscad, react-vite, slides, video-js).

**Approach:** start the bot client from within an existing always-on service's entrypoint (e.g. `artifacts/api-server/src/index.ts`) rather than creating a new artifact or a new custom workflow. It rides the existing workflow's process lifecycle and restarts.

**Why:** avoids `DUPLICATE_PREVIEW_PATH`/unsupported-artifact-type issues, and a bot has no preview UI to serve anyway — it just needs a persistent process.

**How to apply:** put bot-specific code in a subdirectory of the host service (e.g. `src/discord/`), guard startup on required env/secrets being present (log + skip rather than crash if missing), and call the start function once after the host service begins listening.

**Common Discord setup gotchas:**
- Login fails with "Used disallowed intents" → the Developer Portal's "Message Content Intent" toggle (Bot tab → Privileged Gateway Intents) isn't enabled yet.
- Channel fetch fails with "Missing Access" (403) → bot hasn't been invited to the server, or lacks View Channel/Send Messages perms on that channel. Generate an invite link via `GET /oauth2/applications/@me` (with the bot token) to get the client ID, then build `https://discord.com/api/oauth2/authorize?client_id=<id>&permissions=<perm-int>&scope=bot`.
- Users often paste a full channel URL (`https://discord.com/channels/<guild>/<channel>`) instead of the raw numeric ID — parse leniently by extracting the trailing numeric segment.
