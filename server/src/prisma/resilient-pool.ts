import { Logger } from '@nestjs/common';
import { setTimeout } from 'node:timers/promises';
import { Pool, type PoolClient } from 'pg';
import {
  DatabaseConnectionError,
  isConnectionFailure,
  isPoolExhausted,
} from './database-connection.error';

type ConnectCallback = Parameters<Pool['connect']>[0];

/** Retry acquisition only: no SQL has been dispatched at this point. */
export class ResilientPool extends Pool {
  private readonly logger = new Logger(ResilientPool.name);

  override connect(): Promise<PoolClient>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<PoolClient> | void {
    const acquisition = this.acquireConnection();
    if (!callback) return acquisition;
    // pool.query() uses callbacks; Prisma transactions use the promise form.
    void acquisition.then(
      (client) => callback(undefined, client, client.release.bind(client)),
      (error: unknown) =>
        callback(
          error instanceof Error ? error : new Error('Database connection failed'),
          undefined,
          () => {},
        ),
    );
  }

  private async acquireConnection(): Promise<PoolClient> {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await super.connect();
      } catch (error) {
        // Never retry saturation, invalid credentials, or failures after a query starts.
        if (attempt === 0 && !this.ending && isConnectionFailure(error)) {
          this.logger.warn('Database connection interrupted; retrying acquisition once');
          await setTimeout(200);
          if (!this.ending) continue;
        }
        if (isConnectionFailure(error) || isPoolExhausted(error)) {
          throw new DatabaseConnectionError(error);
        }
        throw error;
      }
    }
  }
}
