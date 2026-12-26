import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
class MCQAnswer {
  @IsString() @IsNotEmpty() @MaxLength(100) questionId: string;
  @IsString() @IsNotEmpty() @MaxLength(2000) selectedOption: string;
}
class EssayAnswer {
  @IsString() @IsNotEmpty() @MaxLength(100) questionId: string;
  @IsString() @IsNotEmpty() @MaxLength(10000) answer: string;
}
export class SubmitAssessmentDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => MCQAnswer)
  mcqAnswers?: MCQAnswer[];
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => EssayAnswer)
  essayAnswers?: EssayAnswer[];
  @IsBoolean() isPreAssessment: boolean;
}
