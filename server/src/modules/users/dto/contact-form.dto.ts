// src/modules/users/dto/contact-form.dto.ts
import { IsIn, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ContactFormDto {
  @IsOptional() @IsIn(['support', 'enquiry', 'partnership']) purpose?: string;
  @IsOptional() @IsString() @MaxLength(150) organization?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message: string;
}
