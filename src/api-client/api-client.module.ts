import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { MockApiService } from './mock-api.service';

@Module({
  imports: [HttpModule],
  providers: [MockApiService],
  exports: [MockApiService],
})
export class ApiClientModule {}
