# 0006. Enforce layers with dependency-cruiser; CodeRabbit as an extra reviewer

- Status: accepted
- Date: 2026-11-30

## Context

The owner wants tech debt and workarounds caught on every PR instead of piling up, and the layers written down. A reference repo that runs CodeRabbit on defaults keeps hitting the review rate limit.

## Decision

[`docs/architecture.md`](../architecture.md) describes the layers. [`.dependency-cruiser.cjs`](../../.dependency-cruiser.cjs) encodes the allowed directions, no cycles and no orphans, and `npm run arch:check` runs it in CI. `npm run arch:probe` injects each kind of forbidden import and each Next.js convention file to prove every rule can fire and no convention file is flagged. dependency-cruiser is pinned to v17 because v18 refuses to run on Node 25, which the owner uses locally; CI runs Node 24.

[`.coderabbit.yaml`](../../.coderabbit.yaml) runs CodeRabbit with the `assertive` profile, per-folder instructions from this architecture, the no-comments rule, and walkthrough extras (summary, poem, diagrams, effort estimate, labels, reviewers) turned off so the rate-limited reviews go to findings. CodeRabbit is not a required status check; the Opus QA review stays the merge gate.

## Consequences

A forbidden import fails CI. Loosening a rule shows up in review as a change to `.dependency-cruiser.cjs`. Builders must answer every CodeRabbit comment before handing a PR to review (see `CLAUDE.md`).
