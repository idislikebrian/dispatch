import { prisma } from "@/lib/db";
import { clampProgress, executionReceiptState } from "./contracts";

export interface ObjectiveQuery {
  search?: string;
  status?: string;
  project?: string;
  cursor?: string;
  limit?: number;
}

export async function listObjectives(query: ObjectiveQuery = {}) {
  const limit = Math.max(1, Math.min(query.limit ?? 25, 100));
  const search = query.search?.trim();
  const rows = await prisma.dispatchObjective.findMany({
    where: {
      ...(query.status ? { status: query.status } : {}),
      ...(query.project ? { projectName: query.project } : {}),
      ...(search ? { OR: [{ linearIdentifier: { contains: search, mode: "insensitive" } }, { title: { contains: search, mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    take: limit + 1,
    include: { ownerAgent: true, assignedAgent: true, receipts: { orderBy: { updatedAt: "desc" }, take: 10 } },
  });
  const next = rows.length > limit ? rows.pop() : undefined;
  const snapshots = await prisma.linearIssueSnapshot.findMany({
    where: { identifier: { in: rows.map((row) => row.linearIdentifier) } },
    select: { identifier: true, upstreamId: true, url: true },
  });
  const snapshotByIdentifier = new Map(snapshots.map((snapshot) => [snapshot.identifier, snapshot]));
  return {
    data: rows.map((row) => ({
    id: row.id,
    linearIdentifier: row.linearIdentifier,
    title: row.title,
    status: row.status,
    progress: clampProgress(row.progress),
    blocker: row.blocker,
    owner: row.ownerAgent?.name ?? null,
    assignedAgent: row.assignedAgent?.name ?? null,
    source: row.source,
    provenance: row.provenance,
    sourceUpdatedAt: row.sourceUpdatedAt,
    updatedAt: row.updatedAt,
    project: row.projectName,
    sourceUrl: snapshotByIdentifier.get(row.linearIdentifier)?.url ?? null,
    upstreamId: snapshotByIdentifier.get(row.linearIdentifier)?.upstreamId ?? null,
    receipts: row.receipts.map((receipt) => ({
      id: receipt.id,
      state: executionReceiptState(receipt).state,
      verificationState: executionReceiptState(receipt).verificationState,
      provenance: executionReceiptState(receipt).provenance,
      evidenceRef: receipt.evidenceRef,
    })),
    })),
    nextCursor: next?.id ?? null,
    filters: { search: search || null, status: query.status || null, project: query.project || null },
    freshness: rows.length ? "available" : "unavailable",
    error: null,
  };
}

export async function listScheduledJobs() {
  const rows = await prisma.scheduledJob.findMany({
    orderBy: [{ nextRunAt: "asc" }, { updatedAt: "desc" }],
    include: { receipts: { orderBy: { requestedAt: "desc" }, take: 1 } },
  });
  return rows.map((row) => ({
    id: row.id,
    jobKey: row.jobKey,
    name: row.name,
    scheduler: row.scheduler,
    schedule: row.schedule,
    timezone: row.timezone,
    commandRef: row.commandRef,
    source: row.source,
    provenance: row.provenance,
    nextRunAt: row.nextRunAt,
    lastRunAt: row.lastRunAt,
    lastOutcome: row.lastOutcome,
    lastReceipt: row.receipts[0] ? executionReceiptState(row.receipts[0]) : null,
  }));
}

export async function listCoordination() {
  const rows = await prisma.agentCoordination.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { senderAgent: true, recipientAgent: true, objective: true },
  });
  return rows.map((row) => ({
    id: row.id,
    correlationId: row.correlationId,
    sender: row.senderAgent?.name ?? null,
    recipient: row.recipientAgent?.name ?? null,
    objective: row.objective?.linearIdentifier ?? null,
    state: row.state,
    message: row.message,
    source: row.source,
    provenance: row.provenance,
    requestedAt: row.requestedAt,
    deliveredAt: row.deliveredAt,
    acknowledgedAt: row.acknowledgedAt,
    handedOffAt: row.handedOffAt,
    resolvedAt: row.resolvedAt,
    failureReason: row.failureReason,
  }));
}

export async function listExecutionReceipts() {
  const rows = await prisma.executionReceipt.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { agent: true, objective: true, scheduledJob: true },
  });
  return rows.map((row) => ({
    id: row.id,
    correlationId: row.correlationId,
    commandRef: row.commandRef,
    agent: row.agent?.name ?? null,
    objective: row.objective?.linearIdentifier ?? null,
    job: row.scheduledJob?.jobKey ?? null,
    ...executionReceiptState(row),
    requestedAt: row.requestedAt,
    deliveredAt: row.deliveredAt,
    acknowledgedAt: row.acknowledgedAt,
    startedAt: row.startedAt,
    executedAt: row.executedAt,
    verifiedAt: row.verifiedAt,
    failureReason: row.failureReason,
    evidenceRef: row.evidenceRef,
  }));
}

