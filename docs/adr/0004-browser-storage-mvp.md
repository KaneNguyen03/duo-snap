# 0004. Browser localStorage as MVP persistence

- Status: accepted, inferred from the code
- Date: 2026-11-30

## Context

The README says new snaps are kept in the browser "so the UI can be tested immediately", before any hosted database exists.

## Decision

[`DuoSnapApp`](../../src/components/duo-snap-app.tsx) loads the seed from tRPC, then reads and writes all snaps, including uploaded images as base64 data URLs, under the `localStorage` key `duo-snap.local-snaps`.

## Consequences

Testable with no backend. Snaps never leave the device, so the couple cannot see each other's snaps, and storage quota limits the number of photos (debts D2, D3). Replacing it means a server-side store and an image store; see [0007](0007-cloudflare-target.md).
