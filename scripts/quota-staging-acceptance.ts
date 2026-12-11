import assert from 'node:assert/strict';
import { Prisma, PrismaClient, Project } from '@prisma/client';
import { alertDedupeKey, normalizeQuotaObservation, quotaAlertKind } from '../lib/quota/normalize';

const databaseUrl = process.env.DATABASE_URL ?? '';
const stagingTarget = process.env.COB876_STAGING_TARGET ?? 'local';
const parsedDatabaseUrl = new URL(databaseUrl);
const databaseName = parsedDatabaseUrl.pathname.slice(1);
const isLocalStaging = /(127\.0\.0\.1|localhost).*(staging|test)/i.test(databaseUrl);
const isHostedPreview = stagingTarget === 'hosted-preview' && parsedDatabaseUrl.hostname.endsWith('.neon.tech') && databaseName === 'dispatch_preview';
if (!isLocalStaging && !isHostedPreview) throw new Error('refusing quota staging acceptance outside an explicit local staging/test or hosted dispatch_preview database');
const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
const agentName = `quota-staging-${Date.now()}`;
const now = new Date();

async function main(): Promise<void> {
  const agent = await prisma.agent.create({ data: { name: agentName, type: 'synthetic', project: Project.Experimental, isSynthetic: true, classification: 'ephemeral', classificationEvidence: 'COB-876 staging acceptance', harness: 'quota-staging-acceptance' } });
  const base = { agentName, project: 'Experimental', provider: 'openai', accountRef: 'acct_redacted_staging', model: 'gpt-5.6-luna', quotaWindow: 'five-hour', source: 'provider-reported' as const, limit: 100 };
  const cases = [
    { ...base, quotaScope: 'AUTONOMOUS', remaining: 20, idempotencyKey: 'autonomous-pre-1' },
    { ...base, quotaScope: 'AUTONOMOUS', remaining: 15, idempotencyKey: 'autonomous-pre-2' },
    { ...base, quotaScope: 'self-review', remaining: 0, idempotencyKey: 'self-review-exhausted-1' },
    { ...base, quotaScope: 'self-review', remaining: 0, idempotencyKey: 'self-review-exhausted-2' },
    { ...base, quotaScope: 'AUTONOMOUS', remaining: null, limit: null, source: 'unavailable' as const, status: 'unavailable' as const, idempotencyKey: 'unavailable-1' },
  ];
  try {
    for (const input of cases) {
      const normalized = normalizeQuotaObservation(input, now);
      const row = await prisma.providerQuotaObservation.create({ data: { ...normalized, agentId: agent.id, project: Project.Experimental, metadata: normalized.metadata === null ? Prisma.JsonNull : (normalized.metadata as Prisma.InputJsonValue) } });
      const kind = quotaAlertKind(normalized);
      if (!kind) continue;
      const dedupeKey = alertDedupeKey(agent.id, normalized, kind);
      await prisma.providerQuotaAlert.upsert({ where: { dedupeKey }, create: { agentId: agent.id, observationId: row.id, project: Project.Experimental, provider: normalized.provider, quotaWindow: normalized.quotaWindow, quotaScope: normalized.quotaScope, kind, dedupeKey, remaining: normalized.remaining, limit: normalized.limit, resetAt: normalized.resetAt, firstObservedAt: normalized.observedAt, lastObservedAt: normalized.observedAt }, update: { observationId: row.id, lastObservedAt: normalized.observedAt, remaining: normalized.remaining, limit: normalized.limit, occurrences: { increment: 1 } } });
    }
    const observations = await prisma.providerQuotaObservation.count({ where: { agentId: agent.id } });
    const alerts = await prisma.providerQuotaAlert.findMany({ where: { agentId: agent.id }, orderBy: { quotaScope: 'asc' }, select: { quotaScope: true, kind: true, occurrences: true } });
    assert.equal(observations, 5);
    assert.deepEqual(alerts, [
      { quotaScope: 'AUTONOMOUS', kind: 'pre-exhaustion', occurrences: 2 },
      { quotaScope: 'self-review', kind: 'exhaustion', occurrences: 2 },
    ]);
    console.log(JSON.stringify({ accepted: true, observations, alerts, provenance: { providerReported: 4, unavailable: 1 }, controlBoundary: 'observer-only' }));
  } finally {
    await prisma.providerQuotaAlert.deleteMany({ where: { agentId: agent.id } });
    await prisma.providerQuotaObservation.deleteMany({ where: { agentId: agent.id } });
    await prisma.agent.delete({ where: { id: agent.id } });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
