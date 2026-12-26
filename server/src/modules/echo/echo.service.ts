import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EchoRoom, Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { needsUrgentSupport, safetyResources } from '../../common/safety-policy';
import {
  AddEchoCommentDto,
  CircleInviteAnswerDto,
  CreateCircleDto,
  CreateEchoDto,
  GetEchoesQueryDto,
  GetRoomStatsQueryDto,
  LikeEchoDto,
  ModerateEchoDto,
  ReportEchoDto,
  ShareEchoDto,
} from './dto';
const ROOM_NAMES = [
  'pressure',
  'burnout',
  'not-enough',
  'silence',
  'rage',
  'exhaustion',
  'gratitude',
  'victory',
  'hope',
  'resilience',
];
const ROOM_GROUPS = {
  heavy: ['pressure', 'burnout', 'not-enough', 'silence', 'rage', 'exhaustion'],
  light: ['gratitude', 'victory', 'hope', 'resilience'],
} as const;
function roomValue(value: string): EchoRoom {
  if (!ROOM_NAMES.includes(value)) throw new BadRequestException('Invalid room');
  return value.replace('-', '_') as EchoRoom;
}
const include = {
  _count: { select: { reactions: true, relationalComments: { where: { moderated: true } } } },
} satisfies Prisma.EchoInclude;
type EchoRecord = Prisma.EchoGetPayload<{ include: typeof include }>;
function publicEcho(e: EchoRecord) {
  return {
    id: e.id,
    content: e.content,
    authorName: e.authorName,
    authorId: e.authorId,
    room: e.room.replace('_', '-'),
    circleId: e.circleId,
    sentiment: e.sentiment,
    wordCount: e.wordCount,
    moderated: e.moderated,
    crisisFlag: e.crisisFlag,
    isArchived: e.isArchived,
    reportCount: e.reportCount,
    emotionTags: e.emotionTags,
    shareCount: e.shareCount,
    likes: [],
    comments: [],
    shareLogs: [],
    likeCount: e._count.reactions,
    commentCount: e._count.relationalComments,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}
@Injectable()
export class EchoService {
  constructor(private readonly prisma: PrismaService) {}
  async identity(userId: string) {
    const existing = await this.prisma.communityProfile.findUnique({ where: { userId } });
    if (existing) return existing;
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { pseudonymousId: true },
    });
    const digest = createHash('sha256').update(user.pseudonymousId).digest();
    const alias = `${['Calm', 'Kind', 'Quiet', 'Bright', 'Gentle', 'Brave'][digest[0] % 6]} ${['Sprout', 'Cloud', 'Wave', 'Bloom', 'Moon', 'Sun'][digest[1] % 6]} ${digest.subarray(2, 4).toString('hex')}`;
    await this.prisma.communityProfile.createMany({
      data: { userId, alias },
      skipDuplicates: true,
    });
    return this.prisma.communityProfile.findUniqueOrThrow({ where: { userId } });
  }
  private async excluded(profileId: string) {
    const blocks = await this.prisma.communityBlock.findMany({
      where: { OR: [{ blockerId: profileId }, { blockedId: profileId }] },
      select: { blockerId: true, blockedId: true },
    });
    return blocks.map((b) => (b.blockerId === profileId ? b.blockedId : b.blockerId));
  }
  private async scope(userId: string, circleId?: string): Promise<Prisma.EchoWhereInput> {
    const profile = await this.identity(userId);
    if (
      circleId &&
      !(await this.prisma.communityCircle.findFirst({ where: { id: circleId, approved: true } }))
    )
      throw new NotFoundException('Circle not available');
    if (
      circleId &&
      !(await this.prisma.circleMember.findUnique({
        where: { circleId_profileId: { circleId, profileId: profile.id } },
      }))
    )
      throw new NotFoundException('Join this circle to read its posts');
    const excluded = await this.excluded(profile.id);
    return {
      isArchived: false,
      moderated: true,
      circleId: circleId || null,
      OR: [{ authorId: null }, { authorId: { notIn: excluded } }],
    };
  }
  async createEcho(dto: CreateEchoDto, userId: string, circleId?: string) {
    const profile = await this.identity(userId);
    if (circleId) await this.scope(userId, circleId);
    if (
      (await this.prisma.echo.count({
        where: { authorId: profile.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
      })) >= 10
    )
      throw new BadRequestException('You can share up to ten stories a day');
    const urgent = needsUrgentSupport(dto.content);
    const echo = await this.prisma.echo.create({
      data: {
        content: dto.content.trim(),
        authorId: profile.id,
        authorName: profile.alias,
        circleId,
        room: roomValue(dto.room),
        sentiment: 'neutral',
        wordCount: dto.content.trim().split(/\s+/).length,
        moderated: !urgent && !circleId,
        crisisFlag: urgent,
        emotionTags: [],
      },
      include,
    });
    return {
      message: echo.moderated
        ? 'Your story is shared.'
        : 'Received for review. It is not publicly visible yet.',
      echo: publicEcho(echo),
      crisisDetected: urgent,
      resources: safetyResources(),
    };
  }
  async list(query: GetEchoesQueryDto, userId: string, room?: string, circleId?: string) {
    const page = query.page || 1,
      limit = query.limit || 20;
    const where = await this.scope(userId, circleId);
    if (room || query.room) where.room = roomValue(room || query.room!);
    else if (query.roomGroup)
      where.room = { in: ROOM_GROUPS[query.roomGroup].map((roomName) => roomValue(roomName)) };
    if (query.search) where.content = { contains: query.search, mode: 'insensitive' };
    const [echoes, total] = await Promise.all([
      this.prisma.echo.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: query.sortOrder || 'desc' },
        include,
      }),
      this.prisma.echo.count({ where }),
    ]);
    return {
      echoes: echoes.map(publicEcho),
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }
  getEchoesByRoom(room: string, q: GetEchoesQueryDto, userId: string) {
    return this.list(q, userId, room);
  }
  searchEchoes(q: GetEchoesQueryDto, userId: string) {
    return this.list(q, userId);
  }
  private async visible(id: string, userId: string) {
    const e = await this.prisma.echo.findUnique({ where: { id }, include });
    if (!e || e.isArchived || !e.moderated) throw new NotFoundException('Story not available');
    const where = await this.scope(userId, e.circleId || undefined);
    if (!(await this.prisma.echo.findFirst({ where: { ...where, id } })))
      throw new NotFoundException('Story not available');
    return e;
  }
  async getEchoById(id: string, userId: string) {
    return publicEcho(await this.visible(id, userId));
  }
  async getRelatedStories(room: string, userId: string, limit = 5) {
    return {
      stories: (await this.list({ limit: Math.max(1, Math.min(limit, 20)) }, userId, room)).echoes,
    };
  }
  async likeEcho(dto: LikeEchoDto, userId: string) {
    await this.visible(dto.storyId, userId);
    const profile = await this.identity(userId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${dto.storyId}))`;
      const where = { echoId_authorId: { echoId: dto.storyId, authorId: profile.id } };
      const existing = await tx.echoReaction.findUnique({ where });
      if (existing) await tx.echoReaction.delete({ where });
      else await tx.echoReaction.create({ data: { echoId: dto.storyId, authorId: profile.id } });
      return {
        liked: !existing,
        likeCount: await tx.echoReaction.count({ where: { echoId: dto.storyId } }),
      };
    });
  }
  async addComment(dto: AddEchoCommentDto, userId: string) {
    await this.visible(dto.storyId, userId);
    const profile = await this.identity(userId);
    if (
      (await this.prisma.echoComment.count({
        where: { authorId: profile.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
      })) >= 30
    )
      throw new BadRequestException('You can add up to thirty comments a day');
    const c = await this.prisma.echoComment.create({
      data: {
        echoId: dto.storyId,
        authorId: profile.id,
        content: dto.content.trim(),
        moderated: !needsUrgentSupport(dto.content),
      },
    });
    return {
      message: c.moderated ? 'Comment added' : 'Comment received for review',
      comment: {
        id: c.id,
        content: c.content,
        username: profile.alias,
        authorId: profile.id,
        createdAt: c.createdAt,
        moderated: c.moderated,
      },
    };
  }
  async getComments(id: string, userId: string, q = { page: 1, limit: 20 }) {
    await this.visible(id, userId);
    const profile = await this.identity(userId),
      excluded = await this.excluded(profile.id);
    const where: Prisma.EchoCommentWhereInput = {
      echoId: id,
      moderated: true,
      OR: [{ authorId: null }, { authorId: { notIn: excluded } }],
    };
    const [entries, total] = await Promise.all([
      this.prisma.echoComment.findMany({
        where,
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { alias: true } } },
      }),
      this.prisma.echoComment.count({ where }),
    ]);
    return {
      comments: entries.map((c) => ({
        id: c.id,
        content: c.content,
        username: c.author?.alias || c.legacyAlias || 'Community member',
        authorId: c.authorId,
        createdAt: c.createdAt,
      })),
      total,
    };
  }
  async trackShare(dto: ShareEchoDto, userId: string) {
    const e = await this.visible(dto.storyId, userId);
    if (e.circleId)
      throw new BadRequestException('Circle posts are private to members and cannot be shared');
    // No IP addresses or recipient identities are recorded.
    const updated = await this.prisma.echo.update({
      where: { id: e.id },
      data: { shareCount: { increment: 1 } },
    });
    return { shareCount: updated.shareCount };
  }
  async reportEcho(dto: ReportEchoDto, userId: string) {
    await this.visible(dto.storyId, userId);
    const profile = await this.identity(userId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${profile.id}))`;
      const existing = await tx.echoReport.findUnique({
        where: { echoId_authorId: { echoId: dto.storyId, authorId: profile.id } },
      });
      if (existing) return { message: 'Your report is already recorded' };
      if (
        (await tx.echoReport.count({
          where: { authorId: profile.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
        })) >= 5
      )
        throw new BadRequestException(
          'Daily report limit reached. You can still block an author and access support.',
        );
      await tx.echoReport.create({
        data: { echoId: dto.storyId, authorId: profile.id, reason: dto.reason },
      });
      await tx.echo.update({ where: { id: dto.storyId }, data: { reportCount: { increment: 1 } } });
      // Report volume never automatically hides a story. Staff review decides the outcome.
      return { message: 'Report recorded for staff review. Use block to hide this author now.' };
    });
  }
  async moderateEcho(adminId: string, id: string, dto: ModerateEchoDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const e = await tx.echo.update({
        where: { id },
        data: { moderated: dto.moderated, isArchived: dto.isArchived },
        include,
      });
      await tx.echoReport.updateMany({ where: { echoId: id }, data: { status: 'Reviewed' } });
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'echo.moderate',
          resourceType: 'Echo',
          resourceId: id,
          metadata: { moderated: dto.moderated, isArchived: dto.isArchived || false },
        },
      });
      return e;
    });
    return { echo: publicEcho(result) };
  }
  async getFlaggedStories(q = { page: 1, limit: 20 }, actor?: string) {
    if (actor)
      await this.prisma.auditLog.create({
        data: { userId: actor, action: 'echo.review.read', resourceType: 'Echo' },
      });
    const where: Prisma.EchoWhereInput = {
      isArchived: false,
      OR: [{ moderated: false }, { reports: { some: { status: 'Pending' } } }],
    };
    const [echoes, total] = await Promise.all([
      this.prisma.echo.findMany({
        where,
        take: q.limit,
        skip: (q.page - 1) * q.limit,
        orderBy: { createdAt: 'desc' },
        include,
      }),
      this.prisma.echo.count({ where }),
    ]);
    return { echoes: echoes.map(publicEcho), total };
  }
  async getRoomsStats(_q?: GetRoomStatsQueryDto) {
    const rows = await this.prisma.echo.groupBy({
      by: ['room'],
      where: { moderated: true, isArchived: false, circleId: null },
      _count: true,
    });
    return {
      rooms: ROOM_NAMES.map((room) => ({
        room,
        storyCount: rows.find((r) => r.room === room.replace('-', '_'))?._count || 0,
      })),
      totalStories: rows.reduce((n, r) => n + r._count, 0),
    };
  }
  async block(userId: string, targetId: string) {
    const profile = await this.identity(userId);
    if (targetId === profile.id) throw new BadRequestException('Cannot block yourself');
    if (!(await this.prisma.communityProfile.findUnique({ where: { id: targetId } })))
      throw new NotFoundException('Author not found');
    await this.prisma.communityBlock.createMany({
      data: { blockerId: profile.id, blockedId: targetId },
      skipDuplicates: true,
    });
    return { blocked: true };
  }
  async blocks(userId: string) {
    const p = await this.identity(userId);
    return this.prisma.communityBlock.findMany({
      where: { blockerId: p.id },
      select: { blocked: { select: { id: true, alias: true } } },
      take: 100,
    });
  }
  async unblock(userId: string, targetId: string) {
    const p = await this.identity(userId);
    await this.prisma.communityBlock.deleteMany({
      where: { blockerId: p.id, blockedId: targetId },
    });
    return { unblocked: true };
  }
  async circles(userId: string) {
    const p = await this.identity(userId);
    const circles = await this.prisma.communityCircle.findMany({
      where: {
        approved: true,
        OR: [{ private: false }, { members: { some: { profileId: p.id } } }],
      },
      take: 30,
      include: {
        _count: { select: { members: true } },
        members: { where: { profileId: p.id }, select: { role: true } },
      },
    });
    return {
      circles: circles.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        capacity: c.capacity,
        memberCount: c._count.members,
        joined: !!c.members.length,
        private: c.private,
        owner: c.ownerProfileId === p.id,
        canManage: ['owner', 'moderator'].includes(c.members[0]?.role || ''),
        monitoring: 'Stories are reviewed before sharing. No direct messages.',
      })),
    };
  }
  async createCircle(userId: string, dto: CreateCircleDto) {
    const p = await this.identity(userId);
    if ((await this.prisma.communityCircle.count({ where: { ownerProfileId: p.id } })) >= 3)
      throw new BadRequestException('You can create up to three circles');
    const circle = await this.prisma.communityCircle.create({
      data: {
        title: dto.title.trim(),
        description: dto.description.trim(),
        capacity: dto.capacity,
        approved: true,
        private: true,
        ownerProfileId: p.id,
        members: { create: { profileId: p.id, role: 'owner' } },
      },
    });
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'echo.circle.created',
        resourceType: 'Circle',
        resourceId: circle.id,
      },
    });
    return { circle: { id: circle.id, title: circle.title } };
  }
  async inviteCircleMember(userId: string, circleId: string, targetId: string) {
    const p = await this.identity(userId);
    const excluded = await this.excluded(p.id);
    if (targetId === p.id || excluded.includes(targetId))
      throw new BadRequestException('This invitation is not available');
    const circle = await this.prisma.communityCircle.findFirst({
      where: { id: circleId, approved: true, private: true },
      include: { members: { where: { profileId: p.id }, select: { role: true } } },
    });
    if (!circle || !['owner', 'moderator'].includes(circle.members[0]?.role || ''))
      throw new NotFoundException('Circle not available');
    const pairKey = [p.id, targetId].sort().join(':');
    const buddy = await this.prisma.communityBuddy.findUnique({ where: { pairKey } });
    if (!buddy || buddy.status !== 'Accepted')
      throw new BadRequestException('You can invite an accepted buddy only');
    if (
      await this.prisma.circleMember.findUnique({
        where: { circleId_profileId: { circleId, profileId: targetId } },
      })
    )
      throw new BadRequestException('This person is already in the circle');
    if (
      (await this.prisma.circleInvite.count({
        where: { inviterProfileId: p.id, createdAt: { gte: new Date(Date.now() - 86400000) } },
      })) >= 10
    )
      throw new BadRequestException('You can send up to ten circle invites a day');
    const existing = await this.prisma.circleInvite.findUnique({
      where: { circleId_profileId: { circleId, profileId: targetId } },
    });
    const invite = existing
      ? await this.prisma.circleInvite.update({
          where: { id: existing.id },
          data: {
            status: 'Pending',
            inviterProfileId: p.id,
            createdAt: new Date(),
            respondedAt: null,
          },
        })
      : await this.prisma.circleInvite.create({
          data: { circleId, profileId: targetId, inviterProfileId: p.id },
        });
    return { invited: true, id: invite.id };
  }
  async circleInvites(userId: string) {
    const p = await this.identity(userId);
    const invites = await this.prisma.circleInvite.findMany({
      where: { profileId: p.id, status: 'Pending', circle: { approved: true, private: true } },
      take: 20,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        inviter: { select: { alias: true } },
        circle: { select: { id: true, title: true, description: true, capacity: true } },
      },
    });
    return { invites };
  }
  async answerCircleInvite(userId: string, id: string, dto: CircleInviteAnswerDto) {
    const p = await this.identity(userId);
    return this.prisma.$transaction(async (tx) => {
      const invite = await tx.circleInvite.findFirst({
        where: { id, profileId: p.id, status: 'Pending', circle: { approved: true } },
        include: { circle: true },
      });
      if (!invite) throw new NotFoundException('Invitation not available');
      if (dto.accepted) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${invite.circleId}))`;
        if (
          (await tx.circleMember.count({ where: { circleId: invite.circleId } })) >=
          invite.circle.capacity
        )
          throw new BadRequestException('This circle is full');
        await tx.circleMember.createMany({
          data: { circleId: invite.circleId, profileId: p.id },
          skipDuplicates: true,
        });
      }
      await tx.circleInvite.update({
        where: { id },
        data: { status: dto.accepted ? 'Accepted' : 'Declined', respondedAt: new Date() },
      });
      return { accepted: dto.accepted, circleId: invite.circleId };
    });
  }
  async join(userId: string, circleId: string) {
    const p = await this.identity(userId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${circleId}))`;
      const c = await tx.communityCircle.findFirst({
        where: { id: circleId, approved: true, private: false },
      });
      if (!c) throw new NotFoundException('Circle not available');
      const where = { circleId_profileId: { circleId, profileId: p.id } };
      if (await tx.circleMember.findUnique({ where })) return { joined: true };
      if ((await tx.circleMember.count({ where: { circleId } })) >= c.capacity)
        throw new BadRequestException('This small circle is full');
      await tx.circleMember.create({ data: { circleId, profileId: p.id } });
      return { joined: true };
    });
  }
  async leave(userId: string, circleId: string) {
    const p = await this.identity(userId);
    await this.prisma.circleMember.deleteMany({
      where: { circleId, profileId: p.id, role: 'member' },
    });
    return { left: true };
  }

  async members(userId: string, circleId: string) {
    await this.scope(userId, circleId);
    const p = await this.identity(userId),
      blocked = await this.excluded(p.id);
    const rows = await this.prisma.circleMember.findMany({
      where: { circleId, profileId: { notIn: [p.id, ...blocked] } },
      take: 20,
      select: { role: true, profile: { select: { id: true, alias: true } } },
    });
    return { members: rows };
  }
  async buddies(userId: string) {
    const p = await this.identity(userId),
      excluded = await this.excluded(p.id);
    const rows = await this.prisma.communityBuddy.findMany({
      where: {
        OR: [{ requesterId: p.id }, { recipientId: p.id }],
        requesterId: { notIn: excluded },
        recipientId: { notIn: excluded },
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        requester: { select: { id: true, alias: true } },
        recipient: { select: { id: true, alias: true } },
      },
    });
    return {
      buddies: rows.map((r) => ({
        id: r.id,
        status: r.status,
        incoming: r.recipientId === p.id,
        peer: r.requesterId === p.id ? r.recipient : r.requester,
      })),
    };
  }
  async invite(userId: string, targetId: string) {
    const p = await this.identity(userId),
      excluded = await this.excluded(p.id);
    if (targetId === p.id || excluded.includes(targetId))
      throw new BadRequestException('Buddy request not available');
    const mine = await this.prisma.circleMember.findMany({
      where: { profileId: p.id, circle: { approved: true } },
      select: { circleId: true },
    });
    if (
      !(await this.prisma.circleMember.findFirst({
        where: { profileId: targetId, circleId: { in: mine.map((c) => c.circleId) } },
      }))
    )
      throw new BadRequestException(
        'Buddy requests are limited to members of a shared approved circle',
      );
    const pairKey = [p.id, targetId].sort().join(':');
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('soro-buddy-invites'))`;
      const existing = await tx.communityBuddy.findUnique({ where: { pairKey } });
      if (existing) return existing;
      if ((await tx.communityBuddy.count({ where: { requesterId: p.id, status: 'Pending' } })) >= 5)
        throw new BadRequestException('Up to five pending buddy requests');
      for (const profileId of [p.id, targetId]) {
        if (
          (await tx.communityBuddy.count({
            where: { OR: [{ requesterId: profileId }, { recipientId: profileId }] },
          })) >= 50
        )
          throw new BadRequestException(
            'Buddy capacity reached. Remove an old request before adding another.',
          );
      }
      return tx.communityBuddy.create({
        data: { pairKey, requesterId: p.id, recipientId: targetId },
      });
    });
  }

  async answerInvite(userId: string, id: string, accepted: boolean) {
    const p = await this.identity(userId),
      excluded = await this.excluded(p.id);
    const invite = await this.prisma.communityBuddy.findFirst({
      where: { id, recipientId: p.id, status: 'Pending', requesterId: { notIn: excluded } },
    });
    if (!invite) throw new NotFoundException('Request not available');
    return this.prisma.communityBuddy.update({
      where: { id },
      data: { status: accepted ? 'Accepted' : 'Declined' },
    });
  }
  async removeBuddy(userId: string, id: string) {
    const p = await this.identity(userId);
    await this.prisma.communityBuddy.deleteMany({
      where: { id, OR: [{ requesterId: p.id }, { recipientId: p.id }] },
    });
    return { removed: true };
  }
}
