import { BookingStatus } from '@prisma/client';
import { IsInt, Max, Min } from 'class-validator';
// src/modules/admin/dto/get-bookings-query.dto.ts

import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class GetBookingsQueryDto {
  @IsOptional()
  @IsEnum(['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'])
  status?: BookingStatus;

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  professionalId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
