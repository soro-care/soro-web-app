import { IsBoolean } from 'class-validator';

export class CircleInviteAnswerDto {
  @IsBoolean() accepted: boolean;
}
