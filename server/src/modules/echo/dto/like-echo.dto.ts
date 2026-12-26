// src/modules/echo/dto/like-echo.dto.ts

import { IsNotEmpty, IsString } from 'class-validator';

export class LikeEchoDto {
  @IsString()
  @IsNotEmpty()
  storyId: string;
}
