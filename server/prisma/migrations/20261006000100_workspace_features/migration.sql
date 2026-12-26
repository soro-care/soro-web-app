ALTER TABLE "support_tickets" ADD COLUMN "purpose" TEXT NOT NULL DEFAULT 'support', ADD COLUMN "organization" TEXT;
CREATE TABLE "email_deliveries" (
 "id" TEXT NOT NULL PRIMARY KEY, "subject" TEXT NOT NULL, "encryptedPayload" TEXT, "status" TEXT NOT NULL DEFAULT 'Queued',
 "providerId" TEXT, "attempts" INTEGER NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "email_deliveries_providerId_key" ON "email_deliveries"("providerId");
CREATE INDEX "email_deliveries_status_nextAttemptAt_idx" ON "email_deliveries"("status", "nextAttemptAt");
ALTER TABLE "chat_messages" ADD COLUMN "responseToId" TEXT;
CREATE UNIQUE INDEX "chat_messages_responseToId_key" ON "chat_messages"("responseToId");
CREATE TABLE "ai_usage" ("scope" TEXT NOT NULL, "day" TEXT NOT NULL, "requests" INTEGER NOT NULL DEFAULT 0, PRIMARY KEY ("scope", "day"));
