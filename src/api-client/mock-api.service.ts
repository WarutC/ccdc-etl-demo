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
   * Fetch data from all 6 endpoints in parallel with retry logic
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

    // Execute all 6 API calls in parallel using Promise.allSettled
    const [
      profileResult,
      documentsResult,
      historyResult,
      verificationResult,
      creditResult,
      referencesResult,
    ] = await Promise.allSettled([
      this.getProfile(applicationId),
      this.getDocuments(applicationId),
      this.getHistory(applicationId),
      this.getVerification(applicationId),
      this.getCredit(applicationId),
      this.getReferences(applicationId),
    ]);

    // Process results
    const profile =
      profileResult.status === 'fulfilled'
        ? profileResult.value
        : null;
    const documents =
      documentsResult.status === 'fulfilled'
        ? documentsResult.value
        : null;
    const history =
      historyResult.status === 'fulfilled'
        ? historyResult.value
        : null;
    const verification =
      verificationResult.status === 'fulfilled'
        ? verificationResult.value
        : null;
    const credit =
      creditResult.status === 'fulfilled' ? creditResult.value : null;
    const references =
      referencesResult.status === 'fulfilled'
        ? referencesResult.value
        : null;

    // Track success/failure
    if (profile) successfulEndpoints.push('profile');
    else failedEndpoints.push('profile');
    if (documents) successfulEndpoints.push('documents');
    else failedEndpoints.push('documents');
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
   * Get profile/basic info
   */
  private async getProfile(
    applicationId: string,
  ): Promise<ApplicationDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/applications/${applicationId}`;
        this.logger.debug(`[Profile] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<ApplicationDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `Profile fetch failed: ${error.message || 'Unknown error'}`,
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
   * Get documents data
   */
  private async getDocuments(
    applicationId: string,
  ): Promise<DocumentDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/documents/${applicationId}`;
        this.logger.debug(`[Documents] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<DocumentDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `Documents fetch failed: ${error.message || 'Unknown error'}`,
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
   * Get history data
   */
  private async getHistory(
    applicationId: string,
  ): Promise<HistoryDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/history/${applicationId}`;
        this.logger.debug(`[History] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<HistoryDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `History fetch failed: ${error.message || 'Unknown error'}`,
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
   * Get verification data
   */
  private async getVerification(
    applicationId: string,
  ): Promise<VerificationDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/verification/${applicationId}`;
        this.logger.debug(`[Verification] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<VerificationDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `Verification fetch failed: ${error.message || 'Unknown error'}`,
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
   * Get credit data
   */
  private async getCredit(
    applicationId: string,
  ): Promise<CreditDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/credit/${applicationId}`;
        this.logger.debug(`[Credit] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<CreditDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `Credit fetch failed: ${error.message || 'Unknown error'}`,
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
   * Get references data
   */
  private async getReferences(
    applicationId: string,
  ): Promise<ReferenceDto | null> {
    return retryWithBackoff(
      async () => {
        const url = `${this.apiBaseUrl}/references/${applicationId}`;
        this.logger.debug(`[References] Fetching from ${url}`);

        const response = await firstValueFrom(
          this.httpService.get<ReferenceDto>(url).pipe(
            map((res) => res.data),
            catchError((error: AxiosError) => {
              throw new Error(
                `References fetch failed: ${error.message || 'Unknown error'}`,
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
