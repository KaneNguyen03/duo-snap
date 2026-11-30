# 0007. Move to Cloudflare and drop Google services

- Status: proposed, for the owner to decide. No code has changed for it.
- Date: 2026-11-30

## Context

The owner plans to host Duo Snap on Cloudflare and use no Google services. Today the app is a Next.js monolith ([0001](0001-nextjs-app-router-monolith.md)) with no hosting config, browser-only persistence ([0004](0004-browser-storage-mvp.md)), an unwired Postgres schema ([0003](0003-drizzle-schema.md)), and these Google dependencies: `next/font/google` in [`src/app/layout.tsx`](../../src/app/layout.tsx) and the Google Stitch MCP design setup ([`.vscode/mcp.json`](../../.vscode/mcp.json), [`docs/stitch-mcp.md`](../stitch-mcp.md), `GOOGLE_API_KEY` in [`.env.example`](../../.env.example)).

## Decision (proposed)

| Today | Target on Cloudflare |
| --- | --- |
| Next.js app, no host chosen | Next.js on Cloudflare Workers through the OpenNext Cloudflare adapter |
| tRPC route handler in Next.js | Same router, run in the Worker; `src/server` stays free of Node-only APIs |
| `localStorage` snaps | Cloudflare D1 (SQLite) through Drizzle `sqlite-core` |
| Base64 images in `localStorage` | Cloudflare R2, uploads through signed URLs or a Worker route |
| No auth | Cloudflare Access or a session in D1/KV for the two members |
| `next/font/google` | Self-hosted font files via `next/font/local` |
| Google Stitch MCP | Removed; design work in a non-Google tool |
| Unsplash seed images | Seed images in R2 or removed |

## Consequences

If accepted: the Drizzle schema is ported to SQLite, the component's storage code moves behind tRPC procedures, and a later PR adds a `wrangler` config and deploy workflow. The dependency rules in `.dependency-cruiser.cjs` already keep `src/server` separate from UI code, which the Worker split needs. If rejected, this ADR is marked rejected and debts D2, D8 and D12 in [`architecture.md`](../architecture.md) still need another answer.
