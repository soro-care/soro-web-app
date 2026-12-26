import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
export interface TimeSlot {
  startTime: string;
  endTime: string;
}
export const activeBookingStatuses = ['Pending', 'Confirmed', 'Rescheduled'] as const;
export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export function parseSlots(value: Prisma.JsonValue): TimeSlot[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((slot) =>
    slot &&
    typeof slot === 'object' &&
    !Array.isArray(slot) &&
    typeof slot.startTime === 'string' &&
    typeof slot.endTime === 'string'
      ? [{ startTime: slot.startTime, endTime: slot.endTime }]
      : [],
  );
}
export function bookingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) || !Number.isFinite(Date.parse(value)))
    throw new BadRequestException('Invalid booking date');
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}
export function validateFutureSlot(date: Date, start: string, end: string) {
  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(end) ||
    start >= end
  )
    throw new BadRequestException('Use valid HH:MM times with the end after the start');
  // The current Soro schedule is in Africa/Lagos, which uses UTC+01:00 year-round.
  if (new Date(`${date.toISOString().slice(0, 10)}T${start}:00+01:00`) <= new Date())
    throw new BadRequestException('Choose a future time slot');
}
export async function reserveSlot(
  tx: Prisma.TransactionClient,
  professionalId: string,
  counselorId: string,
  userId: string,
  date: Date,
  start: string,
  end: string,
  excludeId?: string,
) {
  validateFutureSlot(date, start, end);
  for (const key of [counselorId, userId].sort())
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
  const availability = await tx.availability.findUnique({
    where: { professional_day: { professional: professionalId, day: weekdays[date.getUTCDay()] } },
  });
  if (
    !availability?.available ||
    !parseSlots(availability.slots).some((slot) => slot.startTime === start && slot.endTime === end)
  )
    throw new BadRequestException('This slot is not offered by the professional');
  const conflict = await tx.booking.findFirst({
    where: {
      id: excludeId ? { not: excludeId } : undefined,
      date,
      OR: [{ counselorPseudonymousId: counselorId }, { userPseudonymousId: userId }],
      startTime: { lt: end },
      endTime: { gt: start },
      status: { in: [...activeBookingStatuses] },
    },
  });
  if (conflict) throw new BadRequestException('This time overlaps an existing booking');
}
