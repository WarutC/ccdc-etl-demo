import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as fs from 'fs/promises';
import { join } from 'path';

import { EtlService } from './etl/etl.service';
import { INPUT_DIR } from './shared/constants/paths';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);
  private isReady = false;

  constructor(private readonly etlService: EtlService) {}

  async onModuleInit() {
    // Wait a bit for database to be fully initialized
    await new Promise((resolve) => setTimeout(resolve, 2000));
    this.isReady = true;
    this.logger.log('Scheduler initialized and ready');
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  async scanForNewFiles() {
    if (!this.isReady) {
      this.logger.debug('Scheduler not ready yet, skipping scan');
      return;
    }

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
