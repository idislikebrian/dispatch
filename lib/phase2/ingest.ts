import { Prisma, Project } from '@prisma/client';
import { prisma } from '@/lib/db';
import { EXECUTION_STATES, OBSERVATION_PROVENANCE, type ExecutionState, type ObservationProvenance } from './contracts';

export interface ExecutionObservationInput {
  correlationId: string;
  state: string;
  verificationState?: string;
  commandRef?: string;
  objective?: string;
  jobKey?: string;
  requestedAt?: string;
  deliveredAt?: string;
  acknowledgedAt?: string;
  startedAt?: string;
  executedAt?: string;
  verifiedAt?: string;
  failureReason?: string;
  evidenceRef?: string;
}

export interface ObservationInput extends ExecutionObservationInput {
  agentName: string;
  agentType?: string;
  project?: string;
  type: string;
  message: string;
  metadata?: Record<string, unknown>;
  provenance?: string;
}

export type NormalizedExecutionObservation = {
  correlationId: string;
  state: ExecutionState;
  verificationState: string;
  provenance: ObservationProvenance;
  commandRef: string | null;
  objective: string | null;
  jobKey: string | null;
  requestedAt: Date;
  deliveredAt: Date | null;
  acknowledgedAt: Date | null;
  startedAt: Date | null;
  executedAt: Date | null;
  verifiedAt: Date | null;
  failureReason: string | null;
  evidenceRef: string | null;
};

function boundedDate(value: string | undefined, field: string): Date | null {
  if (value === undefined) return null;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) throw new Error(`${field} must be an ISO timestamp`);
  return parsed;
}

export function normalizeExecutionObservation(input: ExecutionObservationInput, provenance: string | undefined): NormalizedExecutionObservation {
  if (!input.correlationId || input.correlationId.length > 200) throw new Error('correlationId must be 1–200 characters');
  if (!EXECUTION_STATES.includes(input.state as ExecutionState)) throw new Error('state is not a supported execution state');
  const normalizedProvenance = OBSERVATION_PROVENANCE.includes(provenance as ObservationProvenance)
    ? provenance as ObservationProvenance
    : 'unavailable';
  const requestedAt = boundedDate(input.requestedAt, 'requestedAt') ?? new Date();
  return {
    correlationId: input.correlationId,
    state: input.state as ExecutionState,
    verificationState: input.verificationState?.slice(0, 80) || 'unverified',
    provenance: normalizedProvenance,
    commandRef: input.commandRef?.slice(0, 300) || null,
    objective: input.objective?.slice(0, 100) || null,
    jobKey: input.jobKey?.slice(0, 200) || null,
    requestedAt,
    deliveredAt: boundedDate(input.deliveredAt, 'deliveredAt'),
    acknowledgedAt: boundedDate(input.acknowledgedAt, 'acknowledgedAt'),
    startedAt: boundedDate(input.startedAt, 'startedAt'),
    executedAt: boundedDate(input.executedAt, 'executedAt'),
    verifiedAt: boundedDate(input.verifiedAt, 'verifiedAt'),
    failureReason: input.failureReason?.slice(0, 500) || null,
    evidenceRef: input.evidenceRef?.slice(0, 500) || null,
  };
}

export async function recordObservation(input: ObservationInput) {
  if (!input.agentName || !input.type || !input.message) throw new Error('agentName, type, and message are required');
  if (input.message.length > 500) throw new Error('message must be 1–500 characters');
  const provenance = OBSERVATION_PROVENANCE.includes(input.provenance as ObservationProvenance)
    ? input.provenance as ObservationProvenance
    : 'unavailable';
  const execution = normalizeExecutionObservation(input, provenance);

  return prisma.$transaction(async (tx) => {
    const agent = await tx.agent.upsert({
      where: { name: input.agentName },
      update: { updatedAt: new Date() },
      create: { name: input.agentName, type: input.agentType || 'openclaw' },
    });
    const event = await tx.agentEvent.create({
      data: {
        agentId: agent.id,
        type: input.type,
        message: input.message,
        project: input.project && Object.values(Project).includes(input.project as Project) ? input.project as Project : null,
        metadata: {
          ...(input.metadata ?? {}),
          correlationId: execution.correlationId,
          executionState: execution.state,
          verificationState: execution.verificationState,
          provenance: execution.provenance,
        } as Prisma.InputJsonValue,
      },
    });
    const objective = execution.objective
      ? await tx.dispatchObjective.findUnique({ where: { linearIdentifier: execution.objective }, select: { id: true } })
      : null;
    const job = execution.jobKey
      ? await tx.scheduledJob.findUnique({ where: { jobKey: execution.jobKey }, select: { id: true } })
      : null;
    const prior = await tx.executionReceipt.findFirst({
      where: { correlationId: execution.correlationId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    const receiptData = {
      correlationId: execution.correlationId,
      commandRef: execution.commandRef,
      objectiveId: objective?.id ?? null,
      scheduledJobId: job?.id ?? null,
      agentId: agent.id,
      state: execution.state,
      verificationState: execution.verificationState,
      source: 'authenticated-observation',
      provenance: execution.provenance,
      requestedAt: execution.requestedAt,
      deliveredAt: execution.deliveredAt,
      acknowledgedAt: execution.acknowledgedAt,
      startedAt: execution.startedAt,
      executedAt: execution.executedAt,
      verifiedAt: execution.verifiedAt,
      failureReason: execution.failureReason,
      evidenceRef: execution.evidenceRef,
    };
    const receipt = prior
      ? await tx.executionReceipt.update({ where: { id: prior.id }, data: receiptData })
      : await tx.executionReceipt.create({ data: receiptData });
    return { eventId: event.id, receiptId: receipt.id, correlationId: receipt.correlationId, state: receipt.state };
  });
}
