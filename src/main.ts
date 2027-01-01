import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap() {
  // Dia, semana, mês e ano são calculados no fuso do processo. Sem isto, um
  // servidor em UTC joga registros feitos à noite para o dia seguinte.
  process.env.TZ = process.env.APP_TIMEZONE ?? 'America/Sao_Paulo';

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);

  await app.listen(process.env.PORT ?? 3001);
}

void bootstrap();
