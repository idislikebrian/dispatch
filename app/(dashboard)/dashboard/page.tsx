import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { prisma } from '@/lib/db';
import { buildAwayRecap, dedupeQuotaAlerts, type RecapItem, type RecapSection } from '@/lib/away-recap';
import styles from './page.module.css';

export const metadata = { title: 'Dispatch · Away recap' };

async function loadAwayRecap() {
  const now = new Date();
  const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const results = await Promise.allSettled([
    prisma.agent.findMany({ where: { isSynthetic: false, classification: { in: ['persistent', 'ephemeral'] } }, select: { id: true, name: true, heartbeats: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true, createdAt: true } } } }),
    prisma.agentEvent.findMany({ where: { type: 'error', createdAt: { gte: start } }, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, message: true, createdAt: true, agent: { select: { name: true } } } }),
    prisma.providerQuotaAlert.findMany({ where: { lastObservedAt: { gte: start } }, orderBy: { lastObservedAt: 'desc' }, take: 50, select: { id: true, provider: true, kind: true, quotaWindow: true, quotaScope: true, lastObservedAt: true, agent: { select: { id: true, name: true } } } }),
    prisma.enrollmentRequest.findMany({ where: { status: 'pending', expiresAt: { gt: now } }, orderBy: { createdAt: 'asc' }, select: { id: true, agentName: true, harness: true, createdAt: true } }),
    prisma.linearIssueSnapshot.findMany({ where: { status: 'In Review', archived: false }, orderBy: { sourceUpdatedAt: 'desc' }, take: 50, select: { identifier: true, title: true, url: true, sourceUpdatedAt: true } }),
    prisma.executionReceipt.findMany({ where: { state: 'verified', verificationState: 'verified', verifiedAt: { gte: start } }, orderBy: { verifiedAt: 'desc' }, take: 50, select: { id: true, commandRef: true, verifiedAt: true, evidenceRef: true, agent: { select: { name: true } } } }),
    prisma.agentEvent.findMany({ where: { createdAt: { gte: start } }, orderBy: { createdAt: 'asc' }, take: 500, select: { createdAt: true } }),
  ]);

  const value = <T,>(index: number): T | null => results[index].status === 'fulfilled' ? results[index].value as T : null;
  const failureReason = (index: number, label: string) => results[index].status === 'rejected' ? `${label} unavailable` : undefined;
  const agentRows = value<Array<{ id: string; name: string; heartbeats: Array<{ status: string; createdAt: Date }> }>>(0);
  const errorRows = value<Array<{ id: string; message: string; createdAt: Date; agent: { name: string } }>>(1);
  const quotaRows = value<Array<{ id: string; provider: string; kind: string; quotaWindow: string; quotaScope: string; lastObservedAt: Date; agent: { id: string; name: string } }>>(2);
  const enrollmentRows = value<Array<{ id: string; agentName: string; harness: string; createdAt: Date }>>(3);
  const linearRows = value<Array<{ identifier: string; title: string; url: string | null; sourceUpdatedAt: Date | null }>>(4);
  const receiptRows = value<Array<{ id: string; commandRef: string | null; verifiedAt: Date | null; evidenceRef: string | null; agent: { name: string } | null }>>(5);
  const activityRows = value<Array<{ createdAt: Date }>>(6);

  const staleCutoff = new Date(now.getTime() - 60 * 1000);
  const staleAgents: RecapItem[] = (agentRows ?? []).filter((agent) => {
    const heartbeat = agent.heartbeats[0];
    return !heartbeat || heartbeat.createdAt < staleCutoff || ['offline', 'error'].includes(heartbeat.status);
  }).map((agent) => ({ id: `agent-${agent.id}`, title: `${agent.name} is ${agent.heartbeats[0]?.status ?? 'unavailable'}`, detail: agent.heartbeats[0] ? `last heartbeat ${agent.heartbeats[0].createdAt.toLocaleString()}` : 'no heartbeat observed', href: '/dashboard/agents', observedAt: agent.heartbeats[0]?.createdAt }));
  const quotaItems: RecapItem[] = dedupeQuotaAlerts(quotaRows ?? []).map((row) => ({ id: `quota-${row.id}`, title: `${row.agent.name}: ${row.provider} quota alert`, detail: row.kind, href: '/dashboard/quotas', observedAt: row.lastObservedAt }));
  const enrollmentItems: RecapItem[] = (enrollmentRows ?? []).map((row) => ({ id: `enrollment-${row.id}`, title: `Enrollment request: ${row.agentName}`, detail: `${row.harness} · pending operator review`, href: '/dashboard/agents', observedAt: row.createdAt }));
  const linearItems: RecapItem[] = (linearRows ?? []).map((row) => ({ id: `linear-${row.identifier}`, title: `${row.identifier}: ${row.title}`, detail: 'Linear · In Review', href: row.url ?? '/dashboard/objectives', observedAt: row.sourceUpdatedAt }));
  const errorItems: RecapItem[] = (errorRows ?? []).map((row) => ({ id: `error-${row.id}`, title: `${row.agent.name}: ${row.message}`, detail: row.createdAt.toLocaleString(), href: '/dashboard/agents/history', observedAt: row.createdAt }));
  const doneItems: RecapItem[] = (receiptRows ?? []).map((row) => ({ id: `receipt-${row.id}`, title: row.commandRef ?? 'Verified execution', detail: `${row.agent?.name ?? 'agent unavailable'}${row.evidenceRef ? ` · evidence ${row.evidenceRef}` : ''}`, href: '/dashboard/agents/history', observedAt: row.verifiedAt }));

  const section = (items: RecapItem[], indexes: number[], reason: string): RecapSection => ({ available: indexes.every((index) => results[index].status === 'fulfilled'), ...(indexes.some((index) => results[index].status === 'rejected') ? { reason } : {}), items });
  return buildAwayRecap({
    now,
    needsYou: section([...staleAgents, ...quotaItems, ...enrollmentItems, ...linearItems], [0, 2, 3, 4], 'Some needs-you sources are unavailable'),
    failed: section(errorItems, [1], 'Recent error telemetry unavailable'),
    done: section(doneItems, [5], 'Verified completion telemetry unavailable'),
    activityTimestamps: activityRows?.map((row) => row.createdAt) ?? [],
  });
}

