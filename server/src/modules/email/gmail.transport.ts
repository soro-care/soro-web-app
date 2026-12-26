import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

export class GmailTransport {
  readonly address: string;
  private readonly transport?: Transporter;
  constructor(config: ConfigService) {
    this.address = config.get<string>('GMAIL_USER') || 'teamsoro.care@gmail.com';
    const password = config.get<string>('GMAIL_APP_PASSWORD')?.replace(/\s/g, '');
    const refreshToken = config.get<string>('GMAIL_REFRESH_TOKEN');
    if (
      password ||
      (refreshToken && config.get('GMAIL_CLIENT_ID') && config.get('GMAIL_CLIENT_SECRET'))
    ) {
      this.transport = createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
        auth: password
          ? { user: this.address, pass: password }
          : {
              type: 'OAuth2',
              user: this.address,
              clientId: config.get<string>('GMAIL_CLIENT_ID'),
              clientSecret: config.get<string>('GMAIL_CLIENT_SECRET'),
              refreshToken,
            },
        tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
        disableFileAccess: true,
        disableUrlAccess: true,
      });
    }
  }
  get configured() {
    return Boolean(this.transport);
  }
  async verify() {
    if (!this.transport) return false;
    return this.transport.verify();
  }
  async send(id: string, to: string, subject: string, html: string) {
    if (!this.transport)
      throw Object.assign(new Error('Gmail configuration missing'), { code: 'EAUTH' });
    const result = (await this.transport.sendMail({
      from: { name: 'SORO', address: this.address },
      to,
      subject,
      html,
      messageId: `<soro-${id}@gmail.com>`,
    })) as { messageId: string; accepted?: string[]; rejected?: string[] };
    if (!result.accepted?.length || result.rejected?.length)
      throw Object.assign(new Error('Recipient rejected'), { code: 'EENVELOPE' });
    return { id: result.messageId };
  }
  close() {
    this.transport?.close();
  }
}

export function gmailFailure(error: unknown) {
  const value = error as { code?: string; command?: string; responseCode?: number };
  if (value.code === 'EAUTH')
    return {
      permanent: true,
      ambiguous: false,
      reason:
        'Gmail authentication failed. Enable 2-Step Verification and configure a current Google app password or OAuth credentials.',
    };
  if (value.code === 'EENVELOPE' || (value.responseCode && value.responseCode >= 500))
    return {
      permanent: true,
      ambiguous: false,
      reason:
        'Gmail rejected the sender, recipient or sending allowance. Check the Gmail account and quota.',
    };
  // SMTP has no idempotency API. After DATA, a lost acknowledgement may mean it was sent.
  const ambiguous = !value.command || /DATA|MESSAGE/i.test(value.command);
  return {
    permanent: ambiguous,
    ambiguous,
    reason: ambiguous
      ? 'SMTP outcome is unknown. Check Gmail Sent before requesting another email; automatic retry stopped to avoid duplicate mail.'
      : 'Gmail connection failed before sending. A bounded retry is scheduled.',
  };
}
