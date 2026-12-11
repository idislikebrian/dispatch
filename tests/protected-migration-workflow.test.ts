import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const protectedWorkflow = readFileSync('.github/workflows/protected-migrate.yml', 'utf8');
const guardWorkflow = readFileSync('.github/workflows/migration-guard.yml', 'utf8');

test('protected migration workflow is non-production and rollback-capable', () => {
  for (const required of ['workflow_dispatch', 'workflow_call', 'options: [preview, ci]', 'pg_dump --format=custom', 'pre-migration.dump', 'prisma migrate deploy', 'actions/upload-artifact@v4', 'dispatch_preview', 'dispatch_ci']) {
    assert.ok(protectedWorkflow.includes(required), `missing ${required}`);
  }
  assert.doesNotMatch(protectedWorkflow, /DISPATCH_MIGRATION_DATABASE_URL|dispatch-production|environment:\s*production/);
});

test('migration guard uses a disposable CI database and applies migrations before checking', () => {
  assert.match(guardWorkflow, /image: postgres:17/);
  assert.match(guardWorkflow, /DATABASE_URL: postgresql:\/\/postgres@127\.0\.0\.1:5432\/dispatch_ci/);
  assert.match(guardWorkflow, /npm run db:migrate:deploy/);
  assert.match(guardWorkflow, /npm run migration:check/);
  assert.doesNotMatch(guardWorkflow, /secrets\./);
});
