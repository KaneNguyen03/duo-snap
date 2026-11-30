# Architecture

Duo Snap is one Next.js App Router app that serves both the UI and a tRPC API. This page describes the code as it is on `main`, not the target. The target is a proposal in [ADR 0007](adr/0007-cloudflare-target.md).

The rules below are enforced by [dependency-cruiser](../.dependency-cruiser.cjs) through `npm run arch:check`, which runs in CI. If a PR changes a boundary, it updates this page and adds an ADR in [`adr/`](adr/).

## Layers

| Layer | Path | What it is |
| --- | --- | --- |
| Routes | [`src/app/`](../src/app) | Next.js pages, layout, global CSS, the PWA manifest route |
| API adapter | [`src/app/api/trpc/[trpc]/route.ts`](../src/app/api/trpc/[trpc]/route.ts) | Mounts the tRPC router on `/api/trpc` with the fetch adapter |
| Components | [`src/components/`](../src/components) | Client UI. Today one component, `DuoSnapApp`, holds all UI state |
| tRPC client | [`src/trpc/react.tsx`](../src/trpc/react.tsx) | React Query provider and the typed `api` client |
| Server API | [`src/server/api/`](../src/server/api) | tRPC init, root router, `snap` router with zod input |
| Data access | [`src/server/db/`](../src/server/db) | Drizzle Postgres schema. Not imported by anything yet ([D1](#known-debts)) |

There is no hooks layer and no `lib/` or services layer yet. Browser state and the hooks that use it live inside the component.

## Dependency diagram

```mermaid
flowchart TD
  page["src/app/page.tsx"] --> components["src/components"]
  page --> trpcClient["src/trpc (client)"]
  apiRoute["src/app/api/trpc route"] --> serverApi["src/server/api"]
  components --> trpcClient
  trpcClient -. "import type AppRouter" .-> serverApi
  serverApi -. "allowed, not used yet" .-> db["src/server/db"]
  trpcClient == "HTTP /api/trpc" ==> apiRoute
```

Solid arrows are runtime imports that exist today. Dotted arrows are allowed but carry no runtime code: the client takes only the `AppRouter` type, and nothing imports the schema yet. The thick arrow is the network call, not an import.

## Allowed directions

| From | May import | Must not import | Rule in `.dependency-cruiser.cjs` |
| --- | --- | --- | --- |
| `src/app` pages and layout | components, trpc | `src/server` | `pages-not-to-server` |
| `src/app/api` | `src/server/api` | components, trpc, `src/server/db` | `api-routes-only-to-server-api` |
| `src/components` | trpc, other components | `src/app`; `src/server` except `import type` | `components-not-to-app`, `client-not-to-server-runtime` |
| `src/trpc` | `import type` from `src/server/api/root` | components, app; `src/server` at runtime | `trpc-client-not-to-components`, `client-not-to-server-runtime` |
| `src/server/api` | `src/server/db`, zod, tRPC server | app, components, trpc; `next`, `react`, `react-dom`; Node core modules | `server-not-to-ui`, `server-runtime-agnostic`, `server-no-node-core` |
| `src/server/db` | drizzle-orm | `src/server/api` and above; `next`, `react`, `react-dom`; Node core modules | `db-is-a-leaf`, `server-not-to-ui`, `server-runtime-agnostic`, `server-no-node-core` |

The config also rejects cycles (`no-circular`), orphans that Next.js does not load by file convention (`no-orphans`; Next files are exempt only where Next loads them: `nextSegmentConventions` in any `src/app` segment outside `_private` folders, `nextAppRootConventions` at `src/app/`, `nextSrcRootConventions` at `src/`), unresolvable imports (`not-to-unresolvable`), packages missing from `package.json` (`no-undeclared-packages`), and runtime imports of devDependencies from `src/` (`src-not-to-dev-deps`).

`npm run arch:probe` ([`scripts/arch-probe.mjs`](../scripts/arch-probe.mjs)) proves the gate: for each case it copies `src/`, `package.json`, `tsconfig.json` and `.dependency-cruiser.cjs` into a temporary directory, adds one forbidden import or one Next convention file there, runs `arch:check` in that copy, and checks that the expected rule fires or that the file passes. It never writes inside the repository, and it fails if `git status` changes while it runs. CI runs it after `arch:check` and then checks the checkout is clean. A new rule gets a probe.

## Side effects and I/O

| Effect | Where |
| --- | --- |
| `localStorage` read and write of all snaps | [`src/components/duo-snap-app.tsx:20-28`](../src/components/duo-snap-app.tsx#L20-L28) |
| File read to a data URL (`FileReader`) | [`src/components/duo-snap-app.tsx:51-61`](../src/components/duo-snap-app.tsx#L51-L61) |
| Clipboard write and a timer | [`src/components/duo-snap-app.tsx:33-37`](../src/components/duo-snap-app.tsx#L33-L37) |
| HTTP to `/api/trpc` (batched) | [`src/trpc/react.tsx`](../src/trpc/react.tsx) through `api.snap.*` hooks |
| Remote images from `images.unsplash.com` | seed data in [`src/server/api/routers/snap.ts`](../src/server/api/routers/snap.ts) and the demo snap in the component |
| Web font from Google Fonts (`next/font/google`, fetched at build) | [`src/app/layout.tsx:2`](../src/app/layout.tsx#L2) |
| Database | none yet; schema only |

The server API has no I/O today. `seed` returns constants and `createLocalPreview` echoes its input with a new id and timestamp.

## Known debts

Each item is later work. None is fixed in the PR that added this page.

| ID | Debt | Where |
| --- | --- | --- |
| D1 | Drizzle schema is dead code: nothing imports it, there is no client or migration, and it uses `pg-core` while the proposed target is D1 (SQLite). Allowed in `knownOrphanDebt` in `.dependency-cruiser.cjs` until wired. | [`src/server/db/schema.ts`](../src/server/db/schema.ts) |
| D2 | Snaps persist only in the browser's `localStorage`, so the two phones never see each other's snaps. Images are stored as base64 data URLs, which hits the storage quota after a few photos. | [`src/components/duo-snap-app.tsx:20-28`](../src/components/duo-snap-app.tsx#L20-L28) |
| D3 | `JSON.parse(...) as Snap[]` trusts stored data without validation, and storage is read during render once the seed arrives. | [`src/components/duo-snap-app.tsx:20-24`](../src/components/duo-snap-app.tsx#L20-L24) |
| D4 | `Snap` type is hand-written in the component and duplicates the router's output shape instead of using `inferRouterOutputs<AppRouter>`. | [`src/components/duo-snap-app.tsx:7`](../src/components/duo-snap-app.tsx#L7), [`src/server/api/routers/snap.ts`](../src/server/api/routers/snap.ts) |
| D5 | Seed data is hard-coded in the server router, and its fallbacks (`"DUO-2509"`, `"Kane × Love"`, streak `14`) are copied into the component. | [`src/server/api/routers/snap.ts:9-13`](../src/server/api/routers/snap.ts#L9-L13), [`src/components/duo-snap-app.tsx:34`](../src/components/duo-snap-app.tsx#L34), [`:80`](../src/components/duo-snap-app.tsx#L80), [`:99-100`](../src/components/duo-snap-app.tsx#L99-L100) |
| D6 | `const now = new Date()` at module scope, so seed timestamps freeze at server start. | [`src/server/api/routers/snap.ts:5`](../src/server/api/routers/snap.ts#L5) |
| D7 | `createLocalPreview` sends the whole base64 image to the server and back only to get an id and timestamp; `imageUrl` has no size limit. | [`src/server/api/routers/snap.ts:4`](../src/server/api/routers/snap.ts#L4), [`:15-23`](../src/server/api/routers/snap.ts#L15-L23) |
| D8 | No auth: every procedure is `publicProcedure` and the context is empty, while the product promise is "only two people see it". | [`src/server/api/trpc.ts`](../src/server/api/trpc.ts) |
| D9 | Swallowed errors: `mutateAsync` inside `FileReader.onload` and `clipboard.writeText` have no error handling; the seed query's error state is never shown. | [`src/components/duo-snap-app.tsx:33-37`](../src/components/duo-snap-app.tsx#L33-L37), [`:54-59`](../src/components/duo-snap-app.tsx#L54-L59) |
| D10 | One 127-line component mixes state, I/O, demo data and markup on very long lines; colours are inline hex values repeated across the component, `globals.css`, `layout.tsx` and the manifest route instead of Tailwind theme tokens. | [`src/components/duo-snap-app.tsx`](../src/components/duo-snap-app.tsx), [`src/app/globals.css`](../src/app/globals.css), [`src/app/manifest.webmanifest/route.ts`](../src/app/manifest.webmanifest/route.ts) |
| D11 | Three `<img>` tags trigger `@next/next/no-img-element` lint warnings. | [`src/components/duo-snap-app.tsx:104`](../src/components/duo-snap-app.tsx#L104), [`:110`](../src/components/duo-snap-app.tsx#L110), [`:115`](../src/components/duo-snap-app.tsx#L115) |
| D12 | Google dependencies the owner wants gone: `next/font/google`, the Google Stitch MCP setup (with a `GOOGLE_API_KEY` and a personal Windows path). | [`src/app/layout.tsx:2`](../src/app/layout.tsx#L2), [`.vscode/mcp.json`](../.vscode/mcp.json), [`docs/stitch-mcp.md`](stitch-mcp.md), [`.env.example`](../.env.example) |
| D13 | `eslint.config.mjs` pins `settings.react.version` because `eslint-plugin-react`'s version detection calls `context.getFilename`, which ESLint 10 removed. Drop the pin once the plugin supports ESLint 10. | [`eslint.config.mjs`](../eslint.config.mjs) |
| D14 | PWA manifest lists only the 48x48 favicon, so the app cannot be installed with a proper icon. | [`src/app/manifest.webmanifest/route.ts:10`](../src/app/manifest.webmanifest/route.ts#L10) |
| D15 | Unused font files from the Next.js starter: nothing references `GeistVF.woff` or `GeistMonoVF.woff`. | [`src/app/fonts/`](../src/app/fonts) |
| D16 | Tailwind scans `./src/pages/**`, which does not exist. | [`tailwind.config.ts:5`](../tailwind.config.ts#L5) |

## Decisions

See [`adr/`](adr/README.md).
