export function allowedOrigins(value = process.env.ALLOWED_ORIGINS): string[] {
  return (
    value ||
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001,http://localhost:3006,http://127.0.0.1:3006'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}
export function validateEnvironment(env: Record<string, unknown>) {
  const result = { ...env };
  if (env.EMAIL_PROVIDER && !['gmail', 'resend'].includes(String(env.EMAIL_PROVIDER)))
    throw new Error('EMAIL_PROVIDER must be gmail or resend');
  if (env.GMAIL_USER && !/^[^@\s]+@gmail\.com$/i.test(String(env.GMAIL_USER)))
    throw new Error('GMAIL_USER must be a Gmail address');
  for (const name of ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (typeof env[name] !== 'string' || !env[name]) throw new Error(`${name} must be configured`);
  }
  for (const name of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (String(env[name]).length < 32) throw new Error(`${name} must be at least 32 characters`);
  }
  if (env.JWT_SECRET === env.JWT_REFRESH_SECRET)
    throw new Error('JWT access and refresh secrets must differ');
  const database = new URL(String(env.DATABASE_URL));
  if (!['postgres:', 'postgresql:'].includes(database.protocol))
    throw new Error('DATABASE_URL must use PostgreSQL');
  for (const [name, fallback, max] of [
    ['PORT', 5001, 65535],
    ['DB_POOL_MAX', 5, 100],
    ['EMAIL_DAILY_SEND_LIMIT', 200, 400],
    ['DB_CONNECT_TIMEOUT_MS', 10000, 60000],
  ] as const) {
    const value = Number(env[name] || fallback);
    if (!Number.isInteger(value) || value < 1 || value > max)
      throw new Error(`${name} must be an integer between 1 and ${max}`);
    result[name] = value;
  }
  if (env.NODE_ENV === 'production' && !env.ALLOWED_ORIGINS)
    throw new Error('ALLOWED_ORIGINS is required in production');
  for (const origin of allowedOrigins(env.ALLOWED_ORIGINS as string | undefined)) {
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin)
      throw new Error('ALLOWED_ORIGINS must contain exact HTTP origins');
  }
  if (env.NODE_ENV === 'production' && env.EMAIL_DELIVERY_MODE === 'disabled')
    throw new Error('Email delivery cannot be disabled in production');
  if (
    env.AI_PROVIDER &&
    !['disabled', 'ollama', 'gemini', 'openai', 'groq'].includes(String(env.AI_PROVIDER))
  )
    throw new Error('AI_PROVIDER must be disabled, ollama, gemini, openai or groq');
  for (const name of ['AI_DAILY_REQUEST_LIMIT', 'AI_USER_DAILY_REQUEST_LIMIT']) {
    if (
      env[name] &&
      (!Number.isInteger(Number(env[name])) || Number(env[name]) < 1 || Number(env[name]) > 10000)
    )
      throw new Error(`${name} must be between 1 and 10000`);
  }
  if (env.OLLAMA_BASE_URL) {
    const url = new URL(String(env.OLLAMA_BASE_URL));
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error('OLLAMA_BASE_URL must be an HTTP server URL without credentials');
  }
  return result;
}
