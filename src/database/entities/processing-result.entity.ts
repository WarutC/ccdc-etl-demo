import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Application } from './application.entity';

export enum ProcessingStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  SKIPPED = 'skipped',
}

@Entity('processing_results')
export class ProcessingResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'application_id' })
  applicationId: string;

  @Column({
    type: 'enum',
    enum: ProcessingStatus,
    default: ProcessingStatus.SUCCESS,
  })
  status: ProcessingStatus;

  @Column({ type: 'jsonb', nullable: true, name: 'api_response' })
  apiResponse: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true, name: 'transformed_data' })
  transformedData: Record<string, any>;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage: string;

  @Column({ name: 'processing_time_ms', nullable: true })
  processingTimeMs: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(
    () => Application,
    (application) => application.processingResult,
  )
  @JoinColumn({ name: 'application_id' })
  application: Application;
}
