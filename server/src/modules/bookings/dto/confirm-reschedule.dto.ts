import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmRescheduleDto {
  @IsBoolean()
  accept: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  rejectionReason?: string;
}
