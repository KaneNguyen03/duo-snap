# 0005. Tailwind CSS for styling

- Status: accepted, inferred from the code
- Date: 2026-11-30

## Context

A single designer-developer building a styled mobile-first UI quickly.

## Decision

Styling uses Tailwind CSS 3 utility classes ([`tailwind.config.ts`](../../tailwind.config.ts)) plus a small [`src/app/globals.css`](../../src/app/globals.css).

## Consequences

No component CSS files. The theme tokens in `tailwind.config.ts` are not used; colours are inline hex values repeated across files (debt D10).
