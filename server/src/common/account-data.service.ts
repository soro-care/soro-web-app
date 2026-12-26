import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { compare } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { EncryptionService } from './encryption.service';
import { PaginationDto } from './pagination.dto';
export const EXPORT_SECTIONS = [
  'profile',
  'moods',
  'preferences',
  'activities',
  'garden',
  'journals',
  'paintings',
  'memory',
  'assessments',
  'survey',
  'consents',
  'emergencyContacts',
  'bookings',
  'notes',
  'chatSessions',
  'chatMessages',
  'community',
  'stories',
  'comments',
  'reactions',
  'reports',
  'blocks',
  'circles',
  'circleInvites',
  'psnApplications',
  'psnProgress',
  'certificate',
  'buddies',
  'blogPosts',
  'blogComments',
  'notifications',
  'availability',
  'support',
  'audit',
] as const;
@Injectable()
export class AccountDataService {
  constructor(
    private readonly db: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}
  async export(userId: string, section: string, q: PaginationDto) {
    const u = await this.db.user.findUniqueOrThrow({ where: { id: userId } }),
      pseudo = u.pseudonymousId;
    const profile = await this.db.communityProfile.findUnique({ where: { userId } });
    const options = {
      take: q.limit + 1,
      skip: (q.page - 1) * q.limit,
      orderBy: { id: 'asc' as const },
    };
    const chats = { OR: [{ patientPseudonymousId: pseudo }, { counselorPseudonymousId: pseudo }] };
    const decrypt = (rows: Record<string, unknown>[], field: string, target: string) =>
      rows.map((row) => {
        const out = { ...row };
        if (typeof out[field] === 'string') out[target] = this.encryption.decrypt(out[field]);
        delete out[field];
        return out;
      });
    let data: unknown[];
    switch (section) {
      case 'profile': {
        const { password, refreshToken, forgotPasswordOtp, forgotPasswordExpiry, ...safe } = u;
        void password;
        void refreshToken;
        void forgotPasswordOtp;
        void forgotPasswordExpiry;
        data = q.page === 1 ? [safe] : [];
        break;
      }
      case 'preferences':
        data =
          q.page === 1 ? await this.db.wellbeingPreference.findMany({ where: { userId } }) : [];
        break;
      case 'moods':
        data = decrypt(
          await this.db.moodEntry.findMany({ where: { userId }, ...options }),
          'encryptedNote',
          'note',
        );
        break;
      case 'activities':
        data = await this.db.activitySession.findMany({ where: { userId }, ...options });
        break;
      case 'garden':
        data = await this.db.gardenEvent.findMany({ where: { userId }, ...options });
        break;
      case 'journals':
        data = decrypt(
          await this.db.journalEntry.findMany({ where: { userId }, ...options }),
          'encryptedContent',
          'content',
        );
        break;
      case 'paintings':
        data = decrypt(
          await this.db.creativeWork.findMany({ where: { userId }, ...options }),
          'encryptedData',
          'strokes',
        ).map((painting) => ({
          ...painting,
          strokes: JSON.parse(painting.strokes as string),
        }));
        break;
      case 'memory':
        data = decrypt(
          await this.db.aiMemory.findMany({ where: { userId }, ...options }),
          'encryptedContent',
          'content',
        );
        break;
      case 'assessments':
        data = decrypt(
          await this.db.assessmentRecord.findMany({ where: { userId }, ...options }),
          'encryptedAnswers',
          'answers',
        );
        break;
      case 'survey':
        data = decrypt(
          await this.db.survey.findMany({ where: { user: userId }, ...options }),
          'encryptedAnswers',
          'answers',
        );
        break;
      case 'consents':
        data = await this.db.consentRecord.findMany({ where: { userId }, ...options });
        break;
      case 'emergencyContacts':
        data = await this.db.emergencyContact.findMany({ where: { userId }, ...options });
        break;
      case 'bookings':
        data = await this.db.booking.findMany({
          where: { OR: [{ userPseudonymousId: pseudo }, { counselorPseudonymousId: pseudo }] },
          ...options,
        });
        break;
      case 'notes': {
        // A professional's notes are only exported to their author; patient clinical access needs its own reviewed process.
        const rows = await this.db.professionalBookingNote.findMany({
          where: { booking: { counselorPseudonymousId: pseudo } },
          take: q.limit + 1,
          skip: (q.page - 1) * q.limit,
          orderBy: { bookingId: 'asc' },
        });
        data = decrypt(rows, 'encryptedContent', 'content');
        break;
      }
      case 'chatSessions':
        data = await this.db.chatSession.findMany({ where: chats, ...options });
        break;
      case 'chatMessages':
        data = decrypt(
          await this.db.chatMessage.findMany({
            where: { OR: [{ senderPseudonymousId: pseudo }, { session: chats }] },
            ...options,
          }),
          'encryptedContent',
          'content',
        );
        break;
      case 'community':
        data = q.page === 1 && profile ? [{ id: profile.id, alias: profile.alias }] : [];
        break;
      case 'stories':
        data = profile
          ? await this.db.echo.findMany({ where: { authorId: profile.id }, ...options })
          : [];
        break;
      case 'comments':
        data = profile
          ? await this.db.echoComment.findMany({ where: { authorId: profile.id }, ...options })
          : [];
        break;
      case 'reactions':
        data = profile
          ? await this.db.echoReaction.findMany({ where: { authorId: profile.id }, ...options })
          : [];
        break;
      case 'reports':
        data = profile
          ? await this.db.echoReport.findMany({ where: { authorId: profile.id }, ...options })
          : [];
        break;
      case 'blocks':
        data = profile
          ? await this.db.communityBlock.findMany({
              where: { blockerId: profile.id },
              take: q.limit + 1,
              skip: (q.page - 1) * q.limit,
              orderBy: { blockedId: 'asc' },
            })
          : [];
        break;
      case 'circles':
        data = profile
          ? await this.db.circleMember.findMany({
              where: { profileId: profile.id },
              take: q.limit + 1,
              skip: (q.page - 1) * q.limit,
              orderBy: { circleId: 'asc' },
            })
          : [];
        break;
      case 'circleInvites':
        data = profile
          ? await this.db.circleInvite.findMany({
              where: { OR: [{ profileId: profile.id }, { inviterProfileId: profile.id }] },
              take: q.limit + 1,
              skip: (q.page - 1) * q.limit,
              orderBy: { createdAt: 'asc' },
            })
          : [];
        break;
      case 'psnApplications':
        data = await this.db.pSNApplication.findMany({ where: { userId }, ...options });
        break;
      case 'psnProgress':
        data = await this.db.pSNProgress.findMany({ where: { userId }, ...options });
        break;
      case 'certificate':
        data = q.page === 1 ? await this.db.pSNCertificate.findMany({ where: { userId } }) : [];
        break;
      case 'buddies':
        data = profile
          ? await this.db.communityBuddy.findMany({
              where: { OR: [{ requesterId: profile.id }, { recipientId: profile.id }] },
              ...options,
            })
          : [];
        break;
      case 'blogPosts':
        data = await this.db.blogPost.findMany({ where: { author: userId }, ...options });
        break;
      case 'blogComments':
        data = await this.db.blogComment.findMany({ where: { author: userId }, ...options });
        break;
      case 'notifications':
        data = await this.db.notification.findMany({ where: { recipient: userId }, ...options });
        break;
      case 'availability':
        data = await this.db.availability.findMany({ where: { professional: userId }, ...options });
        break;
      case 'support':
        data = decrypt(
          await this.db.supportTicket.findMany({
            where: { OR: [{ userId }, { email: u.email }] },
            ...options,
          }),
          'encryptedMessage',
          'message',
        );
        break;
      case 'audit':
        data = await this.db.auditLog.findMany({
          where: { userId, action: { not: 'account.export' } },
          ...options,
        });
        break;
      default:
        throw new BadRequestException('Unknown export section');
    }
    if (q.page === 1)
      await this.db.auditLog.create({
        data: { userId, action: 'account.export', resourceType: section },
      });
    return { section, data: data.slice(0, q.limit), hasMore: data.length > q.limit, page: q.page };
  }
  async verifyPassword(userId: string, password: string) {
    const u = await this.db.user.findUnique({ where: { id: userId } });
    if (!u || !(await compare(password, u.password)))
      throw new BadRequestException('Current password is incorrect');
  }
  async remove(userId: string, actor?: string) {
    await this.db.$transaction(
      async (tx) => {
        // Serialize deletion with AI usage reservation so no account-linked usage can be recreated afterward.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('soro-ai-budget'))`;
        const u = await tx.user.findUnique({ where: { id: userId } });
        if (!u) throw new NotFoundException('User not found');
        // Pseudonymous records do not have user FKs. Remove both participants' sessions and orphan sender records explicitly.
        await tx.chatSession.deleteMany({
          where: {
            OR: [
              { patientPseudonymousId: u.pseudonymousId },
              { counselorPseudonymousId: u.pseudonymousId },
            ],
          },
        });
        await tx.chatMessage.deleteMany({ where: { senderPseudonymousId: u.pseudonymousId } });
        await tx.supportTicket.deleteMany({ where: { OR: [{ userId }, { email: u.email }] } });
        await tx.oTP.deleteMany({ where: { email: u.email } });
        await tx.preAuthorization.deleteMany({ where: { email: u.email } });
        await tx.aiUsage.deleteMany({ where: { scope: `user:${userId}` } });
        // Legacy queued messages contain encrypted recipient details and no user FK.
        let cursor: string | undefined;
        for (;;) {
          const rows = await tx.emailDelivery.findMany({
            where: { encryptedPayload: { not: null }, ...(cursor ? { id: { gt: cursor } } : {}) },
            take: 100,
            orderBy: { id: 'asc' },
          });
          if (!rows.length) break;
          for (const row of rows) {
            const payload = JSON.parse(this.encryption.decrypt(row.encryptedPayload!)) as {
              to?: string;
            };
            if (payload.to?.toLowerCase() === u.email.toLowerCase())
              await tx.emailDelivery.delete({ where: { id: row.id } });
          }
          cursor = rows[rows.length - 1].id;
        }
        await tx.auditLog.deleteMany({ where: { OR: [{ userId }, { resourceId: userId }] } });
        await tx.pSNApplication.updateMany({
          where: { reviewedBy: userId },
          data: { reviewedBy: null },
        });
        await tx.pSNCertificate.updateMany({
          where: { reviewedBy: userId },
          data: { reviewedBy: 'removed-reviewer' },
        });
        await tx.user.delete({ where: { id: userId } });
        await tx.auditLog.create({
          data: {
            userId: actor === userId ? null : actor,
            action: 'account.deleted',
            resourceType: 'User',
            metadata: { personalRecordsRemoved: true },
          },
        });
      },
      { timeout: 30000 },
    );
    return {
      deleted: true,
      message:
        'Account and associated live database records removed. Backup retention and external media are described in the privacy policy.',
    };
  }
}
