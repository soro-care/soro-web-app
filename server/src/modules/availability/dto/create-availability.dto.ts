// src/modules/availability/dto/create-availability.dto.ts

import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsString, ValidateNested } from 'class-validator';

export class TimeSlotDto {
  @IsString()
  @IsNotEmpty()
  startTime: string; // HH:MM format

  @IsString()
  @IsNotEmpty()
  endTime: string; // HH:MM format
}

export class CreateAvailabilityDto {
  @IsEnum(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
  day: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TimeSlotDto)
  slots: TimeSlotDto[];

  @IsBoolean()
  available: boolean;
}
