import { validateEnvironment } from './environment';
describe('Environment validation', () => {
  const valid = {
    DATABASE_URL: 'postgresql://localhost/soro',
    JWT_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
  };
  it('sets a bounded connection pool', () =>
    expect(validateEnvironment(valid).DB_POOL_MAX).toBe(5));
  it('rejects invalid secrets, origins, and production email bypass', () => {
    expect(() => validateEnvironment({ ...valid, JWT_REFRESH_SECRET: valid.JWT_SECRET })).toThrow();
    expect(() => validateEnvironment({ ...valid, ALLOWED_ORIGINS: '*' })).toThrow();
    expect(() =>
      validateEnvironment({
        ...valid,
        NODE_ENV: 'production',
        ALLOWED_ORIGINS: 'https://soro.example',
        EMAIL_DELIVERY_MODE: 'disabled',
      }),
    ).toThrow();
  });
});
