import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsIn } from 'class-validator';
import { EncryptionService } from '../../common/encryption.service';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard, AdminGuard } from '../auth/guards';
class TicketStatusDto {
  @IsIn(['Open', 'Resolved']) status: string;
}
@Controller('admin/support')
@UseGuards(JwtAuthGuard, AdminGuard)
export class SupportController {
  constructor(
    private readonly db: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}
  @Get() async list(@Query() query: PaginationDto) {
    const [tickets, total] = await Promise.all([
      this.db.supportTicket.findMany({
        orderBy: { createdAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        select: {
          id: true,
          name: true,
          email: true,
          purpose: true,
          organization: true,
          status: true,
          createdAt: true,
        },
      }),
      this.db.supportTicket.count(),
    ]);
    return { tickets, pagination: { ...query, total } };
  }
  @Get(':id') async get(@Param('id') id: string) {
    const ticket = await this.db.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    const { encryptedMessage, ...data } = ticket;
    return { ...data, message: this.encryption.decrypt(encryptedMessage) };
  }
  @Put(':id') async update(@Param('id') id: string, @Body() dto: TicketStatusDto) {
    await this.db.supportTicket.update({ where: { id }, data: dto });
    return { message: 'Ticket updated' };
  }
}
