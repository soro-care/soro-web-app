import { CloudinaryService } from '../src/modules/users/cloudinary.service';
import type { UploadApiResponse } from 'cloudinary';
import { readFileSync } from 'node:fs';
import { ConfigService } from '@nestjs/config';
import { EncryptionService } from '../src/common/encryption.service';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { EmailService } from '../src/modules/email/email.service';
import { MeetingGeneratorService } from '../src/modules/bookings/utils/meeting-generator.service';
import { configureApp } from '../src/common/configure-app';
import { randomUUID } from 'node:crypto';

describe('Database-backed frontend API contracts', () => {
  let app: INestApplication;
  let db: PrismaService;
  let users: Array<{ id: string; pseudonymousId: string; email: string }>;
  const tokens: string[] = [];
  const tag = randomUUID();
  const password = 'TestPassword123!';
  let date: string;
  let bookingId: string;
  let lessonId: string;
  let sessionId: string;
  let registeredEmail: string;
  let resetToken: string;
  let sentHtml = '';
  const get = (path: string, who = 0) =>
    request(app.getHttpServer()).get(`/api${path}`).auth(tokens[who], { type: 'bearer' });
  const post = (path: string, body: object, who = 0) =>
    request(app.getHttpServer())
      .post(`/api${path}`)
      .auth(tokens[who], { type: 'bearer' })
      .send(body);
  const put = (path: string, body: object, who = 0) =>
    request(app.getHttpServer())
      .put(`/api${path}`)
      .auth(tokens[who], { type: 'bearer' })
      .send(body);
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    // Keep one HTTP listener for the suite; avoid per-request ephemeral socket races.
    await app.listen(0, '127.0.0.1');
    db = app.get(PrismaService);
    const meetings = app.get(MeetingGeneratorService);
    const encryption = app.get(EncryptionService);
    jest.spyOn(meetings, 'createRoom').mockImplementation(async () => {
      const id = randomUUID();
      const joinUrl = `https://soro.whereby.com/${id}`;
      return {
        id,
        joinUrl,
        hostUrlEncrypted: encryption.encrypt(`${joinUrl}?roomKey=test-host`),
      };
    });
    jest.spyOn(meetings, 'removeRoom').mockResolvedValue(undefined);
    jest
      .spyOn(app.get(EmailService), 'sendEmail')
      .mockImplementation(async (_to, _subject, html) => {
        sentHtml = html;
        return { id: 'test-delivery' };
      });
    const roles: UserRole[] = [
      'USER',
      'PROFESSIONAL',
      'PROFESSIONAL',
      'ADMIN',
      'SUPERADMIN',
      'USER',
    ];
    users = await Promise.all(
      roles.map(async (role, i) =>
        db.user.create({
          data: {
            name: `Test Person ${i}`,
            email: `test-${i}-${tag}@example.com`,
            username: `test-${i}-${tag}`,
            password: await hash(password, 4),
            role,
            verifyEmail: true,
            consentGivenAt: new Date(),
          },
        }),
      ),
    );
    for (const user of users) {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: user.email, password })
        .expect(200);
      tokens.push(response.body.data.accessToken);
    }
    const next = new Date(Date.now() + 3 * 86400000);
    date = next.toISOString().slice(0, 10);
    await post('/availability/initialize', {}, 1).expect(201);
    const availability = await get('/availability', 1).expect(200);
    const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
      next.getUTCDay()
    ];
    const record = availability.body.data.find((item: { day: string }) => item.day === day);
    await put(
      `/availability/${record.id}`,
      {
        available: true,
        slots: [
          { startTime: '14:00', endTime: '15:00' },
          { startTime: '16:00', endTime: '17:00' },
        ],
      },
      1,
    ).expect(200);
  }, 60000);
  afterAll(async () => {
    if (db && users) {
      await db.chatSession.deleteMany({
        where: { patientPseudonymousId: { in: users.map((user) => user.pseudonymousId) } },
      });
      await db.aiUsage.deleteMany({
        where: { scope: { in: users.map((user) => `user:${user.id}`) } },
      });
      await db.user.deleteMany({
        where: {
          OR: [
            { id: { in: users.map((user) => user.id) } },
            { email: registeredEmail || 'no-user' },
          ],
        },
      });
      if (lessonId) await db.pSNModule.deleteMany({ where: { id: lessonId } });
    }
    await app?.close();
  });
  it('reports database readiness and allows the frontend origin', async () => {
    await request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(200)
      .expect(({ body }) => expect(body.database).toBe('connected'));
    await request(app.getHttpServer())
      .options('/api/auth/login')
      .set('Origin', 'http://127.0.0.1:3001')
      .set('Access-Control-Request-Method', 'POST')
      .expect('Access-Control-Allow-Origin', 'http://127.0.0.1:3001');
  });
  it('persists surveys for the authenticated user and rejects invalid payloads', async () => {
    const answers = {
      goal: ['stress'],
      mood: 3,
      stressLevel: 5,
      sleepQuality: 2,
      copingStyles: ['walking'],
      substances: ['none'],
      previousHelp: 'no',
      medications: ['none'],
      symptoms: ['stress'],
      selfDescribe: ['student'],
      age: 23,
      sessionType: 'video',
    };
    await post('/survey/submit', {
      ageRange: '22–25',
      gender: 'Prefer not to say',
      concerns: ['Stress'],
      diagnosed: 'No',
      answers,
    }).expect(201);
    const result = await get('/survey/my-survey').expect(200);
    expect(result.body.hasSurvey).toBe(true);
    expect(result.body.survey.answers).toEqual(answers);
    expect(result.body.survey.encryptedAnswers).toBeUndefined();
    const stored = await db.survey.findUniqueOrThrow({ where: { user: users[0].id } });
    expect(stored.encryptedAnswers).not.toContain('walking');
    await put('/survey/update', { answers: { ...answers, mood: 99 } }).expect(400);
    expect(result.body.survey.user).toBe(users[0].id);
    await post(
      '/survey/submit',
      { ageRange: 'invalid', gender: 'Male', concerns: [], diagnosed: 'No' },
      5,
    ).expect(400);
    await put('/survey/update', { diagnosed: 'Yes' }).expect(400);
    await request(app.getHttpServer()).get('/api/survey/my-survey').expect(401);
  });
  it('updates profile, persists emergency contacts and enforces ownership', async () => {
    await put('/profile', { name: 'Updated Test Person' }).expect(200);
    const result = await get('/auth/me').expect(200);
    expect(result.body.data.name).toBe('Updated Test Person');
    expect(result.body.data.password).toBeUndefined();
    await get(`/users/${users[5].id}`).expect(403);
    await get(`/users/${users[0].id}`).expect(200);
    const contact = await post('/profile/emergency-contacts', {
      name: 'Trusted Person',
      phone: '+2348000000000',
      canBeContacted: true,
    }).expect(201);
    await request(app.getHttpServer())
      .delete(`/api/profile/emergency-contacts/${contact.body.id}`)
      .auth(tokens[5], { type: 'bearer' })
      .expect(404);
    expect((await get('/profile/emergency-contacts')).body).toHaveLength(1);
  });
  it('rejects double bookings atomically and enforces professional ownership', async () => {
    const slots = await get(`/availability/slots/all?date=${date}`).expect(200);
    expect(slots.body.data.length).toBe(2);
    const body = {
      professionalId: users[1].id,
      date,
      startTime: '14:00',
      endTime: '15:00',
      modality: 'Audio',
      concern: 'Study stress',
    };
    const results = await Promise.all([post('/bookings', body), post('/bookings', body)]);
    expect(results.map((result) => result.status).sort()).toEqual([201, 400]);
    bookingId = results.find((result) => result.status === 201)!.body.data.id;
    await put(`/bookings/${bookingId}/confirm`, {}, 2).expect(403);
    await put(`/bookings/${bookingId}/confirm`, {}, 1).expect(200);
    const bookings = await get('/bookings').expect(200);
    expect(bookings.body.data[0].status).toBe('Confirmed');
    expect((await get('/professional/stats', 1)).body.totalBookings).toBe(1);
    await get('/professional/stats', 0).expect(403);
  });
  it('persists encrypted counselor notes and rejects other readers', async () => {
    await put(
      `/professional/bookings/${bookingId}/notes`,
      { notes: 'Private counselor observation' },
      1,
    ).expect(200);
    expect((await get(`/professional/bookings/${bookingId}/notes`, 1)).body.notes).toBe(
      'Private counselor observation',
    );
    await get(`/professional/bookings/${bookingId}/notes`, 2).expect(404);
    await get(`/professional/bookings/${bookingId}/notes`).expect(403);
    const note = await db.professionalBookingNote.findUniqueOrThrow({ where: { bookingId } });
    expect(note.encryptedContent).not.toContain('Private counselor observation');
  });
  it('lets only the client accept or decline a professional time change', async () => {
    const proposal = { newDate: date, newStartTime: '16:00', newEndTime: '17:00' };
    await put(`/bookings/${bookingId}/reschedule`, proposal, 1).expect(200);
    await put(`/bookings/${bookingId}/confirm`, {}, 1).expect(400);
    await put(`/bookings/${bookingId}/confirm-reschedule`, { accept: true }, 1).expect(403);
    await put(`/bookings/${bookingId}/confirm-reschedule`, { accept: true }, 5).expect(403);
    await put(`/bookings/${bookingId}/confirm-reschedule`, { accept: 'yes' }).expect(400);
    const accepted = await put(`/bookings/${bookingId}/confirm-reschedule`, {
      accept: true,
    }).expect(200);
    expect(accepted.body.bookingStatus).toBe('Confirmed');
    expect(accepted.body.data).not.toHaveProperty('meetingLink');
    expect(accepted.body.data).not.toHaveProperty('meetingPassword');
    const credential = await db.meetingCredential.findUniqueOrThrow({ where: { bookingId } });
    expect(credential.hostUrlEncrypted).not.toContain('test-host');
    await put(`/bookings/${bookingId}/confirm-reschedule`, { accept: true }).expect(400);
    await put(
      `/bookings/${bookingId}/reschedule`,
      { newDate: date, newStartTime: '14:00', newEndTime: '15:00' },
      1,
    ).expect(200);
    const declined = await put(`/bookings/${bookingId}/confirm-reschedule`, {
      accept: false,
      rejectionReason: 'The new time does not work for me',
    }).expect(200);
    expect(declined.body.bookingStatus).toBe('Cancelled');
    expect(declined.body.data).not.toHaveProperty('meetingLink');
    expect(await db.meetingCredential.findUnique({ where: { bookingId } })).toBeNull();
  });
  it('persists support tickets and restricts the support inbox to admins', async () => {
    const result = await post('/users/contact', {
      name: 'Test Sender',
      email: `support-${tag}@example.com`,
      message: 'Please help me with my test account.',
    }).expect(201);
    const id = result.body.ticketId;
    expect(id).toBeDefined();
    await get(`/admin/support/${id}`).expect(403);
    const ticket = await get(`/admin/support/${id}`, 3).expect(200);
    expect(ticket.body.message).toBe('Please help me with my test account.');
    await put(`/admin/support/${id}`, { status: 'Resolved' }, 3).expect(200);
    expect((await db.supportTicket.findUniqueOrThrow({ where: { id } })).status).toBe('Resolved');
    await db.supportTicket.delete({ where: { id } });
  });
  it('validates nested PSN assessments and restores actual database progress', async () => {
    const lesson = await db.pSNModule.create({
      data: {
        title: 'Active listening',
        content: 'Give people time to speak and reflect on what they say.',
        order: 1,
        weekNumber: 1,
        unlockDate: new Date(Date.now() - 86400000),
      },
    });
    lessonId = lesson.id;
    await get(`/psn/my-modules/${lessonId}`).expect(403);
    await db.user.update({ where: { id: users[0].id }, data: { isPeerCounselor: true } });
    await post(`/psn/modules/${lessonId}/assessment`, {
      isPreAssessment: true,
      essayAnswers: [
        { questionId: 'pre-reflection', answer: 'I want to listen with more patience.' },
      ],
    }).expect(200);
    await post('/psn/video-watched', { moduleId: lessonId }).expect(200);
    const response = await post(`/psn/modules/${lessonId}/assessment`, {
      isPreAssessment: false,
      essayAnswers: [
        { questionId: 'post-reflection', answer: 'I learned to pause before responding.' },
      ],
    }).expect(200);
    expect(response.body.moduleCompleted).toBe(true);
    const saved = await db.pSNProgress.findUniqueOrThrow({
      where: { userId_moduleId: { userId: users[0].id, moduleId: lessonId } },
    });
    expect(saved.postAssessment).toMatchObject({
      essayAnswers: [
        { questionId: 'post-reflection', answer: 'I learned to pause before responding.' },
      ],
    });
  });
  it('encrypts mood notes and SafeSpace messages and isolates users', async () => {
    const mood = await post('/moods', {
      mood: 'happy',
      intensity: 'Medium',
      note: 'Private test note',
    }).expect(201);
    const stored = await db.moodEntry.findUniqueOrThrow({ where: { id: mood.body.id } });
    expect(stored.encryptedNote).not.toContain('Private test note');
    expect((await get('/moods')).body.entries[0].note).toBe('Private test note');
    const session = await post('/safespace/sessions', {}).expect(201);
    sessionId = session.body.id;
    await post(`/safespace/sessions/${sessionId}/messages`, {
      content: 'A private reflection.',
    }).expect(201);
    await get(`/safespace/sessions/${sessionId}`, 5).expect(404);
    expect((await get(`/safespace/sessions/${sessionId}`)).body.messages[0].content).toBe(
      'A private reflection.',
    );
    expect(
      (await db.chatMessage.findFirstOrThrow({ where: { sessionId } })).encryptedContent,
    ).not.toContain('A private reflection.');
  });

  it('protects drafts, permits admin blog CRUD, and publishes only explicitly', async () => {
    const draft = {
      title: `A thoughtful Drop ${tag}`,
      content: 'A small moment of care can make a difference. '.repeat(5),
      published: false,
      tags: ['wellbeing'],
    };
    await post('/blog/posts', draft).expect(403);
    const created = await post('/blog/posts', draft, 3).expect(201);
    const id = created.body.post.id;
    try {
      await get(`/blog/posts/${id}`).expect(404);
      await get('/admin/posts').expect(403);
      expect((await get(`/admin/posts/${id}`, 3)).body.published).toBe(false);
      expect((await get(`/blog/posts?published=false&search=${tag}`)).body.posts).toHaveLength(0);
      expect((await get(`/admin/posts?published=false&search=${tag}`, 3)).body.posts).toHaveLength(
        1,
      );
      await put(`/blog/posts/${id}`, { published: true }, 3).expect(200);
      expect((await get(`/blog/posts/${id}`)).body.published).toBe(true);
      await put(`/blog/posts/${id}`, { published: false }, 3).expect(200);
      await get(`/blog/posts/${id}`).expect(404);
    } finally {
      await request(app.getHttpServer())
        .delete(`/api/blog/posts/${id}`)
        .auth(tokens[3], { type: 'bearer' })
        .expect(200);
    }
  });
  it('uploads valid Drop covers only for administrators and rejects disguised files', async () => {
    const upload = jest.spyOn(app.get(CloudinaryService), 'uploadImage').mockResolvedValue({
      secure_url: 'https://res.cloudinary.com/test/image/upload/cover.png',
    } as UploadApiResponse);
    const file = readFileSync('../client/public/community.png');
    try {
      await request(app.getHttpServer())
        .post('/api/admin/posts/image')
        .auth(tokens[0], { type: 'bearer' })
        .attach('image', file, 'cover.png')
        .expect(403);
      await request(app.getHttpServer())
        .post('/api/admin/posts/image')
        .auth(tokens[3], { type: 'bearer' })
        .attach('image', Buffer.from('<script>bad</script>'), {
          filename: 'fake.png',
          contentType: 'image/png',
        })
        .expect(400);
      const result = await request(app.getHttpServer())
        .post('/api/admin/posts/image')
        .auth(tokens[3], { type: 'bearer' })
        .attach('image', file, 'cover.png')
        .expect(201);
      expect(result.body.url).toContain('res.cloudinary.com');
      expect(upload).toHaveBeenCalledTimes(1);
      expect(upload.mock.calls[0][1]).toBe('soro-drops');
    } finally {
      upload.mockRestore();
    }
  });
  it('persists partnership details and sends acknowledgement plus team notification', async () => {
    const mail = jest.spyOn(app.get(EmailService), 'sendEmail');
    mail.mockClear();
    const ticket = await post('/users/contact', {
      name: 'Partner',
      email: `partner-${tag}@example.com`,
      purpose: 'partnership',
      organization: 'Test community',
      message: 'We would like to explore a community partnership.',
    }).expect(201);
    try {
      const detail = await get(`/admin/support/${ticket.body.ticketId}`, 3).expect(200);
      expect(detail.body).toMatchObject({ purpose: 'partnership', organization: 'Test community' });
      expect(mail).toHaveBeenCalledTimes(2);
      expect(mail.mock.calls.flat().join(' ')).not.toContain('We would like to explore');
      await post('/users/contact', {
        name: 'Partner',
        email: 'partner@example.com',
        purpose: 'unknown',
        message: 'Another enquiry message',
      }).expect(400);
    } finally {
      await db.supportTicket.delete({ where: { id: ticket.body.ticketId } });
    }
  });
  it('reserves oversight and enrollment for super admins without granting clinical roles', async () => {
    for (const path of [
      '/admin/analytics/system',
      '/admin/moderation/queue',
      '/admin/operations/summary',
      '/admin/operations/emails',
      '/psn/applications',
    ])
      await get(path, 3).expect(403);
    await get('/admin/operations/summary', 4).expect(200);
    const application = await db.pSNApplication.create({
      data: {
        userId: users[5].id,
        motivation: 'Community care',
        experience: 'Volunteering',
        availability: 'Weekends',
      },
    });
    await put(`/psn/applications/${application.id}/review`, { status: 'Accepted' }, 3).expect(403);
    await post(
      `/admin/operations/applications/${application.id}/enrollment`,
      { enabled: true },
      4,
    ).expect(400);
    await put(`/psn/applications/${application.id}/review`, { status: 'Accepted' }, 4).expect(200);
    await post(
      `/admin/operations/applications/${application.id}/enrollment`,
      { enabled: true },
      3,
    ).expect(403);
    await post(
      `/admin/operations/applications/${application.id}/enrollment`,
      { enabled: true },
      4,
    ).expect(201);
    const user = await db.user.findUniqueOrThrow({ where: { id: users[5].id } });
    expect(user.isPeerCounselor).toBe(true);
    expect(user.role).toBe('USER');
  });
  it('requires AI consent, isolates history, persists encrypted replies, and avoids duplicate calls', async () => {
    const config = app.get(ConfigService);
    const original = config.get.bind(config);
    const configMock = jest.spyOn(config, 'get').mockImplementation(
      (key: string) =>
        ({
          AI_PROVIDER: 'ollama',
          AI_MODEL: 'test-model',
          AI_DAILY_REQUEST_LIMIT: 100,
          AI_USER_DAILY_REQUEST_LIMIT: 10,
        })[key] ?? original(key),
    );
    const provider = jest.spyOn(global, 'fetch').mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            message: { content: 'Consider one small step that feels manageable today.' },
          }),
          { status: 200 },
        ),
    );
    try {
      const saved = await post(`/safespace/sessions/${sessionId}/messages`, {
        content: 'I had a difficult day studying.',
      }).expect(201);
      const messageId = saved.body.message.id;
      await post(`/safespace/sessions/${sessionId}/reply`, { messageId, consent: false }).expect(
        400,
      );
      await post(`/safespace/sessions/${sessionId}/reply`, { messageId, consent: true }, 5).expect(
        404,
      );
      const reply = await post(`/safespace/sessions/${sessionId}/reply`, {
        messageId,
        consent: true,
      }).expect(201);
      expect(reply.body.message.role).toBe('assistant');
      await post(`/safespace/sessions/${sessionId}/reply`, { messageId, consent: true }).expect(
        201,
      );
      expect(provider).toHaveBeenCalledTimes(1);
      const stored = await db.chatMessage.findUniqueOrThrow({ where: { responseToId: messageId } });
      expect(stored.encryptedContent).not.toContain('Consider one small step');
      const report = await get('/moods/report').expect(200);
      expect(report.body.total).toBe(1);
      expect((await get('/moods/report', 5)).body.total).toBe(0);
      await post('/moods/report/reflection', { consent: true, includeNotes: false }).expect(201);
      expect(String(provider.mock.calls.at(-1)?.[1]?.body)).not.toContain('Private test note');
      provider.mockRejectedValueOnce(new Error('Offline'));
      const failed = await post(`/safespace/sessions/${sessionId}/messages`, {
        content: 'Another reflection.',
      }).expect(201);
      await post(`/safespace/sessions/${sessionId}/reply`, {
        messageId: failed.body.message.id,
        consent: true,
      }).expect(503);
      expect(await db.chatMessage.count({ where: { id: failed.body.message.id } })).toBe(1);
      expect(await db.chatMessage.count({ where: { responseToId: failed.body.message.id } })).toBe(
        0,
      );
      const urgent = await post(`/safespace/sessions/${sessionId}/messages`, {
        content: 'I want to kill myself',
      }).expect(201);
      provider.mockClear();
      const safety = await post(`/safespace/sessions/${sessionId}/reply`, {
        messageId: urgent.body.message.id,
        consent: true,
      }).expect(201);
      expect(safety.body.source).toBe('safety-guidance');
      expect(provider).not.toHaveBeenCalled();
    } finally {
      provider.mockRestore();
      configMock.mockRestore();
    }
  });
  it('records accepted email separately from delivery and encrypts retry payloads', async () => {
    const email = new EmailService(
      new ConfigService({
        EMAIL_PROVIDER: 'resend',
        RESEND_API_KEY: 're_test',
        EMAIL_DELIVERY_MODE: 'live',
      }),
      db,
      app.get(EncryptionService),
    );
    const send = jest.fn().mockResolvedValue({ data: { id: `provider-${tag}` }, error: null });
    const getDelivery = jest
      .fn()
      .mockResolvedValue({ data: { last_event: 'delivered' }, error: null });
    Object.assign(email, { resend: { emails: { send, get: getDelivery } } });
    const subject = `Delivery test ${tag}`;
    try {
      await email.sendEmail('test@example.com', subject, '<p>Private message body</p>');
      const accepted = await db.emailDelivery.findFirstOrThrow({ where: { subject } });
      expect(accepted.status).toBe('Accepted');
      expect(accepted.encryptedPayload).toBeNull();
      expect((await email.refreshDelivery(accepted.id))?.status).toBe('delivered');
      getDelivery.mockResolvedValueOnce({ data: null, error: { name: 'restricted_api_key' } });
      await expect(email.refreshDelivery(accepted.id)).rejects.toThrow('key permissions');
      send.mockResolvedValue({ data: null, error: { message: 'offline' } });
      await email.sendEmail('test@example.com', subject, '<p>Private retry body</p>');
      const queued = await db.emailDelivery.findFirstOrThrow({
        where: { subject, status: 'Queued' },
      });
      expect(queued.encryptedPayload).not.toContain('Private retry body');
      expect(queued.attempts).toBe(1);
      send.mockResolvedValue({
        data: null,
        error: { statusCode: 403, message: 'The soro.care domain is not verified.' },
      });
      await email.sendEmail('test@example.com', subject, '<p>Configuration failure</p>');
      const rejected = await db.emailDelivery.findFirstOrThrow({
        where: { subject, status: 'Failed' },
      });
      expect(rejected.failureReason).toContain('domain is not verified');
      expect(rejected.encryptedPayload).toBeNull();
      expect(rejected.attempts).toBe(1);
    } finally {
      email.onModuleDestroy();
      await db.emailDelivery.deleteMany({ where: { subject } });
    }
  });
  it('serves Echo room aliases and hides moderated content and actor identifiers', async () => {
    const echo = await post('/echo/share', {
      room: 'not-enough',
      authorName: 'Tester',
      content: `Learning to celebrate small progress ${tag}`,
    }).expect(201);
    const id = echo.body.echo.id;
    await post('/echo/like', { storyId: id }).expect(200);
    const story = await get(`/echo/story/${id}`).expect(200);
    expect(story.body.likeCount).toBe(1);
    expect(story.body.likes).toEqual([]);
    await put(`/echo/moderation/${id}`, { moderated: false }, 3).expect(403);
    await put(`/echo/moderation/${id}`, { moderated: false }, 4).expect(200);
    await get(`/echo/story/${id}`).expect(404);
    await db.echo.delete({ where: { id } });
  });
  it('protects admin data, prevents role escalation, and returns dashboard counts', async () => {
    await get('/admin/dashboard/stats').expect(403);
    const result = await get('/admin/dashboard/stats', 3).expect(200);
    expect(result.body.totalUsers).toBeGreaterThanOrEqual(6);
    const details = await get(`/admin/users/${users[0].id}`, 3).expect(200);
    expect(details.body.password).toBeUndefined();
    expect(details.body.refreshToken).toBeUndefined();
    await put(`/admin/users/${users[0].id}/role`, { role: 'SUPERADMIN' }, 3).expect(403);
    await get('/admin/users?page=-1', 3).expect(400);
  });
  it('registers and verifies without storing a plaintext password or OTP', async () => {
    registeredEmail = `registration-${tag}@example.com`;
    await post('/auth/register', { name: 'New Tester', email: registeredEmail, password }).expect(
      200,
    );
    const code = sentHtml.match(/letter-spacing:5px;">(\d{4})</)?.[1];
    expect(code).toBeDefined();
    const record = await db.oTP.findUniqueOrThrow({ where: { email: registeredEmail } });
    expect(JSON.stringify(record)).not.toContain(password);
    expect(record.otp).not.toBe(code);
    await post('/auth/verify-otp', { email: registeredEmail, otp: code }).expect(200);
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: registeredEmail, password })
      .expect(200);
  });
  it('does not accept reset tokens as access tokens and prevents reset replay', async () => {
    await post('/auth/forgot-password', { email: users[5].email }).expect(200);
    const code = sentHtml.match(/letter-spacing:5px;">(\d{6})</)?.[1];
    expect(code).toBeDefined();
    const verified = await post('/auth/verify-reset-otp', {
      email: users[5].email,
      otp: code,
    }).expect(200);
    resetToken = verified.body.tempToken;
    const legacyToken = app
      .get(JwtService)
      .sign({ userId: users[5].id }, { secret: process.env.JWT_SECRET });
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .auth(legacyToken, { type: 'bearer' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .auth(resetToken, { type: 'bearer' })
      .expect(401);
    const data = {
      tempToken: resetToken,
      newPassword: 'ChangedPassword123!',
      confirmPassword: 'ChangedPassword123!',
    };
    await post('/auth/reset-password', data).expect(200);
    await post('/auth/reset-password', data).expect(401);
  });
});
