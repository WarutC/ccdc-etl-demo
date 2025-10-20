import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { configuration } from 'config/configuration';

import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import {
  Application,
  AuditLog,
  Job,
  ProcessingResult,
} from './database/entities';
import { EtlModule } from './etl/etl.module';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      cache: true,
      envFilePath: `${process.cwd()}/config/env/${
        process.env.NODE_ENV
      }.env`,
      load: [configuration],
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.dbname'),
        entities: [Job, Application, ProcessingResult, AuditLog],
        synchronize: configService.get('NODE_ENV') === 'development',
        logging: ['info'], // ['info', 'warn', 'error', 'query', 'schema'],
      }),
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    EtlModule,
  ],
  controllers: [AppController],
  providers: [SchedulerService],
})
export class AppModule {}
