import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { GmailTransport, gmailFailure } from './gmail.transport';
jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));
describe('Gmail transport and ambiguous delivery', () => {
  afterEach(() => jest.clearAllMocks());
  it('uses the actual Gmail sender and secured SMTP rather than the expired domain', async () => {
    const sendMail = jest.fn().mockResolvedValue({
      messageId: 'accepted',
      accepted: ['recipient@example.com'],
      rejected: [],
    });
    (createTransport as jest.Mock).mockReturnValue({
      sendMail,
      verify: jest.fn().mockResolvedValue(true),
      close: jest.fn(),
    });
    const transport = new GmailTransport(
      new ConfigService({
        GMAIL_USER: 'teamsoro.care@gmail.com',
        GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
        EMAIL_FROM: 'noreply@soro.care',
      }),
    );
    expect(await transport.verify()).toBe(true);
    await transport.send('delivery', 'recipient@example.com', 'Test', '<p>Body</p>');
    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.gmail.com',
        secure: true,
        tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
        auth: { user: 'teamsoro.care@gmail.com', pass: 'abcdefghijklmnop' },
        disableFileAccess: true,
        disableUrlAccess: true,
      }),
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: { name: 'SORO', address: 'teamsoro.care@gmail.com' },
        messageId: '<soro-delivery@gmail.com>',
      }),
    );
  });
  it('stops ambiguous post-DATA retries while allowing bounded pre-send retries', () => {
    expect(gmailFailure({ code: 'ETIMEDOUT', command: 'DATA' })).toMatchObject({
      ambiguous: true,
      permanent: true,
    });
    expect(gmailFailure({ code: 'ETIMEDOUT', command: 'CONN' })).toMatchObject({
      ambiguous: false,
      permanent: false,
    });
    expect(gmailFailure({ code: 'EAUTH' })).toMatchObject({ ambiguous: false, permanent: true });
    expect(gmailFailure({ responseCode: 550, command: 'RCPT TO' })).toMatchObject({
      ambiguous: false,
      permanent: true,
    });
  });
});
