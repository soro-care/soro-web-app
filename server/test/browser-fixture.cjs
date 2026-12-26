// Explicitly opt-in: this fixture can only target an isolated local test database.
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { hash } = require('bcryptjs');
const { writeFileSync, readFileSync, unlinkSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const url = new URL(process.env.TEST_DATABASE_URL || 'invalid:');
if (!['localhost', '127.0.0.1'].includes(url.hostname) || !url.pathname.endsWith('_test')) {
  throw new Error('Set TEST_DATABASE_URL to an isolated local PostgreSQL database ending in _test');
}
const file = process.env.SORO_LIVE_TEST_FIXTURE;
if (!file) throw new Error('Set SORO_LIVE_TEST_FIXTURE to a temporary JSON file path');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
async function main() {
  if (process.argv[2] === 'cleanup') {
    const fixture = JSON.parse(readFileSync(file, 'utf8'));
    const user = await db.user.findUniqueOrThrow({ where: { id: fixture.id } });
    if (!user.email.startsWith('browser-') || !user.email.endsWith('@example.invalid')) throw new Error('Not a browser test fixture');
    await db.chatSession.deleteMany({ where: { patientPseudonymousId: user.pseudonymousId } });
    await db.user.delete({ where: { id: user.id } });
    unlinkSync(file);
    console.log('Browser fixture removed');
    return;
  }
  const tag = randomUUID();
  const password = `Test-${tag}!aA1`;
  const user = await db.user.create({ data: {
    name: 'Browser Integration', email: `browser-${tag}@example.invalid`, username: `browser_${tag.slice(0, 8)}`,
    password: await hash(password, 4), verifyEmail: true, consentGivenAt: new Date(),
  } });
  await db.survey.create({ data: { user: user.id, ageRange: '22–25', gender: 'Prefer not to say', concerns: ['Stress'], diagnosed: 'Unsure' } });
  writeFileSync(file, JSON.stringify({ id: user.id, email: user.email, password }), { mode: 0o600 });
  console.log('Local browser fixture created');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
