import type { PoolConfig } from 'pg';

export function databasePoolConfig(env = process.env): PoolConfig {
  return {
    connectionString: env.DATABASE_URL,
    max: Number(env.DB_POOL_MAX || 5),
    connectionTimeoutMillis: Number(env.DB_CONNECT_TIMEOUT_MS || 10000),
    idleTimeoutMillis: 30000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  };
}
