-- Paintings are saved as encrypted vector strokes and cascade with the account.
CREATE TABLE "creative_works" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "encryptedData" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "creative_works_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "creative_works_userId_createdAt_idx" ON "creative_works"("userId", "createdAt");

ALTER TABLE "creative_works" ADD CONSTRAINT "creative_works_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
