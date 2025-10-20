import {
  IsEmail,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

export class ApplicationDto {
  @IsString()
  applicationId: string;

  @IsString()
  @IsOptional()
  documentId?: string;

  @IsString()
  status: string;

  @IsString()
  applicantName: string;

  @IsEmail()
  email: string;

  @IsNumber()
  score: number;

  @IsObject()
  metadata: Record<string, any>;
}
