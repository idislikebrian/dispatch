# Office Phase 2 — implementation milestone 1

Status: isolated development branch; synthetic/local verification only.

## Scope

This milestone adds observation contracts for:

1. active objectives linked to Linear identifiers, owners, progress, blockers, source, and freshness;
2. scheduled-job inventory and latest execution receipt;
3. agent-to-agent coordination records and handoff/acknowledgment timestamps;
4. execution receipts that separate delivery, acknowledgment, execution, and verification;
5. resource-health observations compatible with memory/swap and heartbeat monitoring.

The API is observation-only. It does not schedule jobs, execute commands, send interrupts, or infer completion from a calendar or HTTP response.

## Read surfaces

- `GET /api/objectives`
- `GET /api/jobs`
- `GET /api/coordination`
- `GET /api/execution/receipts`
- `GET /api/resources`

All surfaces require authenticated telemetry read access and return `availability: unavailable` when no observed rows exist. No synthetic records are seeded.

## Data rules

- Missing values are `null` plus an explicit unavailable reason; zero is only a measured zero.
- Every observation carries source and provenance: measured, provider-reported, estimated, or unavailable.
- A receipt at `executed` is not `verified`; verification requires an explicit read-back evidence reference.
- Schedules describe intent and next-run metadata. Dispatch does not become a scheduler.
- Fixtures belong in tests only and must not appear in production views.

## Acceptance criteria

- Prisma schema and additive migration are syntactically valid; migration is not applied by this branch.
- Synthetic tests cover unavailable states, bounded progress, and execution/verification separation.
- API routes are session/identity-authenticated through the existing telemetry-read boundary.
- Existing signed telemetry routes and PRs #11/#12 are untouched.
- No seed data, production credentials, deployment, Gateway reload, or paid infrastructure is used.

## Next slice

Add authenticated observation-ingest endpoints with agent/objective scope and idempotent receipt correlation, then build modular Office panels from these read contracts. Keep the existing JUNE collector as the only token polling source.
