-- Private daily reflections are encrypted at rest and cascade with the account.
CREATE TABLE "daily_reflections" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "encryptedAnswer" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "daily_reflections_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "daily_reflections_userId_dateKey_key" ON "daily_reflections"("userId", "dateKey");
CREATE INDEX "daily_reflections_userId_completedAt_idx" ON "daily_reflections"("userId", "completedAt");

ALTER TABLE "daily_reflections" ADD CONSTRAINT "daily_reflections_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
