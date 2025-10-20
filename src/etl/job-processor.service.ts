import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MockApiService } from '../api-client/mock-api.service';
import {
  Application,
  AuditAction,
  AuditLog,
  ProcessingResult,
  ProcessingStatus,
} from '../database/entities';

@Injectable()
export class JobProcessorService {
  private readonly logger = new Logger(JobProcessorService.name);

  constructor(
    @InjectRepository(Application)
    private readonly applicationRepository: Repository<Application>,
    @InjectRepository(ProcessingResult)
    private readonly processingResultRepository: Repository<ProcessingResult>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly mockApiService: MockApiService,
  ) {}

  async processApplication(application: Application): Promise<void> {
    const startTime = Date.now();

    try {
      this.logger.debug(
        `Processing application ${application.applicationId}`,
      );

      const apiData = await this.mockApiService.getApplicationData(
        application.applicationId,
      );

      if (!apiData) {
        await this.saveFailedResult(
          application,
          'Failed to fetch data from API',
          startTime,
        );
        return;
      }

      const transformedData =
        this.mockApiService.transformApplicationData(
          application.metadata,
          apiData,
        );

      await this.saveSuccessResult(
        application,
        apiData,
        transformedData,
        startTime,
      );

      await this.auditLogRepository.save({
        action: AuditAction.RECORD_PROCESSED,
        entityType: 'Application',
        entityId: application.id,
        metadata: {
          applicationId: application.applicationId,
          processingTime: Date.now() - startTime,
        },
        message: `Successfully processed application ${application.applicationId}`,
      });
    } catch (error) {
      this.logger.error(
        `Error processing application ${application.applicationId}:`,
        error,
      );

      await this.saveFailedResult(
        application,
        error.message || 'Unknown error',
        startTime,
      );

      await this.auditLogRepository.save({
        action: AuditAction.RECORD_FAILED,
        entityType: 'Application',
        entityId: application.id,
        metadata: {
          applicationId: application.applicationId,
          error: error.message,
        },
        message: `Failed to process application ${application.applicationId}`,
      });

      throw error;
    }
  }

  private async saveSuccessResult(
    application: Application,
    apiResponse: any,
    transformedData: any,
    startTime: number,
  ): Promise<void> {
    await this.processingResultRepository.save({
      applicationId: application.id,
      status: ProcessingStatus.SUCCESS,
      apiResponse,
      transformedData,
      processingTimeMs: Date.now() - startTime,
    });
  }

  private async saveFailedResult(
    application: Application,
    errorMessage: string,
    startTime: number,
  ): Promise<void> {
    await this.processingResultRepository.save({
      applicationId: application.id,
      status: ProcessingStatus.FAILED,
      errorMessage,
      processingTimeMs: Date.now() - startTime,
    });
  }
}
