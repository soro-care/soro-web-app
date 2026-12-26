import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { EncryptionService } from '../src/common/encryption.service';
import { EXPORT_SECTIONS } from '../src/common/account-data.service';

describe('Personal experience privacy and community contracts', () => {
  let app: INestApplication, db: PrismaService, encryption: EncryptionService;
  let users: Array<{ id: string; email: string; pseudonymousId: string }>;
  const tokens: string[] = [],
    tag = randomUUID(),
    password = 'ExperiencePassword123!';
  let circleId: string, storyId: string, profileIds: string[], moduleId: string;
  const req = (
    verb: 'get' | 'post' | 'patch' | 'put' | 'delete',
    path: string,
    who = 0,
    body?: object,
  ) => {
    const r = request(app.getHttpServer())
      [verb](`/api${path}`)
      .auth(tokens[who], { type: 'bearer' });
    return body ? r.send(body) : r;
  };
  beforeAll(async () => {
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    db = app.get(PrismaService);
    encryption = app.get(EncryptionService);
    users = await Promise.all(
      ['USER', 'USER', 'SUPERADMIN', 'ADMIN'].map(async (role, i) =>
        db.user.create({
          data: {
            name: `Experience ${i}`,
            username: `experience-${i}-${tag}`,
            email: `experience-${i}-${tag}@example.com`,
            password: await hash(password, 4),
            role: role as 'USER' | 'SUPERADMIN' | 'ADMIN',
            verifyEmail: true,
            consentGivenAt: new Date(),
          },
        }),
      ),
    );
    for (const u of users) {
      const r = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: u.email, password })
        .expect(200);
      tokens.push(r.body.data.accessToken);
    }
    profileIds = await Promise.all(
      users.map(async (_, i) => (await req('get', '/echo/identity', i).expect(200)).body.id),
    );
  }, 60000);
  afterAll(async () => {
    if (db && users) {
      await db.chatSession.deleteMany({
        where: {
          OR: [
            { patientPseudonymousId: { in: users.map((u) => u.pseudonymousId) } },
            { counselorPseudonymousId: { in: users.map((u) => u.pseudonymousId) } },
          ],
        },
      });
      await db.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
      if (circleId) await db.communityCircle.deleteMany({ where: { id: circleId } });
      if (moduleId) await db.pSNModule.deleteMany({ where: { id: moduleId } });
    }
    await app?.close();
  });
  it('keeps help public, source dated and honest about monitoring', async () => {
    const r = await request(app.getHttpServer()).get('/api/health/support').expect(200);
    expect(r.body.monitoring).toBe('Not continuously monitored');
    expect(r.body.resources[0].phone).toBe('08008002000');
    expect(
      r.body.resources.every(
        (v: { verifiedAt: string; professionalReview: string }) =>
          v.verifiedAt && v.professionalReview === 'Pending',
      ),
    ).toBe(true);
    await request(app.getHttpServer()).get('/api/wellbeing/preferences').expect(401);
  });
  it('initializes identities and preferences safely under concurrent first requests', async () => {
    await db.communityProfile.deleteMany({ where: { userId: users[3].id } });
    const identities = await Promise.all(
      Array.from({ length: 8 }, () => req('get', '/echo/identity', 3).expect(200)),
    );
    expect(new Set(identities.map((r) => r.body.id)).size).toBe(1);
    const prefs = await Promise.all(
      Array.from({ length: 8 }, () => req('get', '/wellbeing/preferences', 3).expect(200)),
    );
    expect(prefs.every((r) => r.body.cornerName === 'My corner')).toBe(true);
    expect(await db.wellbeingPreference.count({ where: { userId: users[3].id } })).toBe(1);
  });
  it('stores contextual moods and rewards participation once a day, independently of feeling', async () => {
    await Promise.all(
      ['happy', 'sad'].map((mood) =>
        req('post', '/moods', 0, {
          mood,
          intensity: 'Medium',
          sleepHours: 6.5,
          energy: 2,
          context: ['study'],
          note: 'Sensitive experience note',
        }).expect(201),
      ),
    );
    expect(await db.gardenEvent.count({ where: { userId: users[0].id, kind: 'check-in' } })).toBe(
      1,
    );
    const r = await req('get', '/moods/report').expect(200);
    expect(r.body.total).toBe(2);
    expect(r.body.recordedDays).toBe(1);
    expect(r.body.missingDays).toBe(29);
    expect(r.body.sleepEntries).toBe(2);
    expect((await req('get', '/moods/report', 1)).body.total).toBe(0);
    await req('post', '/moods', 0, { mood: 'happy', intensity: 'Low', sleepHours: 25 }).expect(400);
    const stored = await db.moodEntry.findFirstOrThrow({ where: { userId: users[0].id } });
    expect(stored.encryptedNote).not.toContain('Sensitive');
  });
  it('checks ownership, meaningful activity duration, completion idempotence and feedback', async () => {
    const start = await req('post', '/wellbeing/activities', 0, {
        activityKey: 'breathing',
        moodBefore: 'sad',
      }).expect(201),
      id = start.body.id;
    await req('post', `/wellbeing/activities/${id}/complete`, 1, {}).expect(404);
    await req('post', `/wellbeing/activities/${id}/complete`, 0, {}).expect(400);
    await db.activitySession.update({
      where: { id },
      data: { startedAt: new Date(Date.now() - 31000) },
    });
    await Promise.all([
      req('post', `/wellbeing/activities/${id}/complete`, 0, { moodAfter: 'neutral' }).expect(201),
      req('post', `/wellbeing/activities/${id}/complete`, 0, { moodAfter: 'neutral' }).expect(201),
    ]);
    expect(await db.gardenEvent.count({ where: { userId: users[0].id, kind: 'activity' } })).toBe(
      1,
    );
    await req('patch', `/wellbeing/activities/${id}/feedback`, 1, { helpful: 'yes' }).expect(404);
    await req('patch', `/wellbeing/activities/${id}/feedback`, 0, { helpful: 'partly' }).expect(
      200,
    );
    await req('post', '/wellbeing/garden/water', 0, {}).expect(201);
    expect((await req('get', '/wellbeing/garden')).body.availableWater).toBe(0);
  });
  it('requires programme review and complete enrollment before issuing a stable certificate', async () => {
    const endpoint = `/admin/community/certificates/${users[1].id}`;
    await req('post', endpoint, 3, { reviewed: true }).expect(403);
    await req('post', endpoint, 2, { reviewed: false }).expect(400);
    await req('post', endpoint, 2, { reviewed: true }).expect(400);
    const module = await db.pSNModule.create({
      data: {
        title: 'Review test module',
        content: 'Safeguarding material',
        order: 999,
        weekNumber: 999,
        unlockDate: new Date(),
      },
    });
    moduleId = module.id;
    await db.user.update({ where: { id: users[1].id }, data: { isPeerCounselor: true } });
    await db.pSNApplication.create({
      data: {
        userId: users[1].id,
        motivation: 'Test',
        availability: 'Test',
        experience: 'Test',
        status: 'Accepted',
      },
    });
    await req('post', endpoint, 2, { reviewed: true }).expect(400);
    for (const m of await db.pSNModule.findMany())
      await db.pSNProgress.create({
        data: {
          userId: users[1].id,
          moduleId: m.id,
          completed: true,
          videoWatched: true,
          completedAt: new Date(),
        },
      });
    const first = await req('post', endpoint, 2, { reviewed: true }).expect(201);
    const again = await req('post', endpoint, 2, { reviewed: true }).expect(201);
    expect(again.body.certificateId).toBe(first.body.certificateId);
    expect(await db.pSNCertificate.count({ where: { userId: users[1].id } })).toBe(1);
    expect((await req('get', '/wellbeing/training', 1)).body.certificate.certificateId).toBe(
      first.body.certificateId,
    );
  });
  it('encrypts editable journals and makes memory revocation race safe', async () => {
    const j = await req('post', '/wellbeing/journals', 0, {
      category: 'gratitude',
      content: 'Private gratitude entry',
    }).expect(201);
    expect(
      (await db.journalEntry.findUniqueOrThrow({ where: { id: j.body.id } })).encryptedContent,
    ).not.toContain('Private');
    await req('patch', `/wellbeing/journals/${j.body.id}`, 1, {
      category: 'thoughts',
      content: 'Not mine',
    }).expect(404);
    await req('patch', `/wellbeing/journals/${j.body.id}`, 0, {
      category: 'thoughts',
      content: 'Edited private entry',
    }).expect(200);
    await req('post', '/wellbeing/memory', 0, { content: 'I enjoy calm walks' }).expect(400);
    await req('patch', '/wellbeing/preferences', 0, {
      memoryEnabled: true,
      cornerName: 'A’s corner',
      avatarKey: 'cloud',
    }).expect(200);
    await req('post', '/wellbeing/memory', 0, { content: 'I enjoy calm walks' }).expect(201);
    await Promise.all([
      req('post', '/wellbeing/memory', 0, { content: 'Potential concurrent memory' }),
      req('patch', '/wellbeing/preferences', 0, { memoryEnabled: false }).expect(200),
    ]);
    expect(await db.aiMemory.count({ where: { userId: users[0].id } })).toBe(0);
    expect(
      await db.consentRecord.count({
        where: { userId: users[0].id, consentType: 'ai-memory', revokedAt: null },
      }),
    ).toBe(0);
    await req('post', '/wellbeing/memory', 0, { content: 'No longer consented' }).expect(400);
  });
  it('separates assessment stages, validates answers and allows research withdrawal', async () => {
    const catalog = (await req('get', '/wellbeing/catalog')).body;
    const onboarding = catalog.questions.filter((q: { stage: string }) => q.stage === 'onboarding');
    expect(onboarding).toHaveLength(5);
    const answer = { id: onboarding[0].id, value: onboarding[0].options[0] };
    await req('post', '/wellbeing/assessments', 0, {
      kind: 'progressive',
      answers: [answer],
      researchConsent: false,
    }).expect(400);
    await req('post', '/wellbeing/assessments', 0, {
      kind: 'onboarding',
      answers: [answer],
      researchConsent: true,
    }).expect(201);
    await req('post', '/wellbeing/assessments', 0, {
      kind: 'professional-intake',
      answers: [answer],
      researchConsent: false,
    }).expect(201);
    expect((await req('get', '/wellbeing/assessments', 1)).body.entries).toHaveLength(0);
    await req('delete', '/wellbeing/research-consent').expect(200);
    expect(
      await db.assessmentRecord.count({ where: { userId: users[0].id, researchConsent: true } }),
    ).toBe(0);
    await req('get', '/survey/all', 3).expect(403);
  });
  it('assigns stable aliases, deduplicates reports and resists automatic report brigading', async () => {
    const story = await req('post', '/echo/share', 0, {
      authorName: 'Impersonated Person',
      room: 'hope',
      content: 'We can take one small step toward connection today.',
    }).expect(201);
    storyId = story.body.echo.id;
    expect(story.body.echo.authorName).not.toBe('Impersonated Person');
    expect(story.body.echo.authorId).toBe(profileIds[0]);
    expect(story.body.echo.authorId).not.toBe(users[0].id);
    await Promise.all([
      req('post', '/echo/report', 1, { storyId, reason: 'Needs review' }).expect(201),
      req('post', '/echo/report', 1, { storyId, reason: 'Needs review' }).expect(201),
    ]);
    expect(await db.echoReport.count({ where: { echoId: storyId } })).toBe(1);
    expect((await req('get', `/echo/story/${storyId}`, 1)).body.moderated).toBe(true);
    await req('post', '/echo/comment', 1, {
      storyId,
      username: 'Impersonation',
      content: 'Thank you for sharing this moment.',
    }).expect(201);
    expect(
      (await req('get', `/echo/story/${storyId}/comments`)).body.comments[0].username,
    ).not.toBe('Impersonation');
    await req('post', `/echo/blocks/${profileIds[0]}`, 1, {}).expect(201);
    await req('get', `/echo/story/${storyId}`, 1).expect(404);
    await req('post', '/echo/like', 1, { storyId }).expect(404);
    await req('delete', `/echo/blocks/${profileIds[0]}`, 1).expect(200);
    await req('put', `/echo/moderation/${storyId}`, 3, { moderated: true }).expect(403);
    await req('put', `/echo/moderation/${storyId}`, 2, { moderated: true }).expect(200);
    expect(await db.echoReport.count({ where: { echoId: storyId, status: 'Pending' } })).toBe(0);
    expect(
      (await req('get', '/admin/moderation/queue?limit=1', 2)).body.flaggedEchoes.items.some(
        (v: { id: string }) => v.id === storyId,
      ),
    ).toBe(false);
    const held = await req('post', '/echo/share', 0, {
      authorName: 'Ignored',
      room: 'pressure',
      content: 'I want to kill myself and need help right now.',
    }).expect(201);
    expect(held.body.message).toContain('not publicly visible');
    await req('get', `/echo/story/${held.body.echo.id}`).expect(404);
    expect(JSON.stringify(held.body)).not.toContain('confidence');
  });
  it('limits circles and requires membership, moderation and mutual buddy approval', async () => {
    await req('post', '/admin/community/circles', 3, {
      title: 'Test circle',
      description: 'A small supervised community for this test.',
      capacity: 3,
    }).expect(403);
    const c = await req('post', '/admin/community/circles', 2, {
      title: `Circle ${tag}`,
      description: 'A small supervised community for this test.',
      capacity: 3,
    }).expect(201);
    circleId = c.body.id;
    await req('get', `/echo/circles/${circleId}/stories`, 0).expect(404);
    await req('post', `/echo/circles/${circleId}/join`, 0, {}).expect(201);
    await req('post', `/echo/circles/${circleId}/join`, 1, {}).expect(201);
    await req('post', `/echo/circles/${circleId}/join`, 3, {}).expect(400);
    const s = await req('post', `/echo/circles/${circleId}/stories`, 0, {
      room: 'hope',
      authorName: 'Ignored',
      content: 'A circle-only conversation for supported members.',
    }).expect(201);
    await req('put', `/echo/moderation/${s.body.echo.id}`, 2, { moderated: true }).expect(200);
    await req('get', `/echo/story/${s.body.echo.id}`, 3).expect(404);
    await req('get', `/echo/story/${s.body.echo.id}`, 1).expect(200);
    await req('post', '/echo/track-share', 1, { storyId: s.body.echo.id, platform: 'copy' }).expect(
      400,
    );
    const invite = await req('post', `/echo/buddies/${profileIds[1]}`, 0, {}).expect(201);
    await req('put', `/echo/buddies/${invite.body.id}`, 0, { accepted: true }).expect(404);
    await req('put', `/echo/buddies/${invite.body.id}`, 1, { accepted: true }).expect(200);
    expect((await req('get', '/echo/buddies', 0)).body.buddies[0].status).toBe('Accepted');
    await req('post', '/echo/buddies/' + profileIds[3], 0, {}).expect(400);
  });
  it('exports every section with bounded ownership and deletes pseudonymous records too', async () => {
    const session = await req('post', '/safespace/sessions', 0, { mode: 'practise' }).expect(201);
    await req('post', `/safespace/sessions/${session.body.id}/messages`, 0, {
      content: 'Private exported reflection',
    }).expect(201);
    const orphan = await db.chatSession.create({
      data: {
        patientPseudonymousId: 'legacy-other',
        counselorPseudonymousId: users[0].pseudonymousId,
        encryptionKeyId: 'v1',
      },
    });
    await db.chatMessage.create({
      data: {
        sessionId: orphan.id,
        senderType: 'user',
        senderPseudonymousId: users[0].pseudonymousId,
        encryptedContent: encryption.encrypt('Old pseudonymous chat'),
        encryptionKeyId: 'v1',
        flaggedKeywords: [],
      },
    });
    for (const section of EXPORT_SECTIONS) {
      const r = await req('get', `/profile/export/${section}?limit=1`).expect(200);
      expect(r.body.data.length).toBeLessThanOrEqual(1);
      expect(r.body.section).toBe(section);
    }
    const moods = await req('get', '/profile/export/moods?limit=1&page=1').expect(200);
    expect(moods.body.hasMore).toBe(true);
    expect(moods.body.data[0].note).toBe('Sensitive experience note');
    expect((await req('get', '/profile/export/moods?limit=1&page=2')).body.data[0].id).not.toBe(
      moods.body.data[0].id,
    );
    const profile = await req('get', '/profile/export/profile').expect(200);
    expect(profile.body.data[0].password).toBeUndefined();
    expect((await req('get', '/profile/export/chatMessages', 1)).body.data).toEqual([]);
    await req('delete', '/profile/account', 0, { password: 'wrong' }).expect(400);
    await req('delete', '/profile/account', 0, { password }).expect(200);
    expect(await db.user.count({ where: { id: users[0].id } })).toBe(0);
    expect(
      await db.chatSession.count({
        where: {
          OR: [
            { patientPseudonymousId: users[0].pseudonymousId },
            { counselorPseudonymousId: users[0].pseudonymousId },
          ],
        },
      }),
    ).toBe(0);
    expect(
      await db.chatMessage.count({ where: { senderPseudonymousId: users[0].pseudonymousId } }),
    ).toBe(0);
    const where = { userId: users[0].id };
    const counts = await Promise.all([
      db.moodEntry.count({ where }),
      db.journalEntry.count({ where }),
      db.aiMemory.count({ where }),
      db.assessmentRecord.count({ where }),
      db.activitySession.count({ where }),
      db.gardenEvent.count({ where }),
      db.communityProfile.count({ where }),
    ]);
    expect(counts.every((n) => n === 0)).toBe(true);
    await req('get', '/auth/me').expect(401);
    expect(await db.user.count({ where: { id: users[1].id } })).toBe(1);
    expect(await db.echo.count({ where: { authorId: profileIds[0] } })).toBe(0);
    expect(await db.echoComment.count({ where: { echoId: storyId } })).toBe(0);
  });
});
