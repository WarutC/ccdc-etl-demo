import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CsvReaderService } from './csv-reader.service';
import { JobProcessorService } from './job-processor.service';
import {
  Application,
  AuditAction,
  AuditLog,
  Job,
  JobStatus,
} from '../database/entities';
import { FAILED_DIR, PROCESSED_DIR } from '../shared/constants/paths';
import { archiveFile, moveFile } from '../shared/utils/file.utils';

@Injectable()
export class EtlService {
  private readonly logger = new Logger(EtlService.name);

  constructor(
    @InjectRepository(Job)
    private readonly jobRepository: Repository<Job>,
    @InjectRepository(Application)
    private readonly applicationRepository: Repository<Application>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly csvReaderService: CsvReaderService,
    private readonly jobProcessorService: JobProcessorService,
  ) {}

  async processFile(filePath: string): Promise<void> {
    const filename = filePath.split('/').pop();
    this.logger.log(`Starting to process file: ${filename}`);

    const existingJob = await this.jobRepository.findOne({
      where: { filename },
    });

    if (existingJob) {
      this.logger.warn(
        `File ${filename} has already been processed. Skipping.`,
      );
      return;
    }

    const job = await this.createJob(filename);

    try {
      await this.updateJobStatus(job, JobStatus.PROCESSING);

      const rows = await this.csvReaderService.readCsv(filePath);
      job.totalRecords = rows.length;
      await this.jobRepository.save(job);

      await this.processRows(job, rows);

      await this.updateJobStatus(job, JobStatus.COMPLETED);

      await archiveFile(filePath, PROCESSED_DIR);

      await this.auditLogRepository.save({
        action: AuditAction.FILE_ARCHIVED,
        entityType: 'Job',
        entityId: job.id,
        metadata: { filename, recordCount: rows.length },
        message: `Successfully processed and archived file ${filename}`,
      });

      this.logger.log(
        `Successfully completed processing file: ${filename} (${rows.length} records)`,
      );
    } catch (error) {
      this.logger.error(`Failed to process file ${filename}:`, error);

      job.error = error.message || 'Unknown error';
      await this.updateJobStatus(job, JobStatus.FAILED);

      await moveFile(filePath, FAILED_DIR);

      await this.auditLogRepository.save({
        action: AuditAction.JOB_FAILED,
        entityType: 'Job',
        entityId: job.id,
        metadata: { filename, error: error.message },
        message: `Failed to process file ${filename}`,
      });

      throw error;
    }
  }

  private async createJob(filename: string): Promise<Job> {
    const job = this.jobRepository.create({
      filename,
      status: JobStatus.PENDING,
    });

    await this.jobRepository.save(job);

    await this.auditLogRepository.save({
      action: AuditAction.JOB_CREATED,
      entityType: 'Job',
      entityId: job.id,
      metadata: { filename },
      message: `Created job for file ${filename}`,
    });

    return job;
  }

  private async updateJobStatus(
    job: Job,
    status: JobStatus,
  ): Promise<void> {
    job.status = status;

    if (status === JobStatus.PROCESSING) {
      job.startedAt = new Date();
      await this.auditLogRepository.save({
        action: AuditAction.JOB_STARTED,
        entityType: 'Job',
        entityId: job.id,
        message: `Started processing job ${job.id}`,
      });
    } else if (status === JobStatus.COMPLETED) {
      job.completedAt = new Date();
      await this.auditLogRepository.save({
        action: AuditAction.JOB_COMPLETED,
        entityType: 'Job',
        entityId: job.id,
        message: `Completed processing job ${job.id}`,
      });
    }

    await this.jobRepository.save(job);
  }

  private async processRows(job: Job, rows: any[]): Promise<void> {
    let processedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const validation = this.csvReaderService.validateRow(
        row,
        i + 1,
      );

      if (!validation.valid) {
        this.logger.warn(validation.error);
        failedCount++;
        continue;
      }

      try {
        const application = await this.saveApplication(
          job,
          row,
          i + 1,
        );
        await this.jobProcessorService.processApplication(
          application,
        );
        processedCount++;
      } catch (error) {
        this.logger.error(`Failed to process row ${i + 1}:`, error);
        failedCount++;
      }

      job.processedRecords = processedCount;
      job.failedRecords = failedCount;
      await this.jobRepository.save(job);
    }

    this.logger.log(
      `Processed ${processedCount} records, ${failedCount} failed`,
    );
  }

  private async saveApplication(
    job: Job,
    row: any,
    rowNumber: number,
  ): Promise<Application> {
    const { application_id, ...metadata } = row;

    const application = this.applicationRepository.create({
      applicationId: application_id,
      jobId: job.id,
      metadata,
      rowNumber,
    });

    return await this.applicationRepository.save(application);
  }
}
