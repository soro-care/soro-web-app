import { IsIn, IsInt, Max, Min } from 'class-validator';
// src/modules/echo/dto/get-echoes-query.dto.ts

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class GetEchoesQueryDto {
  @IsOptional()
  @IsEnum([
    'pressure',
    'burnout',
    'not-enough',
    'silence',
    'rage',
    'exhaustion',
    'gratitude',
    'victory',
    'hope',
    'resilience',
  ])
  room?: string;

  @IsOptional()
  @IsEnum(['struggle', 'positive', 'neutral'])
  sentiment?: string;

  @IsOptional()
  @IsIn(['heavy', 'light'])
  roomGroup?: 'heavy' | 'light';

  @IsOptional()
  @IsString()
  search?: string;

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
  @IsString()
  @IsIn(['createdAt', 'wordCount', 'shareCount'])
  sortBy?: string;

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  moderated?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  crisisFlag?: boolean;
}
