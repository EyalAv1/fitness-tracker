import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors();
  // Meal photos for AI logging are sent as base64 JSON.
  app.useBodyParser('json', { limit: '8mb' });
  await app.listen(3000);
  console.log('Server runs smoothly on: http://localhost:3000');
}
bootstrap();
