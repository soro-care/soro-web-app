import { safetyResources, needsUrgentSupport } from '../../common/safety-policy';
import { WellbeingAiService } from './wellbeing-ai.service';
import { ConflictException } from '@nestjs/common';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  Equals,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { EncryptionService } from '../../common/encryption.service';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../auth/decorators';
import { JwtAuthGuard } from '../auth/guards';
class SessionDto {
  @IsOptional() @IsIn(['listen', 'reflect', 'practise', 'next']) mode?: string;
}
class MessageDto {
  @IsString() @MinLength(1) @MaxLength(10000) content: string;
}
class ReplyDto {
  @IsBoolean() @Equals(true) consent: boolean;
  @IsString() @MinLength(1) @MaxLength(100) messageId: string;
}
@Controller('safespace')
@UseGuards(JwtAuthGuard)
export class SafeSpaceController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
    private readonly ai: WellbeingAiService,
  ) {}
  private async owner(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { pseudonymousId: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user.pseudonymousId;
  }
  private async session(userId: string, id: string) {
    const session = await this.prisma.chatSession.findFirst({
      where: { id, patientPseudonymousId: await this.owner(userId), sessionType: 'safespace' },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }
  @Get('capabilities') capabilities() {
    return this.ai.capabilities();
  }
  @Get('crisis-resources') resources() {
    return safetyResources();
  }
  @Post('sessions') async create(@CurrentUser('id') userId: string, @Body() dto: SessionDto) {
    // Fail before creating an unusable session when no encryption key is configured.
    this.encryption.encrypt('');
    const session = await this.prisma.chatSession.create({
      data: {
        patientPseudonymousId: await this.owner(userId),
        counselorPseudonymousId: 'safespace-journal',
        sessionType: 'safespace',
        buddyMode: dto.mode || 'listen',
        encryptionKeyId: 'v1',
      },
    });
    return {
      ...session,
      title: 'My reflection',
      messages: [],
      aiEnabled: this.ai.capabilities().aiEnabled,
    };
  }
  @Patch('sessions/:id') async mode(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: SessionDto,
  ) {
    await this.session(userId, id);
    return this.prisma.chatSession.update({ where: { id }, data: { buddyMode: dto.mode } });
  }
  @Get('sessions') async list(@CurrentUser('id') userId: string, @Query() query: PaginationDto) {
    const where = { patientPseudonymousId: await this.owner(userId), sessionType: 'safespace' };
    const [sessions, total] = await Promise.all([
      this.prisma.chatSession.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        select: { id: true, createdAt: true, updatedAt: true, crisisDetected: true },
      }),
      this.prisma.chatSession.count({ where }),
    ]);
    return {
      sessions: sessions.map((session) => ({ ...session, title: 'My reflection' })),
      pagination: { ...query, total },
      aiEnabled: this.ai.capabilities().aiEnabled,
    };
  }
  @Get('sessions/:id') async get(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Query() query: PaginationDto,
  ) {
    const session = await this.session(userId, id);
    const where = { sessionId: id, senderType: { not: 'assistant_pending' } };
    const [records, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
      }),
      this.prisma.chatMessage.count({ where }),
    ]);
    return {
      id,
      title: 'My reflection',
      buddyMode: session.buddyMode,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      crisisDetected: session.crisisDetected,
      messages: records.reverse().map((message) => ({
        id: message.id,
        role: message.senderType === 'assistant' ? 'assistant' : 'user',
        content: this.encryption.decrypt(message.encryptedContent),
        timestamp: message.createdAt,
      })),
      pagination: { ...query, total },
      aiEnabled: this.ai.capabilities().aiEnabled,
    };
  }
  @Post('sessions/:id/messages') async send(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: MessageDto,
  ) {
    if (!dto.content.trim()) throw new BadRequestException('Write a message first');
    const session = await this.session(userId, id);
    const message = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          sessionId: id,
          senderType: 'user',
          senderPseudonymousId: session.patientPseudonymousId,
          encryptedContent: this.encryption.encrypt(dto.content.trim()),
          encryptionKeyId: 'v1',
          flaggedKeywords: [],
        },
      });
      await tx.chatSession.update({
        where: { id },
        data: {
          updatedAt: new Date(),
          crisisDetected: session.crisisDetected || needsUrgentSupport(dto.content),
        },
      });
      return message;
    });
    return {
      message: {
        id: message.id,
        role: message.senderType === 'assistant' ? 'assistant' : 'user',
        content: dto.content.trim(),
        timestamp: message.createdAt,
      },
      aiEnabled: this.ai.capabilities().aiEnabled,
    };
  }
  @Post('sessions/:id/reply') async reply(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ReplyDto,
  ) {
    const session = await this.session(userId, id);
    const target = await this.prisma.chatMessage.findFirst({
      where: { id: dto.messageId, sessionId: id, senderType: 'user' },
    });
    if (!target) throw new NotFoundException('Reflection not found');
    const existing = await this.prisma.chatMessage.findUnique({
      where: { responseToId: target.id },
    });
    if (existing?.senderType === 'assistant')
      return {
        message: {
          id: existing.id,
          role: 'assistant',
          content: this.encryption.decrypt(existing.encryptedContent),
          timestamp: existing.createdAt,
        },
      };
    if (existing) {
      if (Date.now() - existing.createdAt.getTime() < 90000)
        throw new ConflictException('A reply is already being prepared');
      await this.prisma.chatMessage.deleteMany({
        where: {
          id: existing.id,
          senderType: 'assistant_pending',
          createdAt: { lt: new Date(Date.now() - 90000) },
        },
      });
    }
    // A unique message reference reserves this reply across server instances.
    const claim = await this.prisma.chatMessage.create({
      data: {
        sessionId: id,
        responseToId: target.id,
        senderType: 'assistant_pending',
        senderPseudonymousId: 'soro-ai',
        encryptedContent: this.encryption.encrypt(''),
        encryptionKeyId: 'v1',
        flaggedKeywords: [],
      },
    });
    try {
      const history = await this.prisma.chatMessage.findMany({
        where: {
          sessionId: id,
          senderType: { in: ['user', 'assistant'] },
          createdAt: { lte: target.createdAt },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      });
      const prefs = await this.prisma.wellbeingPreference.findUnique({ where: { userId } });
      const memories = prefs?.memoryEnabled
        ? await this.prisma.aiMemory.findMany({ where: { userId }, take: 20 })
        : [];
      const response = await this.ai.respond(
        userId,
        history.reverse().map((message) => ({
          role: message.senderType === 'assistant' ? 'assistant' : 'user',
          content: this.encryption.decrypt(message.encryptedContent),
        })),
        session.buddyMode,
        memories.map((m) => this.encryption.decrypt(m.encryptedContent)),
      );
      const message = await this.prisma.chatMessage.update({
        where: { id: claim.id },
        data: {
          senderType: 'assistant',
          encryptedContent: this.encryption.encrypt(response.content),
        },
      });
      const key = `reflection:${new Date().toISOString().slice(0, 10)}`;
      await this.prisma.gardenEvent.createMany({
        data: { userId, key, kind: 'reflection' },
        skipDuplicates: true,
      });
      return {
        message: {
          id: message.id,
          role: 'assistant',
          content: response.content,
          timestamp: message.createdAt,
        },
        source: response.source,
      };
    } catch (error) {
      await this.prisma.chatMessage.deleteMany({
        where: { id: claim.id, senderType: 'assistant_pending' },
      });
      throw error;
    }
  }
  @Delete('sessions/:id') async remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    await this.session(userId, id);
    await this.prisma.chatSession.delete({ where: { id } });
    return { message: 'Session deleted' };
  }
}
