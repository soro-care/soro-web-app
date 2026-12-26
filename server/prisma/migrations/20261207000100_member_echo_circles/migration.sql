ALTER TABLE "community_circles"
ADD COLUMN "private" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "ownerProfileId" TEXT;

CREATE INDEX "community_circles_ownerProfileId_idx" ON "community_circles"("ownerProfileId");

ALTER TABLE "community_circles"
ADD CONSTRAINT "community_circles_ownerProfileId_fkey"
FOREIGN KEY ("ownerProfileId") REFERENCES "community_profiles"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "circle_invites" (
  "id" TEXT NOT NULL,
  "circleId" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "inviterProfileId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "respondedAt" TIMESTAMP(3),
  CONSTRAINT "circle_invites_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "circle_invites_circleId_profileId_key" ON "circle_invites"("circleId", "profileId");
CREATE INDEX "circle_invites_profileId_status_createdAt_idx" ON "circle_invites"("profileId", "status", "createdAt");

ALTER TABLE "circle_invites"
ADD CONSTRAINT "circle_invites_circleId_fkey"
FOREIGN KEY ("circleId") REFERENCES "community_circles"("id")
ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "circle_invites_profileId_fkey"
FOREIGN KEY ("profileId") REFERENCES "community_profiles"("id")
ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "circle_invites_inviterProfileId_fkey"
FOREIGN KEY ("inviterProfileId") REFERENCES "community_profiles"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
