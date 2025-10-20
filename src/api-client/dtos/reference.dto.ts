import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';

class ProfessionalReferenceDto {
  @IsString()
  name: string;

  @IsString()
  title: string;

  @IsString()
  company: string;

  @IsNumber()
  rating: number;

  @IsBoolean()
  verified: boolean;
}

class AcademicReferenceDto {
  @IsString()
  name: string;

  @IsString()
  title: string;

  @IsString()
  institution: string;

  @IsBoolean()
  verified: boolean;
}

export class ReferenceDto {
  @IsString()
  applicationId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProfessionalReferenceDto)
  professionalReferences: ProfessionalReferenceDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AcademicReferenceDto)
  academicReferences: AcademicReferenceDto[];

  @IsNumber()
  averageRating: number;

  @IsNumber()
  totalReferences: number;
}
