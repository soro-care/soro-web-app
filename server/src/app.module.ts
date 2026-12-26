import { WellbeingController } from './modules/wellbeing/wellbeing.controller';
import { WellbeingAiService } from './modules/safespace/wellbeing-ai.service';
import { BookingNotesController } from './modules/professional/booking-notes.controller';
import { CommonModule } from './common/common.module';
import { MoodController } from './modules/mood/mood.controller';
import { ProfessionalController } from './modules/professional/professional.controller';
import { ProfileController } from './modules/profile/profile.controller';
import { SafeSpaceController } from './modules/safespace/safespace.controller';
// src/app.module.ts

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnvironment } from './config/environment';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { AvailabilityModule } from './modules/availability/availability.module';
import { BlogModule } from './modules/blog/blog.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { EchoModule } from './modules/echo/echo.module';
import { EmailModule } from './modules/email/email.module';
import { HealthController } from './modules/health/health.controller';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PSNModule } from './modules/psn/psn.module';
import { SurveyModule } from './modules/survey/survey.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  controllers: [
    WellbeingController,
    HealthController,
    ProfileController,
    MoodController,
    SafeSpaceController,
    ProfessionalController,
    BookingNotesController,
  ],
  providers: [WellbeingAiService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnvironment,
    }),

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),

    CommonModule,
    // Global Modules
    PrismaModule,
    EmailModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    BookingsModule,
    AvailabilityModule,
    NotificationsModule,
    PSNModule,
    BlogModule,
    EchoModule,
    SurveyModule,
    AdminModule,
  ],
})
export class AppModule {}
