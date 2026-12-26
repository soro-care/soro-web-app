// src/modules/psn/dto/update-module.dto.ts

import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateModuleDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  @MinLength(50)
  content?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  order?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(4)
  weekNumber?: number;

  @IsOptional()
  @IsDateString()
  unlockDate?: string;
}
