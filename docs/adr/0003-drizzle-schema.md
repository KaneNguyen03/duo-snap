# 0003. Drizzle ORM for the database schema

- Status: accepted, inferred from the code
- Date: 2026-11-30

## Context

The README plans hosted persistence so two phones share snaps, naming Supabase, Turso or Neon.

## Decision

The data model (couples, people, snaps) is a Drizzle schema in [`src/server/db/schema.ts`](../../src/server/db/schema.ts), written with `drizzle-orm/pg-core` for Postgres. `src/server/db` is the leaf of the server graph (`db-is-a-leaf`).

## Consequences

The schema is not wired to a client, migrations or any procedure yet (debt D1). Its Postgres dialect would need porting to `sqlite-core` if [0007](0007-cloudflare-target.md) is accepted with D1.
