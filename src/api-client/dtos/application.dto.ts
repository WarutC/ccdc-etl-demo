import { IsEmail, IsNumber, IsObject, IsString } from 'class-validator';

export class ApplicationDto {
  @IsString()
  applicationId: string;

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
