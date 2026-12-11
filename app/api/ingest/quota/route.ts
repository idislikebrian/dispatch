import { NextRequest, NextResponse } from 'next/server';
import { Prisma, Project } from '@prisma/client';
import { prisma } from '@/lib/db';
import { authorizeAgent, authorizeOperator, hasIdentityScope } from '@/lib/security';
import { alertDedupeKey, normalizeQuotaObservation, quotaAlertKind, type QuotaInput } from '@/lib/quota/normalize';

const projects = new Set(Object.values(Project));

function safeMetadata(value: unknown): Record<string, unknown> | null {
  if (value == null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('metadata must be an object');
  const serialized = JSON.stringify(value);
  if (serialized.length > 4000 || /(secret|token|password|credential|authorization|api[_-]?key)/i.test(serialized)) throw new Error('metadata contains disallowed content');
  return value as Record<string, unknown>;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await authorizeAgent(request, 'events:write');
    if (auth.denied) return auth.denied;
    const body = await request.json() as QuotaInput;
    if (!body.agentName || !body.provider || !body.quotaWindow || !body.quotaScope) return NextResponse.json({ error: 'agentName, provider, quotaWindow, and quotaScope are required' }, { status: 400 });
    if (body.project && !projects.has(body.project as Project)) return NextResponse.json({ error: 'project is unsupported' }, { status: 400 });
    if (!(await hasIdentityScope(auth.actor.principal, body.agentName, body.project))) return NextResponse.json({ error: 'Agent scope denied' }, { status: 403 });
    const normalized = normalizeQuotaObservation({ ...body, metadata: safeMetadata(body.metadata) ?? undefined });
    const agent = await prisma.agent.findUnique({ where: { name: body.agentName }, select: { id: true } });
    if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    const alertKind = quotaAlertKind(normalized);
    const result = await prisma.$transaction(async (tx) => {
      const row = await tx.providerQuotaObservation.create({ data: { ...normalized, project: body.project as Project | undefined, agentId: agent.id, metadata: normalized.metadata === null ? Prisma.JsonNull : (normalized.metadata as Prisma.InputJsonValue) } });
      let alert: { kind: string; occurrences: number } | null = null;
      if (alertKind) {
        const dedupeKey = alertDedupeKey(agent.id, normalized, alertKind);
        const saved = await tx.providerQuotaAlert.upsert({
          where: { dedupeKey },
          create: { agentId: agent.id, observationId: row.id, project: body.project as Project | undefined, provider: normalized.provider, quotaWindow: normalized.quotaWindow, quotaScope: normalized.quotaScope, kind: alertKind, dedupeKey, remaining: normalized.remaining, limit: normalized.limit, resetAt: normalized.resetAt, firstObservedAt: normalized.observedAt, lastObservedAt: normalized.observedAt },
          update: { observationId: row.id, remaining: normalized.remaining, limit: normalized.limit, resetAt: normalized.resetAt, lastObservedAt: normalized.observedAt, occurrences: { increment: 1 } },
          select: { kind: true, occurrences: true },
        });
        alert = saved;
      }
      return { row, alert };
    });
    return NextResponse.json({ id: result.row.id, status: result.row.status, alert: result.alert ? { kind: result.alert.kind, deduplicated: result.alert.occurrences > 1 } : null, duplicate: false }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const body = await request.clone().json().catch(() => ({})) as Partial<QuotaInput>;
      const existing = body.idempotencyKey ? await prisma.providerQuotaObservation.findUnique({ where: { idempotencyKey: body.idempotencyKey }, select: { id: true, agent: { select: { name: true } }, status: true } }) : null;
      if (existing && existing.agent.name === body.agentName) return NextResponse.json({ id: existing.id, status: existing.status, duplicate: true }, { status: 200 });
      return NextResponse.json({ error: 'Idempotency key already belongs to another agent' }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : 'Quota observation ingest failed';
    return NextResponse.json({ error: /required|invalid|unsupported|disallowed|must be/.test(message) ? message : 'Internal server error' }, { status: /required|invalid|unsupported|disallowed|must be/.test(message) ? 400 : 500 });
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeOperator(request);
  if (auth.denied) return auth.denied;
  const url = new URL(request.url);
  const rows = await prisma.providerQuotaObservation.findMany({
    where: { ...(url.searchParams.get('agentName') ? { agent: { name: url.searchParams.get('agentName')! } } : {}), ...(url.searchParams.get('provider') ? { provider: url.searchParams.get('provider')! } : {}), ...(url.searchParams.get('quotaWindow') ? { quotaWindow: url.searchParams.get('quotaWindow')! } : {}) },
    orderBy: { observedAt: 'desc' },
    take: Math.min(Math.max(Number(url.searchParams.get('limit') ?? 100) || 100, 1), 250),
    include: { agent: { select: { name: true } }, alerts: { orderBy: { lastObservedAt: 'desc' }, take: 5, select: { kind: true, quotaScope: true, occurrences: true, dedupeKey: true, lastObservedAt: true } } },
  });
  return NextResponse.json(rows.map(({ agent, ...row }) => ({ ...row, agentName: agent.name })));
}
