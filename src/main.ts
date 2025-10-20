import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);

    const configService = app.get(ConfigService);
    const port = configService.get('PORT');

    app.useGlobalPipes(new ValidationPipe());
    app.setGlobalPrefix(process.env.API_PREFIX || '/api/v1');

    await app.listen(port);
    Logger.log(
      `🚀 Core service running on http://localhost:${port} in ${process.env.NODE_ENV} version: 1.0`,
      'Bootstrap',
    );
  } catch (error) {
    console.error(`Failed to initialize, due to ${error}`);
    process.exit(1);
  }
}
bootstrap();
