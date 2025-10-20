import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

import { ApplicationDto } from './application.dto';
import { CreditDto } from './credit.dto';
import { DocumentDto } from './document.dto';
import { HistoryDto } from './history.dto';
import { ReferenceDto } from './reference.dto';
import { VerificationDto } from './verification.dto';

class ApiMetadataDto {
  @IsArray()
  @IsString({ each: true })
  successfulEndpoints: string[];

  @IsArray()
  @IsString({ each: true })
  failedEndpoints: string[];

  @IsNumber()
  totalProcessingTimeMs: number;
}

export class AllApplicationDataDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => ApplicationDto)
  profile: ApplicationDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => DocumentDto)
  documents: DocumentDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => HistoryDto)
  history: HistoryDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => VerificationDto)
  verification: VerificationDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreditDto)
  credit: CreditDto | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => ReferenceDto)
  references: ReferenceDto | null;

  @ValidateNested()
  @Type(() => ApiMetadataDto)
  metadata: ApiMetadataDto;
}