function RecapSectionCard({ title, description, section }: { title: string; description: string; section: RecapSection }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent>
    {!section.available ? <p className={styles.unavailable} role="status">Unavailable: {section.reason ?? 'source unavailable'}</p> : null}
    {section.available && section.items.length === 0 ? <p className={styles.placeholder}>No observed items in this away window.</p> : null}
    <ul className={styles.items}>{section.items.map((item) => <li key={item.id}><Link href={item.href}>{item.title}</Link><span>{item.detail}</span></li>)}</ul>
  </CardContent></Card>;
}

export default async function DashboardPage() {
  const recap = await loadAwayRecap();
  const maxBar = Math.max(1, ...recap.activityBars);
  return <div className={styles.container}>
    <section className={styles.hero}><h1 className={styles.title}>Away recap</h1><p className={styles.description}>{recap.windowLabel}. Read-only operational summary; approvals and retries happen on the linked pages.</p><div className={styles.chart} aria-label="Activity clustered across the away window">{recap.activityBars.map((count, index) => <span key={index} title={`${count} events`} style={{ height: `${Math.max(8, (count / maxBar) * 100)}%` }} />)}</div></section>
    <div className={styles.grid}><RecapSectionCard title={`Needs you · ${recap.needsYou.items.length}`} description="Stale agents, quota alerts, pending enrollments, and Linear issues in Review." section={recap.needsYou} /><RecapSectionCard title={`Failed · ${recap.failed.items.length}`} description="Recent error events requiring investigation." section={recap.failed} /><RecapSectionCard title={`Done · ${recap.done.items.length}`} description="Verified execution receipts only; delivered or acknowledged work is excluded." section={recap.done} /></div>
  </div>;
}
