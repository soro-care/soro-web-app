import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

export class GetAvailableSlotsDto {
  @IsOptional()
  @IsString()
  professionalId?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsEnum(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
  day?: string;
}
