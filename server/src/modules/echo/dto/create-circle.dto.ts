import { IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateCircleDto {
  @IsString() @MinLength(3) @MaxLength(80) title: string;
  @IsString() @MinLength(10) @MaxLength(400) description: string;
  @IsInt() @Min(2) @Max(12) capacity: number;
}
