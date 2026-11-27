ALTER TABLE "LinearIssueSnapshot" ADD COLUMN "upstreamId" TEXT;
CREATE UNIQUE INDEX "LinearIssueSnapshot_upstreamId_key" ON "LinearIssueSnapshot"("upstreamId");
ALTER TABLE "DispatchObjective" ADD COLUMN "projectName" TEXT;
CREATE TABLE "LinearSyncState" (
  "key" TEXT NOT NULL,
  "lastAttemptAt" TIMESTAMP(3),
  "lastSuccessAt" TIMESTAMP(3),
  "lastError" TEXT,
  "itemCount" INTEGER,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LinearSyncState_pkey" PRIMARY KEY ("key")
);
