import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as fs from 'fs/promises';
import { join } from 'path';

import { EtlService } from './etl.service';
import { INPUT_DIR } from '../shared/constants/paths';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly etlService: EtlService) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async scanForNewFiles() {
    this.logger.debug('Scanning for new CSV files...');

    try {
      const files = await fs.readdir(INPUT_DIR);
      const csvFiles = files.filter((file) => file.endsWith('.csv'));

      if (csvFiles.length === 0) {
        this.logger.debug('No CSV files found');
        return;
      }

      this.logger.log(
        `Found ${csvFiles.length} CSV file(s) to process`,
      );

      for (const file of csvFiles) {
        const filePath = join(INPUT_DIR, file);
        await this.etlService.processFile(filePath);
      }
    } catch (error) {
      this.logger.error('Error scanning for files:', error);
    }
  }
}
