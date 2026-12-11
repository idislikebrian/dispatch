-- CreateTable
CREATE TABLE "ProviderQuotaObservation" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "project" "Project",
    "provider" TEXT NOT NULL,
    "accountRef" TEXT,
    "model" TEXT,
    "quotaWindow" TEXT NOT NULL,
    "quotaScope" TEXT NOT NULL,
    "remaining" DOUBLE PRECISION,
    "limit" DOUBLE PRECISION,
    "resetAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "observedAt" TIMESTAMP(3) NOT NULL,
    "providerObservedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProviderQuotaObservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProviderQuotaObservation_idempotencyKey_key" ON "ProviderQuotaObservation"("idempotencyKey");
CREATE INDEX "ProviderQuotaObservation_agentId_observedAt_idx" ON "ProviderQuotaObservation"("agentId", "observedAt");
CREATE INDEX "ProviderQuotaObservation_provider_quotaWindow_observedAt_idx" ON "ProviderQuotaObservation"("provider", "quotaWindow", "observedAt");
CREATE INDEX "ProviderQuotaObservation_status_observedAt_idx" ON "ProviderQuotaObservation"("status", "observedAt");

-- AddForeignKey
ALTER TABLE "ProviderQuotaObservation" ADD CONSTRAINT "ProviderQuotaObservation_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "ProviderQuotaAlert" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "observationId" TEXT NOT NULL,
    "project" "Project",
    "provider" TEXT NOT NULL,
    "quotaWindow" TEXT NOT NULL,
    "quotaScope" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "remaining" DOUBLE PRECISION,
    "limit" DOUBLE PRECISION,
    "resetAt" TIMESTAMP(3),
    "firstObservedAt" TIMESTAMP(3) NOT NULL,
    "lastObservedAt" TIMESTAMP(3) NOT NULL,
    "occurrences" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderQuotaAlert_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProviderQuotaAlert_dedupeKey_key" ON "ProviderQuotaAlert"("dedupeKey");
CREATE INDEX "ProviderQuotaAlert_agentId_provider_quotaWindow_kind_lastObservedAt_idx" ON "ProviderQuotaAlert"("agentId", "provider", "quotaWindow", "kind", "lastObservedAt");
CREATE INDEX "ProviderQuotaAlert_project_kind_lastObservedAt_idx" ON "ProviderQuotaAlert"("project", "kind", "lastObservedAt");

ALTER TABLE "ProviderQuotaAlert" ADD CONSTRAINT "ProviderQuotaAlert_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProviderQuotaAlert" ADD CONSTRAINT "ProviderQuotaAlert_observationId_fkey" FOREIGN KEY ("observationId") REFERENCES "ProviderQuotaObservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
