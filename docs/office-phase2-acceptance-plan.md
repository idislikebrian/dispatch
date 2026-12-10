# Office Phase 2 acceptance plan

## disposable migration rehearsal

1. Start a disposable PostgreSQL 16 container with a random local port and a
   throwaway database.
2. Set only a local `DATABASE_URL`; do not load production or hosted secrets.
3. Run `npx prisma migrate deploy` and require every repository migration to
   apply cleanly, including `20261127110000_phase2_upstream_objective_identity`.
4. Run `npx prisma migrate status` and verify the schema is current.
5. Assert `LinearIssueSnapshot.upstreamId` exists as a nullable unique field,
   `DispatchObjective.projectName` exists, and `LinearSyncState` exists.
6. Stop and remove the disposable container. No production migration command is
   part of this plan.

## authenticated acceptance

Use a synthetic identity bound to a synthetic agent and a fresh nonce for every
request. Keep credentials in the test process only.

- unsigned observation: `401`
- signed observation with missing `events:write`: `403`
- signed observation naming another agent: `403`
- signed observation without idempotency key: `401`
- signed observation with valid scope and fresh nonce: `200`
- replay of the same nonce: rejected
- same idempotency key and body: must return the documented idempotent result
- same idempotency key with a different body: rejected
- observation transitions with one correlation ID update one receipt and retain
  every event, in order: requested → delivered → acknowledged → started →
  executed → verified
- invalid lifecycle state or timestamp: `400`
- unknown provenance: stored as `unavailable`, never estimated
- objective/job identifiers that do not resolve: receipt remains historical and
  unlinked rather than being synthesized
- classification read: reports stored classes and unknowns only; no mutation

## interface evidence

Desktop and mobile browser captures are required from a managed Chromium session
against only synthetic fixtures. The current host has no supported Chromium
binary, so browser screenshots are blocked in this environment and must not be
represented as completed. The existing implementation is still typechecked and
build-verified; capture is a release-readiness prerequisite.
