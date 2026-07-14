# Hype Bot

A goofy, high-energy Discord bot ("Raid bot") that hypes up a gaming server with hourly one-liners, chat commands, and real AI-powered replies.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000), which also starts the Discord bot
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required secrets: `DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_ID` (channel for hourly posts), `GROQ_API_KEY` (free tier, powers AI replies)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/discord/bot.ts` — Discord client, hourly loop, chat commands (`!joke`, `!hype`, `!jokecount`, `!ask`, @mention)
- `artifacts/api-server/src/discord/jokes.ts` — canned hype one-liners + the online greeting line
- `artifacts/api-server/src/discord/ai.ts` — Groq (free tier) call for real AI replies, in the bot's hype persona

## Architecture decisions

- The Discord bot runs inside the existing `api-server` process (started from `index.ts`) rather than as a separate artifact — it's a background worker, not a UI, so it rides the api-server's workflow instead of needing its own.
- AI replies use Groq's free-tier API (OpenAI-compatible `fetch` call, no SDK) instead of Replit's AI Integrations proxy, since the user declined the account upgrade needed for that proxy.

## Product

- Posts a random hype one-liner to a configured Discord channel every hour.
- Responds to `!joke` / `!hype` (random one-liner), `!jokecount` (how many are loaded).
- Responds to `!ask <question>` or an @mention with a real AI-generated in-character reply (via Groq).
- Greets the channel with its catchphrase ("wsg lets rob bank boys" — l1vexcz's idea) when it comes online.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Discord bot setup requires: "Message Content Intent" enabled in the Discord Developer Portal, and the bot invited to the server with View Channel + Send Messages + Read Message History permissions — otherwise login/channel fetch fails.
- `DISCORD_CHANNEL_ID` is parsed leniently — accepts either a raw channel ID or a full `https://discord.com/channels/.../<id>` URL.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
