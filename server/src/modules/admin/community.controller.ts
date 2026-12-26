import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  Equals,
  IsBoolean,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { SuperAdminGuard } from '../auth/guards/super-admin.guard';
import { CurrentUser } from '../auth/decorators';
import { EchoService } from '../echo/echo.service';
import { PaginationDto } from '../../common/pagination.dto';
import { EmailService } from '../email/email.service';
class CircleDto {
  @IsString() @MinLength(3) @MaxLength(80) title: string;
  @IsString() @MinLength(10) @MaxLength(400) description: string;
  @IsInt() @Min(2) @Max(20) capacity: number;
}
class ApprovalDto {
  @IsBoolean() approved: boolean;
}
class ReviewDto {
  @IsBoolean() @Equals(true) reviewed: boolean;
}
@Controller('admin/community')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class CommunityController {
  constructor(
    private readonly db: PrismaService,
    private readonly echo: EchoService,
    private readonly email: EmailService,
  ) {}
  @Get('circles') async circles(@Query() q: PaginationDto) {
    const [items, total] = await Promise.all([
      this.db.communityCircle.findMany({
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        include: { _count: { select: { members: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.communityCircle.count(),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }
  @Post('circles') async create(@CurrentUser('id') userId: string, @Body() dto: CircleDto) {
    const profile = await this.echo.identity(userId);
    const c = await this.db.communityCircle.create({
      data: {
        ...dto,
        approved: true,
        members: { create: { profileId: profile.id, role: 'moderator' } },
      },
    });
    await this.db.auditLog.create({
      data: { userId, action: 'circle.created', resourceType: 'Circle', resourceId: c.id },
    });
    return c;
  }
  @Patch('circles/:id') async approve(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ApprovalDto,
  ) {
    await this.db.auditLog.create({
      data: {
        userId,
        action: 'circle.availability.changed',
        resourceType: 'Circle',
        resourceId: id,
      },
    });
    return this.db.communityCircle.update({ where: { id }, data: dto });
  }
  @Get('comments') async comments(@CurrentUser('id') userId: string, @Query() q: PaginationDto) {
    await this.db.auditLog.create({
      data: { userId, action: 'echo.comments.review.read', resourceType: 'EchoComment' },
    });
    const where = { moderated: false };
    const [items, total] = await Promise.all([
      this.db.echoComment.findMany({
        where,
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, content: true, echoId: true, createdAt: true },
      }),
      this.db.echoComment.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }
  @Patch('comments/:id') async comment(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ApprovalDto,
  ) {
    await this.db.auditLog.create({
      data: { userId, action: 'echo.comment.review', resourceType: 'EchoComment', resourceId: id },
    });
    if (dto.approved)
      return this.db.echoComment.update({ where: { id }, data: { moderated: true } });
    await this.db.echoComment.delete({ where: { id } });
    return { removed: true };
  }
  @Post('certificates/:userId') async certificate(
    @CurrentUser('id') actor: string,
    @Param('userId') userId: string,
    @Body() _dto: ReviewDto,
  ) {
    const result = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`certificate:${userId}`}))`;
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new NotFoundException('User not found');
      const [total, completed, accepted] = await Promise.all([
        tx.pSNModule.count(),
        tx.pSNProgress.count({ where: { userId, completed: true } }),
        tx.pSNApplication.count({ where: { userId, status: 'Accepted' } }),
      ]);
      if (!total || completed < total || !accepted || !user.isPeerCounselor)
        throw new BadRequestException(
          'Accepted enrollment and all completed modules are required before review can issue a certificate',
        );
      const previous = await tx.pSNCertificate.findUnique({ where: { userId } });
      const c = await tx.pSNCertificate.upsert({
        where: { userId },
        create: { userId, reviewedBy: actor },
        update: {},
      });
      await tx.auditLog.create({
        data: {
          userId: actor,
          action: 'psn.certificate.reviewed',
          resourceType: 'PSNCertificate',
          resourceId: c.certificateId,
        },
      });
      return { certificate: c, newlyIssued: !previous, email: user.email, name: user.name };
    });
    if (result.newlyIssued) {
      // EmailService records delivery attempts and handles retryable failures.
      await this.email.sendPSNCertificate(result.email, result.name, {
        certificateId: result.certificate.certificateId,
        completionDate: result.certificate.issuedAt,
      });
    }
    return result.certificate;
  }
}
