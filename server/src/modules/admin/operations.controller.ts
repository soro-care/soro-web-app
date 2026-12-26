import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { CurrentUser } from '../auth/decorators';
import { EmailService } from '../email/email.service';
import { PaginationDto } from '../../common/pagination.dto';
class EnrollmentDto {
  @IsBoolean() enabled: boolean;
}
@Controller('admin/operations')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class OperationsController {
  constructor(
    private readonly db: PrismaService,
    private readonly email: EmailService,
  ) {}
  @Get('applications') async applications(@Query() query: PaginationDto) {
    const [applications, total] = await Promise.all([
      this.db.pSNApplication.findMany({
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, email: true, isPeerCounselor: true } } },
      }),
      this.db.pSNApplication.count(),
    ]);
    return { applications, total };
  }
  @Post('applications/:id/enrollment') async enroll(
    @Param('id') id: string,
    @Body() dto: EnrollmentDto,
    @CurrentUser('id') actor: string,
  ) {
    const user = await this.db.$transaction(async (tx) => {
      const application = await tx.pSNApplication.findUnique({
        where: { id },
        include: { user: true },
      });
      if (!application) throw new NotFoundException('Application not found');
      if (application.status !== 'Accepted')
        throw new BadRequestException('Accept the application before enabling training access');
      await tx.pSNApplication.update({
        where: { id },
        data: { reviewedBy: actor, reviewedAt: new Date() },
      });
      return tx.user.update({
        where: { id: application.userId },
        data: {
          isPeerCounselor: dto.enabled,
          counselorId: application.user.counselorId || `PSN-${randomUUID()}`,
        },
      });
    });
    await this.email.sendEmail(
      user.email,
      'Soro peer training access updated',
      `<p>Your peer training access has been ${dto.enabled ? 'enabled' : 'disabled'}. Sign in to Soro to view your account.</p>`,
    );
    return { enabled: user.isPeerCounselor };
  }
  @Get('emails') async emails(@Query() query: PaginationDto) {
    const [emails, total] = await Promise.all([
      this.db.emailDelivery.findMany({
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          subject: true,
          status: true,
          failureReason: true,
          attempts: true,
          createdAt: true,
        },
      }),
      this.db.emailDelivery.count(),
    ]);
    return { emails, total };
  }
  @Post('emails/:id/refresh') refresh(@Param('id') id: string) {
    return this.email.refreshDelivery(id);
  }
  @Post('email/verify') verifyEmail() {
    return this.email.verifyTransport();
  }
  @Get('summary') async summary() {
    const [openTickets, drafts, pendingApplications, publishedPosts, bookingStatuses, roles] =
      await Promise.all([
        this.db.supportTicket.count({ where: { status: 'Open' } }),
        this.db.blogPost.count({ where: { published: false } }),
        this.db.pSNApplication.count({ where: { status: 'Pending' } }),
        this.db.blogPost.count({ where: { published: true } }),
        this.db.booking.groupBy({ by: ['status'], _count: true }),
        this.db.user.groupBy({ by: ['role'], _count: true }),
      ]);
    return {
      openTickets,
      drafts,
      pendingApplications,
      publishedPosts,
      bookingStatuses,
      roles,
      emailConfigured: this.email.configured,
      email: this.email.diagnostics(),
    };
  }
}
