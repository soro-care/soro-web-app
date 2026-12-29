import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './common/configure-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  configureApp(app);

  // -------------------
  // Swagger API Documentation
  // -------------------
  const swaggerBuilder = new DocumentBuilder()
    .setTitle('SORO Mental Health Platform API')
    .setDescription(
      'Complete API documentation for SORO - mental health support platform with booking, PSN training, anonymous stories, and more.',
    )
    .setVersion('1.0')
    .setContact(
      'SORO Support',
      process.env.FRONTEND_URL || 'https://sorocare.com',
      'support@sorocare.com',
    )
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'JWT-auth',
    )
    .addTag('Authentication', 'User registration, login, password reset')
    .addTag('Users', 'User profile management and operations')
    .addTag('Bookings', 'Counseling session booking management')
    .addTag('Availability', 'Professional availability scheduling')
    .addTag('Notifications', 'Real-time and push notifications')
    .addTag('Blog', 'Blog posts, categories, and comments')
    .addTag('Echo', 'Anonymous story sharing with crisis detection')
    .addTag('Survey', 'Mental health assessment surveys')
    .addTag('PSN', 'Peer Support Network training portal')
    .addTag('Admin', 'Administrative operations and analytics');

  // Environment-specific Swagger servers
  if (process.env.NODE_ENV === 'production') {
    swaggerBuilder.addServer('https://soro-care.fly.dev', 'Production');
  } else if (process.env.NODE_ENV === 'staging') {
    swaggerBuilder.addServer('https://soro-care-staging.fly.dev', 'Staging');
  } else {
    swaggerBuilder.addServer('http://localhost:5001', 'Local Development');
  }

  const swaggerConfig = swaggerBuilder.build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'SORO API Documentation',
    customfavIcon: `${(process.env.FRONTEND_URL || 'https://sorocare.com').replace(/\/$/, '')}/favicon.ico`,
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
  });

  // -------------------
  // Start server
  // -------------------
  const port = process.env.PORT || 5001;
  try {
    await app.listen(port, '0.0.0.0');
  } catch (error) {
    // Release database connections and sockets when startup fails.
    await app.close();
    throw error;
  }

  console.log(`
  ✅ SORO Backend is running!
  🚀 Server: http://localhost:${port}/api
  📚 API Docs: http://localhost:${port}/api/docs
  🏥 Health: http://localhost:${port}/api/health
  🌍 Environment: ${process.env.NODE_ENV || 'development'}
  `);
}

void bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') {
    logger.error(
      `Port ${process.env.PORT || 5001} is already in use. Stop the existing server before running npm run start:prod again.`,
    );
  } else {
    logger.error('Server startup failed. Check the preceding error and configuration.');
  }
  process.exitCode = 1;
});
