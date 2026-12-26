const CONNECTION_CODES = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EPIPE',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
  '08000',
  '08001',
  '08006',
  '57P01',
  '57P02',
  '57P03',
]);

export function isConnectionFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = 'code' in error ? String(error.code) : '';
  return (
    CONNECTION_CODES.has(code) ||
    /^(Connection terminated (unexpectedly|due to connection timeout)|Connection ended unexpectedly)$/.test(
      error.message,
    )
  );
}

export function isPoolExhausted(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message === 'timeout exceeded when trying to connect' ||
      ('code' in error && error.code === '53300'))
  );
}

export class DatabaseConnectionError extends Error {
  constructor(cause: unknown) {
    super('Database connection is temporarily unavailable', { cause });
    this.name = 'DatabaseConnectionError';
  }
}
