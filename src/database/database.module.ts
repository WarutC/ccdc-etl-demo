import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  Application,
  AuditLog,
  Job,
  ProcessingResult,
} from './entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Job,
      Application,
      ProcessingResult,
      AuditLog,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
