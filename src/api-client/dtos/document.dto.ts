import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsObject,
  IsString,
  ValidateNested,
} from 'class-validator';

class DocumentStatusDto {
  @IsString()
  status: string;

  @IsString()
  uploadedAt: string;
}

export class DocumentDto {
  @IsString()
  applicationId: string;

  @ValidateNested()
  @Type(() => DocumentStatusDto)
  resume: DocumentStatusDto;

  @ValidateNested()
  @Type(() => DocumentStatusDto)
  coverLetter: DocumentStatusDto;

  @IsArray()
  @IsString({ each: true })
  certifications: string[];

  @IsNumber()
  verificationScore: number;
}
