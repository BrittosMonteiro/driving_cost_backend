import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'https://driving-cost-frontend-green.vercel.app',
];

// Compartilhado entre main.ts e os testes e2e.
export function configureApp(app: NestExpressApplication) {
  app.use(cookieParser());
  app.enableCors({ origin: ALLOWED_ORIGINS, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
