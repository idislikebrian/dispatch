-- Additive Office Phase 2 observation contracts. No seed data is included.
CREATE TABLE "DispatchObjective" (
  "id" TEXT NOT NULL,
  "linearIdentifier" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "progress" INTEGER,
  "blocker" TEXT,
  "ownerAgentId" TEXT,
  "assignedAgentId" TEXT,
  "source" TEXT NOT NULL,
  "provenance" TEXT NOT NULL,
  "sourceUpdatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DispatchObjective_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScheduledJob" (
  "id" TEXT NOT NULL,
  "jobKey" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "scheduler" TEXT NOT NULL,
  "schedule" TEXT,
  "timezone" TEXT,
  "commandRef" TEXT,
  "source" TEXT NOT NULL,
  "provenance" TEXT NOT NULL,
  "nextRunAt" TIMESTAMP(3),
  "lastRunAt" TIMESTAMP(3),
  "lastOutcome" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ScheduledJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AgentCoordination" (
  "id" TEXT NOT NULL,
  "correlationId" TEXT NOT NULL,
  "senderAgentId" TEXT,
  "recipientAgentId" TEXT,
  "objectiveId" TEXT,
  "state" TEXT NOT NULL,
  "message" TEXT,
  "source" TEXT NOT NULL,
  "provenance" TEXT NOT NULL,
  "requestedAt" TIMESTAMP(3) NOT NULL,
  "deliveredAt" TIMESTAMP(3),
  "acknowledgedAt" TIMESTAMP(3),
  "handedOffAt" TIMESTAMP(3),
  "resolvedAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AgentCoordination_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExecutionReceipt" (
  "id" TEXT NOT NULL,
  "correlationId" TEXT NOT NULL,
  "commandRef" TEXT,
  "objectiveId" TEXT,
  "scheduledJobId" TEXT,
  "agentId" TEXT,
  "state" TEXT NOT NULL,
  "verificationState" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "provenance" TEXT NOT NULL,
  "requestedAt" TIMESTAMP(3) NOT NULL,
  "deliveredAt" TIMESTAMP(3),
  "acknowledgedAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3),
  "executedAt" TIMESTAMP(3),
  "verifiedAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "evidenceRef" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExecutionReceipt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ResourceHealthSnapshot" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "provenance" TEXT NOT NULL,
  "memoryUsedBytes" BIGINT,
  "memoryTotalBytes" BIGINT,
  "swapUsedBytes" BIGINT,
  "swapTotalBytes" BIGINT,
  "heartbeatState" TEXT NOT NULL,
  "authState" TEXT NOT NULL,
  "queueState" TEXT NOT NULL,
  "blocker" TEXT,
  "observedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResourceHealthSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DispatchObjective_linearIdentifier_key" ON "DispatchObjective"("linearIdentifier");
CREATE UNIQUE INDEX "ScheduledJob_jobKey_key" ON "ScheduledJob"("jobKey");
CREATE INDEX "DispatchObjective_status_idx" ON "DispatchObjective"("status");
CREATE INDEX "DispatchObjective_ownerAgentId_idx" ON "DispatchObjective"("ownerAgentId");
CREATE INDEX "DispatchObjective_assignedAgentId_idx" ON "DispatchObjective"("assignedAgentId");
CREATE INDEX "DispatchObjective_sourceUpdatedAt_idx" ON "DispatchObjective"("sourceUpdatedAt");
CREATE INDEX "ScheduledJob_nextRunAt_idx" ON "ScheduledJob"("nextRunAt");
CREATE INDEX "ScheduledJob_lastRunAt_idx" ON "ScheduledJob"("lastRunAt");
CREATE INDEX "ScheduledJob_scheduler_idx" ON "ScheduledJob"("scheduler");
CREATE INDEX "AgentCoordination_correlationId_idx" ON "AgentCoordination"("correlationId");
CREATE INDEX "AgentCoordination_state_idx" ON "AgentCoordination"("state");
CREATE INDEX "AgentCoordination_senderAgentId_idx" ON "AgentCoordination"("senderAgentId");
CREATE INDEX "AgentCoordination_recipientAgentId_idx" ON "AgentCoordination"("recipientAgentId");
CREATE INDEX "AgentCoordination_objectiveId_idx" ON "AgentCoordination"("objectiveId");
CREATE INDEX "ExecutionReceipt_correlationId_idx" ON "ExecutionReceipt"("correlationId");
CREATE INDEX "ExecutionReceipt_state_idx" ON "ExecutionReceipt"("state");
CREATE INDEX "ExecutionReceipt_verificationState_idx" ON "ExecutionReceipt"("verificationState");
CREATE INDEX "ExecutionReceipt_agentId_idx" ON "ExecutionReceipt"("agentId");
CREATE INDEX "ExecutionReceipt_scheduledJobId_idx" ON "ExecutionReceipt"("scheduledJobId");
CREATE INDEX "ExecutionReceipt_objectiveId_idx" ON "ExecutionReceipt"("objectiveId");
CREATE INDEX "ResourceHealthSnapshot_observedAt_idx" ON "ResourceHealthSnapshot"("observedAt");
CREATE INDEX "ResourceHealthSnapshot_source_observedAt_idx" ON "ResourceHealthSnapshot"("source", "observedAt");

ALTER TABLE "DispatchObjective" ADD CONSTRAINT "DispatchObjective_ownerAgentId_fkey" FOREIGN KEY ("ownerAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DispatchObjective" ADD CONSTRAINT "DispatchObjective_assignedAgentId_fkey" FOREIGN KEY ("assignedAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AgentCoordination" ADD CONSTRAINT "AgentCoordination_senderAgentId_fkey" FOREIGN KEY ("senderAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AgentCoordination" ADD CONSTRAINT "AgentCoordination_recipientAgentId_fkey" FOREIGN KEY ("recipientAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AgentCoordination" ADD CONSTRAINT "AgentCoordination_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "DispatchObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExecutionReceipt" ADD CONSTRAINT "ExecutionReceipt_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "DispatchObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExecutionReceipt" ADD CONSTRAINT "ExecutionReceipt_scheduledJobId_fkey" FOREIGN KEY ("scheduledJobId") REFERENCES "ScheduledJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExecutionReceipt" ADD CONSTRAINT "ExecutionReceipt_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
