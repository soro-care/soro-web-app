import { WellbeingAiService } from '../safespace/wellbeing-ai.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ArrayMaxSize,
  Equals,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { EncryptionService } from '../../common/encryption.service';
import { PaginationDto } from '../../common/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../auth/decorators';
import { JwtAuthGuard } from '../auth/guards';
class CreateMoodDto {
  @IsIn(['happy', 'neutral', 'sad', 'angry', 'disgusted']) mood: string;
  @IsOptional() @IsNumber() @Min(0) @Max(24) sleepHours?: number;
  @IsOptional() @IsInt() @Min(1) @Max(5) energy?: number;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsIn(['work', 'study', 'relationships', 'money', 'health', 'rest', 'movement', 'connection'], {
    each: true,
  })
  context?: string[];
  @IsIn(['Low', 'Medium', 'High']) intensity: string;
  @IsOptional() @IsString() @MaxLength(5001) note?: string;
}
class MoodReportDto {
  @IsBoolean() @Equals(true) consent: boolean;
  @IsBoolean() includeNotes: boolean;
}
function reportStart() {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - 29);
  return date;
}
@Controller('moods')
@UseGuards(JwtAuthGuard)
export class MoodController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
    private readonly ai: WellbeingAiService,
  ) {}
  @Post() async create(@CurrentUser('id') userId: string, @Body() dto: CreateMoodDto) {
    const entry = await this.prisma.$transaction(async (tx) => {
      const entry = await tx.moodEntry.create({
        data: {
          userId,
          sleepHours: dto.sleepHours,
          energy: dto.energy,
          context: dto.context || [],
          mood: dto.mood,
          intensity: dto.intensity,
          encryptedNote: dto.note ? this.encryption.encrypt(dto.note) : null,
        },
      });
      const key = `check-in:${new Date().toISOString().slice(0, 10)}`;
      await tx.gardenEvent.createMany({
        data: { userId, key, kind: 'check-in' },
        skipDuplicates: true,
      });
      return entry;
    });
    return {
      sleepHours: entry.sleepHours,
      energy: entry.energy,
      context: entry.context,
      id: entry.id,
      mood: entry.mood,
      intensity: entry.intensity,
      note: dto.note || '',
      createdAt: entry.createdAt,
    };
  }
  @Get() async list(@CurrentUser('id') userId: string, @Query() query: PaginationDto) {
    const [entries, total] = await Promise.all([
      this.prisma.moodEntry.findMany({
        where: { userId },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.moodEntry.count({ where: { userId } }),
    ]);
    return {
      entries: entries.map(({ encryptedNote, ...entry }) => ({
        ...entry,
        note: encryptedNote ? this.encryption.decrypt(encryptedNote) : '',
      })),
      pagination: { ...query, total },
    };
  }
  @Get('report') async report(@CurrentUser('id') userId: string) {
    const since = reportStart();
    const where = { userId, createdAt: { gte: since } };
    const [distribution, total, recent] = await Promise.all([
      this.prisma.moodEntry.groupBy({ by: ['mood'], where, _count: true }),
      this.prisma.moodEntry.count({ where }),
      this.prisma.moodEntry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: {
          id: true,
          mood: true,
          intensity: true,
          sleepHours: true,
          energy: true,
          context: true,
          createdAt: true,
        },
      }),
    ]);
    const [dates, activityFeedback, contexts] = await Promise.all([
      this.prisma.$queryRaw<
        { count: number }[]
      >`SELECT COUNT(DISTINCT to_char("createdAt", 'YYYY-MM-DD'))::int AS count FROM "mood_entries" WHERE "userId" = ${userId} AND "createdAt" >= ${since}`,
      this.prisma.activitySession.groupBy({
        by: ['activityKey', 'helpful'],
        where: { userId, completedAt: { gte: since } },
        _count: true,
      }),
      this.prisma.moodEntry.aggregate({ where, _count: { sleepHours: true, energy: true } }),
    ]);
    const recordedDays = dates[0]?.count || 0;
    return {
      recordedDays,
      missingDays: 30 - recordedDays,
      sleepEntries: contexts._count.sleepHours,
      energyEntries: contexts._count.energy,
      activityFeedback: activityFeedback.map((e) => ({
        activityKey: e.activityKey,
        helpful: e.helpful,
        count: e._count,
      })),
      interpretation:
        'Self-reported observations only. Entries are not days; associations do not show causation or predict clinical outcomes.',
      days: 30,
      dateBasis: 'UTC calendar days, including today',
      total,
      distribution: distribution.map((d) => ({ mood: d.mood, count: d._count })),
      recent,
      ai: this.ai.capabilities(),
    };
  }
  @Post('report/reflection') async reflect(
    @CurrentUser('id') userId: string,
    @Body() dto: MoodReportDto,
  ) {
    const report = await this.report(userId);
    if (!report.total) throw new NotFoundException('Log a mood before requesting a reflection');
    const entries = await this.prisma.moodEntry.findMany({
      where: { userId, createdAt: { gte: reportStart() } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const observations = entries.map((entry) => ({
      mood: entry.mood,
      intensity: entry.intensity,
      date: entry.createdAt.toISOString().slice(0, 10),
      ...(dto.includeNotes && entry.encryptedNote
        ? { note: this.encryption.decrypt(entry.encryptedNote).slice(0, 180) }
        : {}),
    }));
    const response = await this.ai.respond(userId, [
      {
        role: 'user',
        content: `Reflect on my self-reported mood entries, without diagnosis. Last 30 days: ${report.total} entries. Distribution: ${JSON.stringify(report.distribution)}. Most recent observations (sample, not every day): ${JSON.stringify(observations)}`,
      },
    ]);
    return { ...response, generatedAt: new Date(), includedNotes: dto.includeNotes };
  }
  @Delete(':id') async remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    if (!(await this.prisma.moodEntry.deleteMany({ where: { id, userId } })).count)
      throw new NotFoundException('Entry not found');
    return { message: 'Entry deleted' };
  }
}
