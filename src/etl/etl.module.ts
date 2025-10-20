import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';

import { CsvReaderService } from './csv-reader.service';
import { EtlService } from './etl.service';
import { FileWatcherService } from './file-watcher.service';
import { JobProcessorService } from './job-processor.service';
import { SchedulerService } from './scheduler.service';
import { ApiClientModule } from '../api-client/api-client.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    DatabaseModule,
    ApiClientModule,
    ScheduleModule.forRoot(),
  ],
  providers: [
    EtlService,
    CsvReaderService,
    FileWatcherService,
    JobProcessorService,
    SchedulerService,
  ],
  exports: [EtlService],
})
export class EtlModule {}
