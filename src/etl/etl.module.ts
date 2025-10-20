import { forwardRef, Module } from '@nestjs/common';

import { CsvReaderService } from './csv-reader.service';
import { EtlService } from './etl.service';
import { FileWatcherService } from './file-watcher.service';
import { JobProcessorService } from './job-processor.service';
import { ApiClientModule } from '../api-client/api-client.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    forwardRef(() => DatabaseModule),
    forwardRef(() => ApiClientModule),
  ],
  providers: [
    EtlService,
    CsvReaderService,
    FileWatcherService,
    JobProcessorService,
  ],
  exports: [EtlService],
})
export class EtlModule {}
