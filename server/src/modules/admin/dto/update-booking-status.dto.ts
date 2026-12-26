import { BookingStatus } from '@prisma/client';
// src/modules/admin/dto/update-booking-status.dto.ts

import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateBookingStatusDto {
  @IsEnum(['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'])
  status: BookingStatus;

  @IsOptional()
  @IsString()
  cancellationReason?: string;
}
