// src/modules/echo/dto/get-room-stats-query.dto.ts

import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class GetRoomStatsQueryDto {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includeTrending?: boolean;
}
