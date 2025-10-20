import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, map } from 'rxjs';

import { retryWithBackoff } from '../shared/utils/retry.utils';
import {
  AllApplicationDataDto,
  ApplicationDto,
  CreditDto,
  DocumentDto,
  HistoryDto,
  ReferenceDto,
  VerificationDto,
} from './dtos';

@Injectable()
export class MockApiService {
  private readonly logger = new Logger(MockApiService.name);
  private readonly apiBaseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiBaseUrl =
      this.configService.get<string>('etl.mockApiUrl');
  }

  /**
   * Generic method to fetch from any endpoint with retry logic
   */
  private async fetchEndpoint<T>(
    endpoint: string,
    id: string,
    label: string,
  ): Promise<T | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/${endpoint}/${id}`;
        this.logger.debug(`[${label}] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<T>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `${label} fetch failed: ${error.message || 'Unknown error'}`,
              );
            }),
          ),
        );

        return response;
      },
      { maxAttempts: 3, delayMs: 500 },
      this.logger,
    );
  }

  /**
   * Fetch data from all 6 endpoints with proper chaining for documents
   */
  async fetchAllApplicationData(
    applicationId: string,
  ): Promise<AllApplicationDataDto> {
    const startTime = Date.now();
    const successfulEndpoints: string[] = [];
    const failedEndpoints: string[] = [];

    this.logger.log(
      `Fetching all data for application ${applicationId} from 6 endpoints...`,
    );

    // Step 1: Fetch profile first to get documentId
    const profile = await this.fetchEndpoint<ApplicationDto>(
      'applications',
      applicationId,
      'Profile',
    );

    if (profile) {
      successfulEndpoints.push('profile');
    } else {
      failedEndpoints.push('profile');
    }

    // Step 2: Fetch document using documentId from profile
    let documents: DocumentDto | null = null;
    if (profile?.documentId) {
      documents = await this.fetchEndpoint<DocumentDto>(
        'documents',
        profile.documentId,
        'Documents',
      );
      if (documents) {
        successfulEndpoints.push('documents');
      } else {
        failedEndpoints.push('documents');
      }
    } else {
      this.logger.warn(`No documentId found for ${applicationId}`);
      failedEndpoints.push('documents');
    }

    // Step 3: Fetch remaining endpoints in parallel
    const [history, verification, credit, references] =
      await Promise.all([
        this.fetchEndpoint<HistoryDto>(
          'history',
          applicationId,
          'History',
        ),
        this.fetchEndpoint<VerificationDto>(
          'verification',
          applicationId,
          'Verification',
        ),
        this.fetchEndpoint<CreditDto>(
          'credit',
          applicationId,
          'Credit',
        ),
        this.fetchEndpoint<ReferenceDto>(
          'references',
          applicationId,
          'References',
        ),
      ]);

    // Track success/failure for remaining endpoints
    if (history) successfulEndpoints.push('history');
    else failedEndpoints.push('history');
    if (verification) successfulEndpoints.push('verification');
    else failedEndpoints.push('verification');
    if (credit) successfulEndpoints.push('credit');
    else failedEndpoints.push('credit');
    if (references) successfulEndpoints.push('references');
    else failedEndpoints.push('references');

    const totalProcessingTimeMs = Date.now() - startTime;

    this.logger.log(
      `Completed fetching for ${applicationId}: ${successfulEndpoints.length}/6 endpoints successful (${totalProcessingTimeMs}ms)`,
    );

    if (failedEndpoints.length > 0) {
      this.logger.warn(
        `Failed endpoints for ${applicationId}: ${failedEndpoints.join(', ')}`,
      );
    }

    return {
      profile,
      documents,
      history,
      verification,
      credit,
      references,
      metadata: {
        successfulEndpoints,
        failedEndpoints,
        totalProcessingTimeMs,
      },
    };
  }

  /**
   * Transform and merge all API responses into enriched data
   */
  transformApplicationData(
    csvData: Record<string, any>,
    allApiData: AllApplicationDataDto,
  ): Record<string, any> {
    const {
      profile,
      documents,
      history,
      verification,
      credit,
      references,
    } = allApiData;

    // Calculate comprehensive score using all available data
    const calculatedScore = this.calculateComprehensiveScore(
      csvData,
      profile,
      documents,
      verification,
      credit,
      references,
    );

    return {
      applicationId: profile?.applicationId || csvData.application_id,
      status: profile?.status || 'unknown',
      applicantName: profile?.applicantName || 'Unknown',
      email: profile?.email || '',
      calculatedScore,
      enrichedMetadata: {
        // CSV data
        ...csvData,
        // Profile data
        ...(profile?.metadata || {}),
        // Documents summary
        documentVerificationScore: documents?.verificationScore,
        certifications: documents?.certifications,
        // History summary
        submittedAt: history?.submittedAt,
        reviewedAt: history?.reviewedAt,
        timelineLength: history?.timeline?.length || 0,
        // Verification summary
        identityVerified: verification?.identityVerified,
        backgroundCheckStatus: verification?.backgroundCheck?.status,
        riskScore: verification?.riskScore,
        // Credit summary
        creditScore: credit?.creditScore,
        creditRating: credit?.rating,
        // References summary
        averageReferenceRating: references?.averageRating,
        totalReferences: references?.totalReferences,
        // Metadata
        apiCallMetadata: allApiData.metadata,
        processedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Calculate comprehensive score from multiple data sources
   */
  private calculateComprehensiveScore(
    csvData: Record<string, any>,
    profile: ApplicationDto | null,
    documents: DocumentDto | null,
    verification: VerificationDto | null,
    credit: CreditDto | null,
    references: ReferenceDto | null,
  ): number {
    let score = profile?.score || 50; // Base score

    // CSV bonuses/penalties
    if (csvData.bonus_points) {
      score += parseInt(csvData.bonus_points) || 0;
    }
    if (csvData.penalty_points) {
      score -= parseInt(csvData.penalty_points) || 0;
    }

    // Documents boost (max +10)
    if (documents) {
      const docBonus = Math.floor(
        (documents.verificationScore / 100) * 10,
      );
      score += docBonus;
    }

    // Verification penalty (risk score impacts negatively)
    if (verification) {
      const verificationPenalty = Math.floor(
        verification.riskScore / 10,
      );
      score -= verificationPenalty;
    }

    // Credit score boost/penalty (max ±15)
    if (credit) {
      if (credit.creditScore >= 750) score += 15;
      else if (credit.creditScore >= 700) score += 10;
      else if (credit.creditScore >= 650) score += 5;
      else if (credit.creditScore < 600) score -= 10;
    }

    // References boost (max +10)
    if (references && references.averageRating) {
      const refBonus = Math.floor(references.averageRating * 2);
      score += refBonus;
    }

    // Clamp to 0-100
    return Math.max(0, Math.min(100, Math.floor(score)));
  }
}
