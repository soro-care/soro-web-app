// src/modules/blog/dto/create-blog-post.dto.ts

import {
  ArrayMaxSize,
  IsUrl,
  ValidateIf,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateBlogPostDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(200)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100000)
  @MinLength(100)
  content: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string;

  @IsOptional()
  @IsString()
  @ValidateIf((_object, value: unknown) => value !== '')
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  featuredImage?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  categories?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  tags?: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  readTime?: number;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}
