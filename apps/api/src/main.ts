import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { loadConfig } from './infrastructure/config';

async function bootstrap() {
  const config = loadConfig();
  if (config.allowedEmails.length === 0) {
    console.warn('ALLOWED_EMAILS est vide : personne ne pourra se connecter.');
  }
  if (config.devLoginEmail) {
    console.warn(`Connexion de développement active pour ${config.devLoginEmail} (désactivée si NODE_ENV=production).`);
  }
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  await app.listen(config.port);
}
void bootstrap();
