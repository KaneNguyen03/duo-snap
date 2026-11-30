# Duo Snap agent instructions

## Architecture

Layers and allowed imports are in [`docs/architecture.md`](docs/architecture.md), decisions in [`docs/adr/`](docs/adr/README.md). `npm run arch:check` enforces them; CI fails on a forbidden import.

## Before handing a PR to review

1. Run `npm run lint`, `npm run typecheck` and `npm run arch:check`. If you touched `.dependency-cruiser.cjs`, also run `npm run arch:probe` and add a probe for any new rule.
2. Address every CodeRabbit comment: fix it, or reply on the thread with why not. Leave none unanswered.
3. If the PR changes a boundary (a new layer, a new allowed import, a rule in `.dependency-cruiser.cjs`, a new service or storage), update `docs/architecture.md` and add or supersede an ADR in the same PR. Fixing a debt listed there removes its row.

## Code comments

None, except licence headers, a rule forced by a dependency, platform, vendor or protocol with its link, lint suppressions with a reason after `--`, doc comments on a public API, and issue or RFC links for a constraint the code cannot express.
