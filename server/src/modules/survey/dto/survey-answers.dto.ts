import { ArrayMaxSize, IsArray, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
export class SurveyAnswersDto {
  @IsArray()
  @ArrayMaxSize(2)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  goal: string[];
  @IsInt() @Min(1) @Max(5) mood: number;
  @IsInt() @Min(1) @Max(10) stressLevel: number;
  @IsInt() @Min(0) @Max(4) sleepQuality: number;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  copingStyles: string[];
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  substances: string[];
  @IsString() @MaxLength(100) previousHelp: string;
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  medications: string[];
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  symptoms: string[];
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  selfDescribe: string[];
  @IsInt() @Min(13) @Max(120) age: number;
  @IsString() @MaxLength(100) sessionType: string;
}
