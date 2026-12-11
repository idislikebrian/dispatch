# Protected non-production migrations

`protected-migrate.yml` is the only workflow that may apply Dispatch migrations to a hosted preview database.

## Preview setup

Create a GitHub Environment named `dispatch-preview` with:

- Required reviewers enabled.
- `DATABASE_URL` as an environment secret pointing only to the protected `dispatch_preview` database.
- No production database secret or production deployment permission.

Run it from GitHub Actions with `target=preview`. The workflow refuses production-looking hosts and database names, takes a custom-format backup and schema manifest before migration, records checksums, applies `prisma migrate deploy`, verifies the schema, and uploads the rollback artifact.

## CI setup

The `ci` target provisions its own disposable PostgreSQL service at `dispatch_ci`; it requires no database secret. The pull-request migration guard uses the same disposable pattern and applies all migrations before checking status. This prevents CI from depending on a shared or production-like database.

## Rollback

For isolated non-production only, download the evidence artifact and restore the pre-migration dump to the same disposable target:

```bash
pg_restore --clean --if-exists --no-owner \
  --dbname="$DATABASE_URL" pre-migration.dump
```

For additive migrations, application rollback to the pre-migration commit is preferred; the new tables may remain until a reviewed cleanup migration exists. Never run the restore command against production.

## Production gate

There is no `production` workflow input, no production environment name, and no production secret reference in the protected workflow. A production migration requires a separate, owner-gated release path after hosted preview migration and staging acceptance pass. Pull requests and CI cannot invoke it.

## Quota acceptance

Actual provider counters remain separate from synthetic acceptance. If the read-only provider surface times out or exposes only health/cooldown data, the observation must be stored as `unavailable`; the workflow and acceptance harness must not fabricate remaining credits or infer exhaustion.
