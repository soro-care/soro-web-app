import { UserStatus } from '@prisma/client';
// src/modules/admin/dto/update-user-status.dto.ts

import { IsEnum } from 'class-validator';

export class UpdateUserStatusDto {
  @IsEnum(['Active', 'Inactive', 'Suspended'])
  status: UserStatus;
}
