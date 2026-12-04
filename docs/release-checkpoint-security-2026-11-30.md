# Security release checkpoint — 2026-11-30

Scope: read-only database-isolation review for the `dispatch-combined-release`
candidate. No candidate, Vercel, Neon, Linear, credential, production, or deploy
mutation was performed.

## Decision

**FAIL / UNVERIFIED — do not clear the security gate.**

The available authenticated CLI metadata proves that Vercel has distinct
Preview and Production `DATABASE_URL` assignments, and that Neon has separate
Dispatch preview and production projects. It does **not** prove that each
hidden Vercel value points to the approved Neon project, branch, and database.
The values are intentionally hidden and were not printed.

## Evidence observed

Observation time: 2026-11-30 ET. Sources were the candidate worktree and
authenticated CLI metadata only.

- Candidate: `/tmp/dispatch-combined-release`, HEAD `4a9aa18`; existing
  `docs/combined-release-decision-2026-11-29.md` still records COB-839 as
  unresolved and says no clearance evidence was found.
- Vercel account: authenticated identity available; project `dispatch` is
  present with production URL `https://dispatch-taupe.vercel.app`, Node `24.x`.
- Vercel deployment metadata: latest listed production deployment was READY
  for commit `d88b436...`; this is metadata only and is not a database proof.
- Vercel environment metadata for `idislikebrians-projects/dispatch`:
  `DATABASE_URL` exists for `preview` and `production`; both are sensitive or
  encrypted. No values were read back.
- Neon account: authenticated DEFAULT profile available without exposing its
  credential.
- Neon project inventory:
  - preview-shaped project `dispatch-preview-20261126`
    (`snowy-butterfly-98652821`), with branches `main`
    (`br-misty-hall-bbmti2p0`) and `dispatch-visual-qa`
    (`br-silent-snow-bby0lbjr`); databases include `dispatch_preview` and
    `dispatch_development` on `main`.
  - production-shaped project `dispatch` (`wild-cloud-51057086`), with primary
    branch `production` (`br-cool-sound-ai18i0xz`) and database `neondb`.
- These Neon inventories are provider observations, not an approval record.
  No candidate document identifies the approved project/branch/database tuple,
  and no Vercel-to-Neon value comparison was possible without reading a hidden
  secret.

## Gate result

| Check | Result | Reason |
|---|---|---|
| Preview has a configured database variable | PASS | Vercel metadata lists hidden `DATABASE_URL` for Preview. |
| Production has a configured database variable | PASS | Vercel metadata lists hidden `DATABASE_URL` for Production. |
| Preview and Production are configured to different Neon targets | **UNVERIFIED** | Hidden values prevent target comparison. Distinct Neon projects exist, but assignment is not proven. |
| Targets equal the approved project/branch/database | **FAIL / UNVERIFIED** | No approved tuple or safe Vercel value-to-target evidence is present. |
| COB-839 security clearance | **BLOCKED** | Existing release decision has no clearance artifact, owner approval, or status receipt. |

## Safe owner-run proof (MacBook)

The following is intentionally not run here. It writes Vercel's pulled values
only to temporary files, prints only the `DATABASE_URL` hostname and database
path (never user, password, query, or full URL), then removes the files. Brian
must compare the resulting non-secret target fingerprints with the approved
Neon tuples and record the approval source.

```bash
set -euo pipefail
tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT
cd /path/to/dispatch-combined-release

vercel env pull "$tmpdir/preview.env" --environment=preview --scope idislikebrians-projects --project dispatch --yes >/dev/null
vercel env pull "$tmpdir/production.env" --environment=production --scope idislikebrians-projects --project dispatch --yes >/dev/null

for envfile in "$tmpdir/preview.env" "$tmpdir/production.env"; do
  ENVFILE="$envfile" node <<'NODE'
const fs = require('node:fs');
const file = process.env.ENVFILE;
const line = fs.readFileSync(file, 'utf8').split('\n').find(x => x.startsWith('DATABASE_URL='));
if (!line) throw new Error(`DATABASE_URL missing in ${file}`);
const raw = line.slice('DATABASE_URL='.length).replace(/^['"]|['"]$/g, '');
const u = new URL(raw);
console.log(`${file}: host=${u.hostname} database=${u.pathname.replace(/^\//, '')}`);
NODE
done

neon projects list --org-id org-lively-bush-56462973 --output json
neon branches list --project-id snowy-butterfly-98652821 --output json
neon databases list --project-id snowy-butterfly-98652821 --output json
neon branches list --project-id wild-cloud-51057086 --output json
neon databases list --project-id wild-cloud-51057086 --output json
```

Do not run `vercel env pull` without the temporary-file cleanup, do not use
`vercel env get`, `neon connection-string`, `neon psql`, or `printenv` for this
check, and do not paste the pulled files into chat, Linear, or a report.

## Blockers

### COB-839 release-specific blockers

1. No explicit COB-839 security clearance artifact or owner authorization is in
   the candidate.
2. Preview-to-approved-Neon and Production-to-approved-Neon mappings are not
   proven from the available metadata.
3. Authenticated release acceptance remains a separate unresolved gate in the
   existing combined release decision.

### Longer-term credential lifecycle work (not a release clearance)

- Establish documented owner, rotation/revocation cadence, and expiry/age
  evidence for Vercel sensitive variables and the Neon authentication profile.
- Define an auditable, secret-free target-fingerprint procedure for future
  environment-to-database isolation checks.
- Review whether Preview should use `main`/`dispatch_preview` or the
  `dispatch-visual-qa` branch; the current inventory alone does not choose.

These lifecycle items were not changed or treated as release approval.

## Non-actions

No Vercel environment was changed, no Neon branch/database was changed, no
credential was rotated or exposed, no database was connected to, no deploy or
migration ran, and no Linear issue was updated.
