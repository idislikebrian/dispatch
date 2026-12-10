# Combined release decision — 2026-11-29

Decision: **blocked**

## Candidate provenance

- Integration base: `d88b436` (`origin/main`)
- Office Phase 2 accepted head: `3a3adf5`; handoff lineage: `bd80b87`
- Content redesign accepted head: `422065f`; implementation: `ea81b39`
- Integrated candidate before this packet: `4a9aa188`
- This packet restores the omitted economy/provenance contract and records the
  authenticated harness correction; the final candidate SHA is the commit that
  contains this packet.

The candidates were integrated as reviewable cherry-picks. Office security modules and additive migrations were retained; no production credentials, database, deployment, Gateway reload, or runtime activation was used.

## Verification evidence

- `npm ci` — passed with the committed lockfile.
- Synthetic regression: `node node_modules/tsx/dist/cli.mjs --test tests/*.test.ts` — **44/44 passed** after restoring the five economy/provenance tests.
- Security lifecycle: `node node_modules/tsx/dist/cli.mjs scripts/test-security.ts` — passed.
- Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p .` — passed.
- Build: `node node_modules/next/dist/bin/next build` — passed.
- Diff hygiene: `git diff --check d88b436..HEAD` — passed.
- Disposable PostgreSQL 16 rehearsal: all 12 migrations applied successfully; container removed afterward.
- Authenticated synthetic lifecycle harness: the first attempt reached the local server but exited at identity registration because the supplied disposable encryption setting was not a base64 32-byte key; HTTP `500` was returned with `DISPATCH_IDENTITY_ENCRYPTION_KEY must be a base64 32-byte key`, and the runner then reported `Unexpected end of JSON input`.
- Authenticated synthetic lifecycle rerun: migrations `12/12` applied to a fresh disposable PostgreSQL 16 container; login, dashboard access, identity registration, signed heartbeat, signed event, nonce replay rejection, idempotency replay rejection, authenticated agent read, atomic claim/lease behavior, execution evidence, acknowledgment, retry/backoff, expiration, artifact hashing, and activity readback passed. The harness now classifies only `june-staging` as an ephemeral synthetic fixture and opts into `includeSynthetic=true` on authenticated synthetic reads; production-safe filtering remains the default. Receipt: `{"ok":true,"agent":"june-staging","eventId":"cmx2tq6gj002xl3vrxt593z7a","commandId":"cmx2tq6lo003cl3vr2dmooa59"}`. The container and synthetic data were removed afterward.
- Targeted database-free security lifecycle: `npm run test:security` — passed (signing, timestamp freshness, tamper rejection, idempotency hash behavior, lease calculation, and retry backoff).

## test coverage reconciliation

- Office Phase 2 accepted suite: `44` tests. All `44` are now retained, including the five economy/provenance checks from `tests/economy-contract.test.ts` (`normalizes the JUNE collector concept and preserves provenance`, `preserves estimates and signed price changes without upgrading provenance`, `does not allow unavailable metrics to masquerade as zero`, `keeps all absent metrics nullable and unavailable`, and `rejects negative metrics and null values with a claimed provenance`).
- Content redesign accepted suite: `32` tests. All `32` are retained; they are the shared common set represented once in the combined suite.
- Merged coverage: the shared `32` tests are not duplicated. The remaining `12` tests are the Office Phase 2 ingest/contract protections retained alongside the Content set, including the five restored economy/provenance tests. The count is `44 = 32 shared + 12 retained Phase 2`; the accepted 44/44 checkpoint is complete.

## Security gate and boundary

COB-839: **unresolved / no clearance evidence found**. Repository inspection found no issue export, status receipt, approval comment, security review artifact, or owner authorization for clearance; the only references are the two handoffs and this packet, all describing it as a remaining gate. No self-approval or inferred clearance was made. The candidate is not release-ready without explicit COB-839 clearance and completed authenticated acceptance.

No production migration, deployment, Gateway reload, runtime activation, credential change, live-agent control, or main merge was performed.

## Push and PR

- Push: **not performed**; blocked by COB-839 and incomplete authenticated acceptance.
- Draft PR: **not created**; no PR URL.
