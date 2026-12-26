// src/modules/bookings/bookings.module.ts

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { EmailModule } from '../email/email.module';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { MeetingGeneratorService } from './utils/meeting-generator.service';

@Module({
  imports: [PrismaModule, EmailModule, AuthModule],
  controllers: [BookingsController],
  providers: [BookingsService, MeetingGeneratorService],
  exports: [BookingsService, MeetingGeneratorService],
})
export class BookingsModule {}
