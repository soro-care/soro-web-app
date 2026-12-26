const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Set TEST_DATABASE_URL to an isolated PostgreSQL test database');
const parsed = new URL(url);
if (!['127.0.0.1', 'localhost'].includes(parsed.hostname) || !parsed.pathname.endsWith('_test'))
  throw new Error('Integration tests require a local database whose name ends in _test');
process.env.DATABASE_URL = url;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-access-secret-at-least-32-characters';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-characters';
process.env.ENCRYPTION_KEY = '10'.repeat(32);
process.env.EMAIL_DELIVERY_MODE = 'disabled';
process.env.RESEND_API_KEY = '';
process.env.AI_PROVIDER = 'disabled';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000,http://127.0.0.1:3001,';
