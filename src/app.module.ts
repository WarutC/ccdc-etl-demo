import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { configuration } from 'config/configuration';

import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { EtlModule } from './etl/etl.module';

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
    DatabaseModule,
    EtlModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
