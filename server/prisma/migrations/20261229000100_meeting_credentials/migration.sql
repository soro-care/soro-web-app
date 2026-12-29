CREATE TABLE "meeting_credentials" (
    "bookingId" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "hostUrlEncrypted" TEXT NOT NULL,
    CONSTRAINT "meeting_credentials_pkey" PRIMARY KEY ("bookingId"),
    CONSTRAINT "meeting_credentials_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
