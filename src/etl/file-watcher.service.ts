import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as chokidar from 'chokidar';

import { EtlService } from './etl.service';
import { INPUT_DIR } from '../shared/constants/paths';
import { ensureDirectoryExists } from '../shared/utils/file.utils';

@Injectable()
export class FileWatcherService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(FileWatcherService.name);
  private watcher: chokidar.FSWatcher;

  constructor(private readonly etlService: EtlService) {}

  async onModuleInit() {
    await ensureDirectoryExists(INPUT_DIR);
    await this.startWatching();
  }

  onModuleDestroy() {
    if (this.watcher) {
      this.watcher.close();
      this.logger.log('File watcher stopped');
    }
  }

  private async startWatching() {
    this.logger.log(
      `Starting file watcher on directory: ${INPUT_DIR}`,
    );

    this.watcher = chokidar.watch(`${INPUT_DIR}/*.csv`, {
      persistent: true,
      ignoreInitial: false,
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100,
      },
    });

    this.watcher
      .on('add', (filePath) => {
        this.logger.log(`New CSV file detected: ${filePath}`);
        this.handleNewFile(filePath);
      })
      .on('error', (error) => {
        this.logger.error('File watcher error:', error);
      });

    this.logger.log('File watcher started successfully');
  }

  private async handleNewFile(filePath: string) {
    try {
      await this.etlService.processFile(filePath);
    } catch (error) {
      this.logger.error(`Failed to process file ${filePath}:`, error);
    }
  }
}
