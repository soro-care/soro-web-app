import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../../prisma/prisma.service';
import { EncryptionService } from '../../common/encryption.service';
import { PaginationDto } from '../../common/pagination.dto';
import { safetyResources } from '../../common/safety-policy';
import { JwtAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/decorators';
import { ACTIVITIES, QUESTIONS, SCENARIOS } from './catalog';
import { challengeForDate, DAILY_CHALLENGES, lagosDateKey } from './daily-challenges';
class PreferenceDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(40) cornerName?: string;
  @IsOptional() @IsIn(['sprout', 'cloud', 'sun', 'moon', 'wave', 'bloom']) avatarKey?: string;
  @IsOptional() @IsBoolean() quietAppearance?: boolean;
  @IsOptional() @IsBoolean() reducedMotion?: boolean;
  @IsOptional() @IsBoolean() memoryEnabled?: boolean;
}
class StartDto {
  @IsString() @MaxLength(80) activityKey: string;
  @IsOptional() @IsIn(['happy', 'neutral', 'sad', 'angry', 'disgusted']) moodBefore?: string;
}
class CompleteDto {
  @IsOptional() @IsIn(['happy', 'neutral', 'sad', 'angry', 'disgusted']) moodAfter?: string;
}
class FeedbackDto {
  @IsIn(['yes', 'partly', 'no', 'skip']) helpful: string;
}
class ContentDto {
  @IsString() @MinLength(1) @MaxLength(3000) content: string;
}
class DailyChallengeDto {
  @IsString() @MaxLength(40) questionId: string;
  @IsString() @MinLength(1) @MaxLength(2000) answer: string;
}
class JournalDto extends ContentDto {
  @IsIn(['gratitude', 'thoughts', 'feelings', 'next-step']) category: string;
}
const PAINT_COLORS = [
  '#0b5aa4',
  '#49a9d8',
  '#92bee0',
  '#6d61c9',
  '#e88fa0',
  '#f1c56d',
  '#4f9d83',
  '#1b2634',
];
class PaintingStrokeDto {
  @IsString()
  @MaxLength(5000)
  @Matches(/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/)
  path: string;

  @IsIn(PAINT_COLORS)
  color: string;

