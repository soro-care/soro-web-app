import { ConfigService } from '@nestjs/config';
import { EncryptionService } from './encryption.service';
describe('Encrypted storage', () => {
  const service = new EncryptionService(new ConfigService({ ENCRYPTION_KEY: 'a1'.repeat(32) }));
  it('round-trips Unicode and uses a fresh nonce for each write', () => {
    const text = 'A private reflection 💙';
    const one = service.encrypt(text);
    const two = service.encrypt(text);
    expect(one).not.toEqual(two);
    expect(one).not.toContain(text);
    expect(service.decrypt(one)).toBe(text);
    expect(service.decrypt(two)).toBe(text);
    expect(service.decrypt(service.encrypt(''))).toBe('');
  });
  it('rejects tampering and the wrong key', () => {
    const value = service.encrypt('private');
    const parts = value.split('.');
    parts[3] = Buffer.from('altered').toString('base64');
    expect(() => service.decrypt(parts.join('.'))).toThrow();
    const other = new EncryptionService(new ConfigService({ ENCRYPTION_KEY: 'b2'.repeat(32) }));
    expect(() => other.decrypt(value)).toThrow();
  });
  it('fails explicitly when encrypted storage is not configured', () => {
    const missing = new EncryptionService(new ConfigService({ ENCRYPTION_KEY: '' }));
    expect(() => missing.encrypt('private')).toThrow('Encrypted storage is not configured');
  });
});
