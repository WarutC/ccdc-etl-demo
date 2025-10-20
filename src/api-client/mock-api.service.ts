import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, map } from 'rxjs';

export interface ApplicationData {
  applicationId: string;
  status: string;
  applicantName: string;
  email: string;
  score: number;
  metadata: Record<string, any>;
}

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

  async getApplicationData(
    applicationId: string,
  ): Promise<ApplicationData | null> {
    try {
      const url = `${this.apiBaseUrl}/applications/${applicationId}`;
      this.logger.debug(`Fetching application data from ${url}`);

      const response = await firstValueFrom(
        this.httpService.get<ApplicationData>(url).pipe(
          map((res) => res.data),
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to fetch application ${applicationId}: ${error.message}`,
            );
            throw error;
          }),
        ),
      );

      return response;
    } catch (error) {
      this.logger.error(
        `Error fetching application ${applicationId}:`,
        error,
      );
      return null;
    }
  }

  transformApplicationData(
    csvData: Record<string, any>,
    apiData: ApplicationData,
  ): Record<string, any> {
    return {
      applicationId: apiData.applicationId,
      status: apiData.status,
      applicantName: apiData.applicantName,
      email: apiData.email,
      calculatedScore: this.calculateScore(apiData.score, csvData),
      enrichedMetadata: {
        ...csvData,
        ...apiData.metadata,
        processedAt: new Date().toISOString(),
      },
    };
  }

  private calculateScore(
    baseScore: number,
    csvData: Record<string, any>,
  ): number {
    let score = baseScore;

    if (csvData.bonus_points) {
      score += parseInt(csvData.bonus_points) || 0;
    }

    if (csvData.penalty_points) {
      score -= parseInt(csvData.penalty_points) || 0;
    }

    return Math.max(0, Math.min(100, score));
  }
}
