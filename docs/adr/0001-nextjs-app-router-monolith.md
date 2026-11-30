# 0001. One Next.js App Router app serves UI and API

- Status: accepted, inferred from the code
- Date: 2026-11-30

## Context

The MVP needed a camera-first web UI and a small API, built and deployed by one person.

## Decision

A single Next.js 16 App Router project holds the pages ([`src/app/`](../../src/app)), the client UI ([`src/components/`](../../src/components)), and the API, mounted as a route handler at [`src/app/api/trpc/[trpc]/route.ts`](../../src/app/api/trpc/[trpc]/route.ts). The PWA manifest is a route handler too.

## Consequences

One build and one deploy. The API lives in the same process as page rendering, so moving it to a separate runtime (see [0007](0007-cloudflare-target.md)) depends on `src/server` staying free of UI, Next.js, React and Node core imports, which the `server-not-to-ui`, `server-runtime-agnostic` and `server-no-node-core` rules enforce.