  @IsNumber()
  @Min(4)
  @Max(36)
  width: number;
}
class PaintingDto {
  @IsString() @MinLength(1) @MaxLength(60) title: string;
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => PaintingStrokeDto)
  strokes: PaintingStrokeDto[];
}
class AnswerDto {
  @IsString() @MaxLength(40) id: string;
  @IsString() @MaxLength(100) value: string;
}
class AssessmentDto {
  @IsIn(['onboarding', 'progressive', 'professional-intake']) kind: string;
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
  @IsBoolean() researchConsent: boolean;
}
@Controller('wellbeing')
@UseGuards(JwtAuthGuard)
export class WellbeingController {
  constructor(
    private readonly db: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}
  @Get('catalog') catalog() {
    return { activities: ACTIVITIES, scenarios: SCENARIOS, questions: QUESTIONS };
  }
  @Get('support') support() {
    return safetyResources();
  }
  @Get('daily-challenge') async dailyChallenge(@CurrentUser('id') userId: string) {
    const dateKey = lagosDateKey();
    const question = challengeForDate(dateKey);
    const [entry, recent] = await Promise.all([
      this.db.dailyReflection.findUnique({ where: { userId_dateKey: { userId, dateKey } } }),
      this.db.dailyReflection.findMany({
        where: { userId, dateKey: { lte: dateKey } },
        select: { dateKey: true },
        orderBy: { dateKey: 'desc' },
        take: 366,
      }),
    ]);
    const completed = new Set(recent.map(({ dateKey: key }) => key));
    let cursor = completed.has(dateKey) ? dateKey : addDays(dateKey, -1);
    let streak = 0;
    while (completed.has(cursor) && streak < 366) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return {
      ...question,
      dateKey,
      completed: !!entry,
      answer: entry ? this.encryption.decrypt(entry.encryptedAnswer) : null,
      completedAt: entry?.completedAt ?? null,
      participationStreak: streak,
      message: 'A reflection practice, not a score or assessment. You can skip any day.',
    };
  }
  @Post('daily-challenge') async saveDailyChallenge(
    @CurrentUser('id') userId: string,
    @Body() dto: DailyChallengeDto,
  ) {
    const dateKey = lagosDateKey();
    const question = challengeForDate(dateKey);
    const answer = dto.answer.trim();
    if (dto.questionId !== question.id || !answer)
      throw new BadRequestException(
        'This reflection prompt is no longer current. Refresh to continue.',
      );
    if (!DAILY_CHALLENGES[question.ordinal - 1])
      throw new BadRequestException('Reflection prompt is unavailable');
    const encryptedAnswer = this.encryption.encrypt(answer);
    await this.db.$transaction(async (tx) => {
      await tx.dailyReflection.upsert({
        where: { userId_dateKey: { userId, dateKey } },
        create: { userId, dateKey, questionId: question.id, encryptedAnswer },
        update: { questionId: question.id, encryptedAnswer, completedAt: new Date() },
      });
      await tx.gardenEvent.createMany({
        data: { userId, key: `daily-challenge:${dateKey}`, kind: 'daily-challenge' },
        skipDuplicates: true,
      });
    });
    return {
      saved: true,
      completed: true,
      questionId: question.id,
      answer,
      message: 'Today’s reflection is saved privately. Showing up is enough.',
    };
  }
  @Get('preferences') async preferences(@CurrentUser('id') userId: string) {
    await this.db.wellbeingPreference.createMany({ data: { userId }, skipDuplicates: true });
    return this.db.wellbeingPreference.findUniqueOrThrow({ where: { userId } });
  }
  @Patch('preferences') async updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: PreferenceDto,
  ) {
    if (dto.cornerName && !dto.cornerName.trim())
      throw new BadRequestException('Choose a name for your corner');
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      const prefs = await tx.wellbeingPreference.upsert({
        where: { userId },
        create: { userId, ...dto },
        update: dto,
      });
      if (dto.memoryEnabled === false) {
        await tx.aiMemory.deleteMany({ where: { userId } });
        await tx.consentRecord.updateMany({
          where: { userId, consentType: 'ai-memory', revokedAt: null },
          data: { revokedAt: new Date() },
        });
      } else if (dto.memoryEnabled === true) {
        await tx.consentRecord.create({
          data: { userId, consentType: 'ai-memory', version: '1', givenAt: new Date() },
        });
      }
      return prefs;
    });
  }
  @Get('training') async training(@CurrentUser('id') userId: string) {
    const [total, progress, certificate] = await Promise.all([
      this.db.pSNModule.count(),
      this.db.pSNProgress.findMany({
        where: { userId },
        select: { completed: true, videoWatched: true, preAssessment: true },
      }),
      this.db.pSNCertificate.findUnique({ where: { userId } }),
    ]);
    const completed = progress.filter((p) => p.completed).length;
    return {
      total,
      completed,
      points: progress.reduce(
        (sum, p) =>
          sum + (p.completed ? 10 : 0) + (p.videoWatched ? 2 : 0) + (p.preAssessment ? 1 : 0),
        0,
      ),
      stage:
        completed === 0
          ? 'Curious learner'
          : completed < total
            ? 'Growing listener'
            : 'Ready for review',
      certificate,
      reviewRequired: true,
      explanation:
        'Learning milestones celebrate participation. A Soro training certificate requires programme review; it is not a clinical licence or an accredited professional qualification.',
    };
  }
  @Get('garden') async garden(@CurrentUser('id') userId: string) {
    const [total, recent] = await Promise.all([
      this.db.gardenEvent.count({ where: { userId } }),
      this.db.gardenEvent.findMany({
        where: { userId },
        take: 20,
        orderBy: { createdAt: 'desc' },
        select: { kind: true, createdAt: true },
      }),
    ]);
    const prefs = await this.preferences(userId);
    return {
      total,
      availableWater: Math.max(0, total - prefs.gardenWateredTotal),
      stage: Math.min(6, Math.floor(prefs.gardenWateredTotal / 5)),
      nextGrowthIn: 5 - (prefs.gardenWateredTotal % 5),
      recent,
      explanation:
        'Your garden celebrates showing up. Every mood counts. No lost streaks, withering or mental-health scores.',
    };
  }
  @Post('garden/water') async water(@CurrentUser('id') userId: string) {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      const total = await tx.gardenEvent.count({ where: { userId } });
      return tx.wellbeingPreference.upsert({
        where: { userId },
        create: { userId, gardenWateredTotal: total },
        update: { gardenWateredTotal: total },
      });
    });
  }
  @Post('activities') async start(@CurrentUser('id') userId: string, @Body() dto: StartDto) {
    if (![...ACTIVITIES, ...SCENARIOS].some((a) => a.key === dto.activityKey))
      throw new BadRequestException('Unknown activity');
    return this.db.activitySession.create({ data: { userId, ...dto } });
  }
  @Post('activities/:id/complete') async complete(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CompleteDto,
  ) {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
      const session = await tx.activitySession.findFirst({ where: { id, userId } });
      if (!session) throw new NotFoundException('Activity not found');
      const minimum = ACTIVITIES.find((a) => a.key === session.activityKey)?.minSeconds ?? 5;
      if (!session.completedAt && Date.now() - session.startedAt.getTime() < minimum * 1000)
        throw new BadRequestException(
          'Take a little time with the activity before marking it complete',
        );
      const result = await tx.activitySession.update({
        where: { id },
        data: { ...dto, completedAt: session.completedAt || new Date() },
      });
      const kind = session.activityKey.startsWith('scenario-') ? 'story' : 'activity';
      const key = `${kind}:${new Date().toISOString().slice(0, 10)}`;
      await tx.gardenEvent.createMany({ data: { userId, key, kind }, skipDuplicates: true });
      return result;
    });
  }
  @Patch('activities/:id/feedback') async feedback(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: FeedbackDto,
  ) {
    if (
      !(
        await this.db.activitySession.updateMany({
          where: { id, userId, completedAt: { not: null } },
          data: dto,
        })
      ).count
    )
      throw new NotFoundException('Completed activity not found');
    return { saved: true };
  }
  @Get('activities') async activities(
    @CurrentUser('id') userId: string,
    @Query() q: PaginationDto,
  ) {
    const [entries, total] = await Promise.all([
      this.db.activitySession.findMany({
        where: { userId },
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { startedAt: 'desc' },
      }),
      this.db.activitySession.count({ where: { userId } }),
    ]);
    return { entries, pagination: { ...q, total } };
  }
  @Get('journals') async journals(@CurrentUser('id') userId: string, @Query() q: PaginationDto) {
    const [entries, total] = await Promise.all([
      this.db.journalEntry.findMany({
        where: { userId },
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.journalEntry.count({ where: { userId } }),
    ]);
    return {
      entries: entries.map(({ encryptedContent, ...e }) => ({
        ...e,
        content: this.encryption.decrypt(encryptedContent),
      })),
      pagination: { ...q, total },
    };
  }
  @Post('journals') async journal(@CurrentUser('id') userId: string, @Body() dto: JournalDto) {
    if (!dto.content.trim()) throw new BadRequestException('Write a reflection first');
    const entry = await this.db.$transaction(async (tx) => {
      const entry = await tx.journalEntry.create({
        data: {
          userId,
          category: dto.category,
          encryptedContent: this.encryption.encrypt(dto.content.trim()),
        },
      });
      const key = `journal:${new Date().toISOString().slice(0, 10)}`;
      await tx.gardenEvent.createMany({
        data: { userId, key, kind: 'journal' },
        skipDuplicates: true,
      });
      return entry;
    });
    return {
      id: entry.id,
      category: entry.category,
      content: dto.content.trim(),
      createdAt: entry.createdAt,
    };
  }
  @Patch('journals/:id') async editJournal(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: JournalDto,
  ) {
    if (!dto.content.trim()) throw new BadRequestException('Write a reflection first');
    if (
      !(
        await this.db.journalEntry.updateMany({
          where: { id, userId },
          data: {
            category: dto.category,
            encryptedContent: this.encryption.encrypt(dto.content.trim()),
          },
        })
      ).count
    )
      throw new NotFoundException('Journal not found');
    return { saved: true };
  }
  @Delete('journals/:id') async deleteJournal(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    if (!(await this.db.journalEntry.deleteMany({ where: { id, userId } })).count)
      throw new NotFoundException('Journal not found');
    return { deleted: true };
  }
  @Get('creative-works') async creativeWorks(
    @CurrentUser('id') userId: string,
    @Query() q: PaginationDto,
  ) {
    const [entries, total] = await Promise.all([
      this.db.creativeWork.findMany({
        where: { userId },
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.creativeWork.count({ where: { userId } }),
    ]);
    return {
      entries: entries.map(({ encryptedData, ...entry }) => ({
        ...entry,
        strokes: JSON.parse(this.encryption.decrypt(encryptedData)),
      })),
      pagination: { ...q, total },
    };
  }
  @Post('creative-works') async saveCreativeWork(
    @CurrentUser('id') userId: string,
    @Body() dto: PaintingDto,
  ) {
    if (!dto.strokes.length) throw new BadRequestException('Add a mark before saving');
    const payload = JSON.stringify(dto.strokes);
    if (payload.length > 100_000) throw new BadRequestException('This painting is too large');
    const entry = await this.db.$transaction(async (tx) => {
      const saved = await tx.creativeWork.create({
        data: {
          userId,
          title: dto.title.trim(),
          encryptedData: this.encryption.encrypt(payload),
        },
      });
      await tx.gardenEvent.createMany({
        data: { userId, key: `painting:${saved.id}`, kind: 'creative-practice' },
        skipDuplicates: true,
      });
      return saved;
    });
    return { id: entry.id, title: entry.title, createdAt: entry.createdAt, strokes: dto.strokes };
  }
  @Delete('creative-works/:id') async deleteCreativeWork(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    if (!(await this.db.creativeWork.deleteMany({ where: { id, userId } })).count)
      throw new NotFoundException('Painting not found');
    return { deleted: true };
  }
  @Get('memory') async memory(@CurrentUser('id') userId: string) {
    const entries = await this.db.aiMemory.findMany({
      where: { userId },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });
    return {
      entries: entries.map(({ encryptedContent, ...e }) => ({
        ...e,
        content: this.encryption.decrypt(encryptedContent),
      })),
    };
  }
  @Post('memory') async remember(@CurrentUser('id') userId: string, @Body() dto: ContentDto) {
    if (!dto.content.trim()) throw new BadRequestException('Write a memory first');
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      if (!(await tx.wellbeingPreference.findUnique({ where: { userId } }))?.memoryEnabled)
        throw new BadRequestException('Enable optional memory first');
      if ((await tx.aiMemory.count({ where: { userId } })) >= 20)
        throw new BadRequestException('Maximum 20 memories; edit or remove an existing one');
      const e = await tx.aiMemory.create({
        data: {
          userId,
          encryptedContent: this.encryption.encrypt(dto.content.trim().slice(0, 500)),
        },
      });
      return { id: e.id, content: dto.content.trim().slice(0, 500) };
    });
  }
  @Patch('memory/:id') async editMemory(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ContentDto,
  ) {
    if (!dto.content.trim()) throw new BadRequestException('Write a memory first');
    if (
      !(
        await this.db.aiMemory.updateMany({
          where: { id, userId },
          data: { encryptedContent: this.encryption.encrypt(dto.content.trim().slice(0, 500)) },
        })
      ).count
    )
      throw new NotFoundException('Memory not found');
    return { saved: true };
  }
  @Delete('memory/:id') async forget(@CurrentUser('id') userId: string, @Param('id') id: string) {
    if (!(await this.db.aiMemory.deleteMany({ where: { id, userId } })).count)
      throw new NotFoundException('Memory not found');
    return { deleted: true };
  }
  @Post('assessments') async assess(@CurrentUser('id') userId: string, @Body() dto: AssessmentDto) {
    if (!dto.answers.length || new Set(dto.answers.map((a) => a.id)).size !== dto.answers.length)
      throw new BadRequestException('Choose distinct questions');
    for (const answer of dto.answers) {
      const q = QUESTIONS.find((q) => q.id === answer.id);
      if (
        !q ||
        (dto.kind !== 'professional-intake' && q.stage !== dto.kind) ||
        !q.options.includes(answer.value)
      )
        throw new BadRequestException('Invalid answer or question stage');
    }
    return this.db.$transaction(async (tx) => {
      if (dto.researchConsent)
        await tx.consentRecord.create({
          data: { userId, consentType: 'research-readiness', version: '1', givenAt: new Date() },
        });
      const record = await tx.assessmentRecord.create({
        data: {
          userId,
          kind: dto.kind,
          researchConsent: dto.researchConsent,
          encryptedAnswers: this.encryption.encrypt(JSON.stringify(dto.answers)),
        },
      });
      return {
        id: record.id,
        createdAt: record.createdAt,
        message: 'Saved privately. These questions do not produce a clinical score.',
      };
    });
  }
  @Get('assessments') async assessments(
    @CurrentUser('id') userId: string,
    @Query() q: PaginationDto,
  ) {
    const [records, total] = await Promise.all([
      this.db.assessmentRecord.findMany({
        where: { userId },
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.assessmentRecord.count({ where: { userId } }),
    ]);
    return {
      entries: records.map(({ encryptedAnswers, ...r }) => ({
        ...r,
        answers: JSON.parse(this.encryption.decrypt(encryptedAnswers)) as unknown,
      })),
      pagination: { ...q, total },
    };
  }
  @Delete('research-consent') async withdraw(@CurrentUser('id') userId: string) {
    await this.db.$transaction([
      this.db.assessmentRecord.updateMany({ where: { userId }, data: { researchConsent: false } }),
      this.db.consentRecord.updateMany({
        where: { userId, consentType: 'research-readiness', revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { withdrawn: true };
  }
}

function addDays(dateKey: string, amount: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
