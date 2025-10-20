import { Type } from 'class-transformer';
import { IsArray, IsString, ValidateNested } from 'class-validator';

class TimelineEventDto {
  @IsString()
  action: string;

  @IsString()
  timestamp: string;
}

export class HistoryDto {
  @IsString()
  applicationId: string;

  @IsString()
  submittedAt: string;

  @IsString()
  reviewedAt: string;

  @IsString()
  interviewScheduled: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TimelineEventDto)
  timeline: TimelineEventDto[];

  @IsString()
  notes: string;
}
