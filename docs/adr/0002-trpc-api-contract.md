# 0002. tRPC with zod input as the client–server contract

- Status: accepted, inferred from the code
- Date: 2026-11-30

## Context

Client and server are both TypeScript in one repo, and the README names end-to-end type safety as a goal.

## Decision

The API is a tRPC v11 router ([`src/server/api/root.ts`](../../src/server/api/root.ts)) with zod-validated input. The browser uses `@trpc/react-query` with React Query ([`src/trpc/react.tsx`](../../src/trpc/react.tsx)) and takes only the `AppRouter` type from the server, never server code.

## Consequences

Type changes on the server break the client at compile time. Client code must import `src/server` with `import type` only (`client-not-to-server-runtime`). Non-TypeScript clients would need a separate HTTP contract. The component still duplicates the output type by hand (debt D4).
