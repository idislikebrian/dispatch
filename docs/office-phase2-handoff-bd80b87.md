# Dispatch Office Phase 2 handoff

status: isolated release-readiness handoff
branch: `office-phase2-objectives`
head: `bd80b87`
upstream baseline: `origin/main` at `d88b436`
Linear: COB-836 remains **In Progress**; reporter compatibility remains separate under COB-838

## scope

This handoff contains the additive Phase 2 observation, correlation, Objectives,
and read-only classification work. It does not contain production credentials,
deployment instructions, Gateway changes, runtime activation, or migration
execution against a shared database.

## commit inventory

- `464a23f` — merge reviewed `origin/main` at `d88b436`
- `b8487a0` — authenticated observation ingest, execution receipt correlation,
  Objectives API/interface, classification endpoint, authorization matrix
- `b5017fd` — Linear source URLs/upstream IDs and evidence-linked objective receipts
- `bd80b87` — this handoff, acceptance plan, and historical classification inventory

## migration inventory

The branch contains these 12 repository migrations. The final migration is
additive and remains unapplied outside a disposable rehearsal:

1. `20260220181620_init_user_workspace_logentry`
2. `20260220183955_add_updated_at_cascade`
3. `20261124175650_dispatch_staging_baseline`
4. `20261124190000_reconcile_hosted_catalog`
5. `20261124193000_agent_management`
6. `20261124200000_secure_agent_enrollment`
7. `20261124201000_enrollment_request_dedupe`
8. `20261125162000_linear_issue_snapshots`
9. `20261126110000_office_data_integrity`
10. `20261126130000_office_classification_indexes`
11. `20261126173000_office_phase2_foundations`
12. `20261127110000_phase2_upstream_objective_identity`

The Phase 2 migration adds nullable unique `LinearIssueSnapshot.upstreamId`,
nullable `DispatchObjective.projectName`, and `LinearSyncState`. Existing
snapshot identifiers remain supported; no historical records are rewritten by
the migration.

## verification evidence

Passed in the isolated worktree:

```text
npm run test:synthetic   44/44 passed
npx tsc --noEmit -p .    passed
git diff --check         passed
```

Disposable PostgreSQL 16 rehearsal:

```text
12/12 migrations applied
prisma migrate status: database schema is up to date
LinearIssueSnapshot.upstreamId: present
LinearSyncState: present
```

Synthetic tests and seed data are not production measurements.

## synthetic fixture locations

- `tests/phase2-ingest.test.ts` — provenance, execution-state, and lifecycle
  normalization fixtures
- `tests/phase2-contract.test.ts` — unavailable/provenance and receipt contracts
- `prisma/seed.ts` — synthetic OpenClaw, June, and Kimi records; never use these
  rows as historical production evidence
- `docs/office-phase2-classification-inventory-2026-11-27.md` — owner-review
  inventory with evidence-backed versus unknown classifications

## local startup on a disposable database

From the repository root, use a disposable PostgreSQL database only:

```bash
docker run --rm --name dispatch-phase2-pg \
  -e POSTGRES_PASSWORD=rehearsal \
  -e POSTGRES_DB=dispatch \
  -p 55440:5432 postgres:16
```

In another terminal:

```bash
export DATABASE_URL='postgresql://postgres:rehearsal@127.0.0.1:55440/dispatch'
export SESSION_SECRET='use-a-local-throwaway-secret-at-least-32-characters'
export DISPATCH_IDENTITY_ENCRYPTION_KEY='use-a-local-throwaway-key-at-least-32-characters'
export DISPATCH_OPERATOR_USER_IDS='local-synthetic-operator'
export NEXT_PUBLIC_APP_URL='http://127.0.0.1:3100'

npx prisma migrate deploy
npx prisma migrate status
npm run db:seed
npx tsx -e 'import { PrismaClient } from "@prisma/client"; import bcrypt from "bcryptjs"; const p = new PrismaClient(); const run = async () => { await p.user.upsert({ where: { id: "local-synthetic-operator" }, update: {}, create: { id: "local-synthetic-operator", email: "operator@example.test", passwordHash: await bcrypt.hash("synthetic-password", 10) } }); await p.$disconnect(); }; run();'
npm run dev -- --hostname 127.0.0.1 --port 3100
```

Do not copy production secrets into this setup. The seed is synthetic and is
not a substitute for historical data.

## authenticated browser acceptance on Brian's MacBook

Use a local disposable database and a synthetic operator account. Keep the
credential in the local browser/test process; do not paste it into Linear,
screenshots, or chat.

1. Open `http://127.0.0.1:3100` and sign in as `operator@example.test` with the
   local-only `synthetic-password` created above.
2. Open `/dashboard/objectives`.
3. Confirm desktop layout shows Linear identifier, title, status/project,
   progress or `unavailable`, responsibility, blocker, receipt state, and source
   freshness.
4. Capture a desktop screenshot with only synthetic fixtures visible.
5. Resize to a mobile viewport and confirm the sidebar/menu and objective cards
   remain usable without clipped source or receipt evidence.
6. Capture a mobile screenshot with only synthetic fixtures visible.
7. Exercise search, status, project, and load-more pagination; confirm the
   cursor advances and no duplicate card appears.
8. Confirm an objective with no progress displays `unavailable`, not `0%`.
9. Confirm a receipt displays execution state separately from verification and
   provenance.
10. Open the classification read surface and confirm unknown classifications
    remain unknown; connectivity must not change lifecycle classification.
11. Record viewport dimensions, browser version, screenshot paths, and any
    findings against COB-836. Do not mark the issue complete until COB-839
    security clearance and this visual acceptance are both complete.

## remaining gates

- visual desktop/mobile acceptance on Brian's MacBook
- security/access-boundary clearance under COB-839
- authenticated route replay/idempotency acceptance using a synthetic identity
- explicit approval before any shared-database migration, deployment, Gateway
  reload, or runtime activation
