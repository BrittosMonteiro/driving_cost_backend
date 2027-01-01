import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  // Dia, semana, mês e ano são calculados no fuso do processo. Sem isto, um
  // servidor em UTC joga registros feitos à noite para o dia seguinte.
  process.env.TZ = process.env.APP_TIMEZONE ?? 'America/Sao_Paulo';

  const app = await NestFactory.create(AppModule);

  const allowedOrigins = [
    'http://localhost:3000',
    'https://driving-cost-frontend-green.vercel.app',
  ];

  app.use(cookieParser());
  app.enableCors({ origin: allowedOrigins, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  await app.listen(process.env.PORT ?? 3001);
}

bootstrap();
