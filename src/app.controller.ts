import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('/ping')
  ping() {
    return {
      message: 'ok',
      date: new Date().toISOString(),
    };
  }
}
