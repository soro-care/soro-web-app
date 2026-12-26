CREATE TABLE "professional_booking_notes" (
  "bookingId" TEXT NOT NULL PRIMARY KEY,
  "encryptedContent" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "professional_booking_notes_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
