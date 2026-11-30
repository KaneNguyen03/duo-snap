# Architecture decision records

One file per decision, numbered in order. Copy [`0000-template.md`](0000-template.md) for a new one. A changed decision gets a new ADR that supersedes the old one. ADRs marked "inferred from the code" record decisions that were already in the code when the ADRs started; nobody wrote them down at the time.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-nextjs-app-router-monolith.md) | One Next.js App Router app serves UI and API | accepted, inferred from the code |
| [0002](0002-trpc-api-contract.md) | tRPC with zod input as the client–server contract | accepted, inferred from the code |
| [0003](0003-drizzle-schema.md) | Drizzle ORM for the database schema | accepted, inferred from the code |
| [0004](0004-browser-storage-mvp.md) | Browser `localStorage` as MVP persistence | accepted, inferred from the code |
| [0005](0005-tailwind-styling.md) | Tailwind CSS for styling | accepted, inferred from the code |
| [0006](0006-enforced-architecture-and-coderabbit.md) | Enforce layers with dependency-cruiser; CodeRabbit as an extra reviewer | accepted |
| [0007](0007-cloudflare-target.md) | Move to Cloudflare and drop Google services | proposed |
