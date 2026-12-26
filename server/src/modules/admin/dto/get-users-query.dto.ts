import { UserRole, UserStatus } from '@prisma/client';
import { IsIn, IsInt, Max, Min } from 'class-validator';
// src/modules/admin/dto/get-users-query.dto.ts

import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class GetUsersQueryDto {
  @IsOptional()
  @IsEnum(['USER', 'PROFESSIONAL', 'ADMIN', 'SUPERADMIN'])
  role?: UserRole;

  @IsOptional()
  @IsEnum(['Active', 'Inactive', 'Suspended'])
  status?: UserStatus;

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
  @IsIn(['createdAt', 'name', 'email', 'role', 'status'])
  sortBy?: string;

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
