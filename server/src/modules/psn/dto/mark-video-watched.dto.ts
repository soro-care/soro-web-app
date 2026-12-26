// src/modules/psn/dto/mark-video-watched.dto.ts

import { IsNotEmpty, IsString } from 'class-validator';

export class MarkVideoWatchedDto {
  @IsString()
  @IsNotEmpty()
  moduleId: string;
}
