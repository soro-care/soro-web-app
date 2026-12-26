import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { allowedOrigins } from '../config/environment';
import { PrismaExceptionFilter } from './prisma-exception.filter';
export function configureApp(app: INestApplication) {
  app.use(cookieParser());
  app.enableCors({
    origin: allowedOrigins(),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-anon-user-id'],
  });
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter(app.getHttpAdapter()));
  app.enableShutdownHooks();
}
