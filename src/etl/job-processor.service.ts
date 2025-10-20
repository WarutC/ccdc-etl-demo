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

      // Fetch data from all 6 endpoints in parallel
      const allApiData =
        await this.mockApiService.fetchAllApplicationData(
          application.applicationId,
        );

      // Check if we have at least the critical endpoints (profile)
      if (!allApiData.profile) {
        await this.saveFailedResult(
          application,
          'Failed to fetch critical data (profile) from API',
          startTime,
        );
        return;
      }

      // Check if too many endpoints failed (allow max 2 failures out of 6)
      if (allApiData.metadata.failedEndpoints.length > 2) {
        await this.saveFailedResult(
          application,
          `Too many endpoint failures: ${allApiData.metadata.failedEndpoints.join(', ')}`,
          startTime,
        );
        return;
      }

      // Transform and merge all API data
      const transformedData =
        this.mockApiService.transformApplicationData(
          application.metadata,
          allApiData,
        );

      await this.saveSuccessResult(
        application,
        allApiData,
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
          successfulEndpoints:
            allApiData.metadata.successfulEndpoints,
          failedEndpoints: allApiData.metadata.failedEndpoints,
          apiCallTime: allApiData.metadata.totalProcessingTimeMs,
        },
        message: `Successfully processed application ${application.applicationId} with ${allApiData.metadata.successfulEndpoints.length}/6 endpoints`,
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
