import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';

class BackgroundCheckDto {
  @IsString()
  status: string;

  @IsString()
  completedAt: string;
}

class EmploymentHistoryDto {
  @IsBoolean()
  verified: boolean;

  @IsNumber()
  yearsConfirmed: number;
}

export class VerificationDto {
  @IsString()
  applicationId: string;

  @IsBoolean()
  identityVerified: boolean;

  @ValidateNested()
  @Type(() => BackgroundCheckDto)
  backgroundCheck: BackgroundCheckDto;

  @ValidateNested()
  @Type(() => EmploymentHistoryDto)
  employmentHistory: EmploymentHistoryDto;

  @IsBoolean()
  educationVerified: boolean;

  @IsString()
  criminalRecord: string;

  @IsNumber()
  riskScore: number;
}
