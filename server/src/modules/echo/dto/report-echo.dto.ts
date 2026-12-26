// src/modules/echo/dto/report-echo.dto.ts

import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ReportEchoDto {
  @IsString()
  @IsNotEmpty()
  storyId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
