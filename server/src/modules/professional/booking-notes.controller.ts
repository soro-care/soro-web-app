import { Body, Controller, Get, NotFoundException, Param, Put, UseGuards } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { EncryptionService } from '../../common/encryption.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser, Roles } from '../auth/decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
class NotesDto {
  @IsString() @MaxLength(10000) notes: string;
}
@Controller('professional/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
export class BookingNotesController {
  constructor(
    private readonly db: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}
  private async owned(userId: string, id: string) {
    if (
      !(await this.db.booking.findFirst({
        where: { id, professional: { id: userId } },
        select: { id: true },
      }))
    )
      throw new NotFoundException('Booking not found');
  }
  @Get(':id/notes') async get(@CurrentUser('id') userId: string, @Param('id') id: string) {
    await this.owned(userId, id);
    const record = await this.db.professionalBookingNote.findUnique({ where: { bookingId: id } });
    return { notes: record ? this.encryption.decrypt(record.encryptedContent) : '' };
  }
  @Put(':id/notes') async save(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: NotesDto,
  ) {
    await this.owned(userId, id);
    const encryptedContent = this.encryption.encrypt(dto.notes);
    await this.db.professionalBookingNote.upsert({
      where: { bookingId: id },
      create: { bookingId: id, encryptedContent },
      update: { encryptedContent },
    });
    return { message: 'Notes saved' };
  }
}
