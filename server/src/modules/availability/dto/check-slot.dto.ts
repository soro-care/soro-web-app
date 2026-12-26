import { IsDateString, IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class CheckSlotDto {
  @IsDateString()
  date: string;
  @IsString()
  @IsNotEmpty()
  professionalId: string;

  @IsEnum(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
  day: string;

  @IsString()
  @IsNotEmpty()
  startTime: string;

  @IsString()
  @IsNotEmpty()
  endTime: string;
}
