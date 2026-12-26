BEGIN;

-- AlterTable
ALTER TABLE "chat_sessions" ADD COLUMN     "buddyMode" TEXT NOT NULL DEFAULT 'listen';

-- AlterTable
ALTER TABLE "echoes" ADD COLUMN     "authorId" TEXT,
ADD COLUMN     "circleId" TEXT;

-- AlterTable
ALTER TABLE "mood_entries" ADD COLUMN     "context" TEXT[],
ADD COLUMN     "energy" INTEGER,
ADD COLUMN     "sleepHours" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "email_deliveries" ADD COLUMN     "provider" TEXT NOT NULL DEFAULT 'resend';

-- CreateTable
CREATE TABLE "wellbeing_preferences" (
    "gardenWateredTotal" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT NOT NULL,
    "cornerName" TEXT NOT NULL DEFAULT 'My corner',
    "avatarKey" TEXT NOT NULL DEFAULT 'sprout',
    "quietAppearance" BOOLEAN NOT NULL DEFAULT false,
    "reducedMotion" BOOLEAN NOT NULL DEFAULT false,
    "memoryEnabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wellbeing_preferences_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "activity_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityKey" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "helpful" TEXT,
    "moodBefore" TEXT,
    "moodAfter" TEXT,

    CONSTRAINT "activity_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "garden_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "garden_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "encryptedContent" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_memories" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "encryptedContent" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_records" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'wellbeing-1',
    "encryptedAnswers" TEXT NOT NULL,
    "researchConsent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assessment_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "echo_comments" (
    "id" TEXT NOT NULL,
    "echoId" TEXT NOT NULL,
    "authorId" TEXT,
    "legacyAlias" TEXT,
    "content" TEXT NOT NULL,
    "moderated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "echo_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "echo_reactions" (
    "id" TEXT NOT NULL,
    "echoId" TEXT NOT NULL,
    "authorId" TEXT,
    "legacyKey" TEXT,

    CONSTRAINT "echo_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "echo_reports" (
    "id" TEXT NOT NULL,
    "echoId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "echo_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_blocks" (
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_blocks_pkey" PRIMARY KEY ("blockerId","blockedId")
);

-- CreateTable
CREATE TABLE "community_circles" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "capacity" INTEGER NOT NULL DEFAULT 12,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_circles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "circle_members" (
    "circleId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "circle_members_pkey" PRIMARY KEY ("circleId","profileId")
);

-- CreateTable
CREATE TABLE "community_buddies" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "pairKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_buddies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "psn_certificates" (
    "userId" TEXT NOT NULL,
    "certificateId" TEXT NOT NULL,
    "reviewedBy" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "psn_certificates_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "activity_sessions_userId_startedAt_idx" ON "activity_sessions"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "garden_events_userId_createdAt_idx" ON "garden_events"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "garden_events_userId_key_key" ON "garden_events"("userId", "key");

-- CreateIndex
CREATE INDEX "journal_entries_userId_createdAt_idx" ON "journal_entries"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ai_memories_userId_idx" ON "ai_memories"("userId");

-- CreateIndex
CREATE INDEX "assessment_records_userId_kind_createdAt_idx" ON "assessment_records"("userId", "kind", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "community_profiles_userId_key" ON "community_profiles"("userId");

-- CreateIndex
CREATE INDEX "echo_comments_echoId_createdAt_idx" ON "echo_comments"("echoId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "echo_reactions_legacyKey_key" ON "echo_reactions"("legacyKey");

-- CreateIndex
CREATE UNIQUE INDEX "echo_reactions_echoId_authorId_key" ON "echo_reactions"("echoId", "authorId");

-- CreateIndex
CREATE INDEX "echo_reports_status_createdAt_idx" ON "echo_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "echo_reports_authorId_createdAt_idx" ON "echo_reports"("authorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "echo_reports_echoId_authorId_key" ON "echo_reports"("echoId", "authorId");

-- CreateIndex
CREATE UNIQUE INDEX "community_buddies_pairKey_key" ON "community_buddies"("pairKey");

-- CreateIndex
CREATE INDEX "community_buddies_recipientId_status_idx" ON "community_buddies"("recipientId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "psn_certificates_certificateId_key" ON "psn_certificates"("certificateId");

-- AddForeignKey
ALTER TABLE "echoes" ADD CONSTRAINT "echoes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echoes" ADD CONSTRAINT "echoes_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "community_circles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wellbeing_preferences" ADD CONSTRAINT "wellbeing_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_sessions" ADD CONSTRAINT "activity_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "garden_events" ADD CONSTRAINT "garden_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_memories" ADD CONSTRAINT "ai_memories_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assessment_records" ADD CONSTRAINT "assessment_records_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_profiles" ADD CONSTRAINT "community_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_comments" ADD CONSTRAINT "echo_comments_echoId_fkey" FOREIGN KEY ("echoId") REFERENCES "echoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_comments" ADD CONSTRAINT "echo_comments_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_reactions" ADD CONSTRAINT "echo_reactions_echoId_fkey" FOREIGN KEY ("echoId") REFERENCES "echoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_reactions" ADD CONSTRAINT "echo_reactions_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_reports" ADD CONSTRAINT "echo_reports_echoId_fkey" FOREIGN KEY ("echoId") REFERENCES "echoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "echo_reports" ADD CONSTRAINT "echo_reports_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_blocks" ADD CONSTRAINT "community_blocks_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_blocks" ADD CONSTRAINT "community_blocks_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_members" ADD CONSTRAINT "circle_members_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "community_circles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "circle_members" ADD CONSTRAINT "circle_members_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_buddies" ADD CONSTRAINT "community_buddies_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_buddies" ADD CONSTRAINT "community_buddies_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "community_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "psn_certificates" ADD CONSTRAINT "psn_certificates_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Move historic JSON comments/reactions without inventing account ownership.
INSERT INTO "echo_comments" ("id","echoId","legacyAlias","content","moderated","createdAt")
SELECT 'legacy-comment-' || md5(e.id || ':' || c.ordinality::text), e.id,
  COALESCE(c.value->>'username','Community member'), c.value->>'content', e.moderated, e."createdAt"
FROM "echoes" e CROSS JOIN LATERAL jsonb_array_elements(
 CASE WHEN jsonb_typeof(e.comments::jsonb)='array' THEN e.comments::jsonb ELSE '[]'::jsonb END
) WITH ORDINALITY AS c(value,ordinality)
WHERE jsonb_typeof(c.value)='object' AND length(COALESCE(c.value->>'content',''))>0;
INSERT INTO "echo_reactions" ("id","echoId","legacyKey")
SELECT 'legacy-reaction-' || md5(e.id || ':' || l.ordinality::text), e.id,
  md5(e.id || ':' || COALESCE(l.value->>'actor',l.value->>'ipAddress',l.ordinality::text))
FROM "echoes" e CROSS JOIN LATERAL jsonb_array_elements(
 CASE WHEN jsonb_typeof(e.likes::jsonb)='array' THEN e.likes::jsonb ELSE '[]'::jsonb END
) WITH ORDINALITY AS l(value,ordinality)
ON CONFLICT ("legacyKey") DO NOTHING;
UPDATE "echoes" SET "comments"='[]',"likes"='[]',"shareLogs"='[]';
UPDATE "mood_entries" SET "context"=ARRAY[]::TEXT[] WHERE "context" IS NULL;
ALTER TABLE "mood_entries" ALTER COLUMN "context" SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "mood_entries" ADD CONSTRAINT "mood_sleep_range" CHECK ("sleepHours" BETWEEN 0 AND 24);
ALTER TABLE "mood_entries" ADD CONSTRAINT "mood_energy_range" CHECK ("energy" BETWEEN 1 AND 5);
ALTER TABLE "community_blocks" ADD CONSTRAINT "no_self_block" CHECK ("blockerId"<>"blockedId");
ALTER TABLE "community_circles" ADD CONSTRAINT "small_circle_capacity" CHECK ("capacity" BETWEEN 2 AND 20);

COMMIT;
