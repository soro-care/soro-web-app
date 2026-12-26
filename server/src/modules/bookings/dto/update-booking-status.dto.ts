// src/modules/users/dto/get-users-query.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class UpdateBookingStatusDto {
  @IsOptional()
  @IsString()
  cancellationReason?: string;
}
