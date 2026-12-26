import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { Pool, type PoolClient } from 'pg';
import { DatabaseConnectionError } from './database-connection.error';
import { ResilientPool } from './resilient-pool';

describe('Database connection recovery', () => {
  let pool: ResilientPool;
  const transient = () => new Error('Connection terminated due to connection timeout');
  const client = () =>
    Object.assign(new EventEmitter(), { release: jest.fn() }) as unknown as PoolClient;

  beforeEach(() => {
    pool = new ResilientPool({ max: 1, connectionTimeoutMillis: 100 });
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });
  afterEach(async () => {
    await pool.end();
    jest.restoreAllMocks();
  });

  it('recovers once before handing a connection to a transaction', async () => {
    const connection = client();
    const acquire = jest
      .spyOn(Pool.prototype, 'connect')
      .mockImplementationOnce(() => Promise.reject(transient()))
      .mockImplementationOnce(() => Promise.resolve(connection));
    expect(await pool.connect()).toBe(connection);
    expect(acquire).toHaveBeenCalledTimes(2);
  });

  it('preserves the callback and release contract used by pool.query', async () => {
    const connection = client();
    jest
      .spyOn(Pool.prototype, 'connect')
      .mockImplementationOnce(() => Promise.reject(transient()))
      .mockImplementationOnce(() => Promise.resolve(connection));
    await new Promise<void>((resolve, reject) =>
      pool.connect((error, actual, release) => {
        if (error) return reject(error);
        expect(actual).toBe(connection);
        release();
        expect(connection.release).toHaveBeenCalledTimes(1);
        resolve();
      }),
    );
  });

  it('bounds a persistent outage to two acquisitions', async () => {
    const acquire = jest
      .spyOn(Pool.prototype, 'connect')
      .mockImplementation(() => Promise.reject(transient()));
    await expect(pool.connect()).rejects.toBeInstanceOf(DatabaseConnectionError);
    expect(acquire).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      'invalid credentials',
      Object.assign(new Error('authentication failed'), { code: '28P01' }),
      false,
    ],
    ['pool saturation', new Error('timeout exceeded when trying to connect'), true],
    ['server capacity', Object.assign(new Error('too many connections'), { code: '53300' }), true],
  ])('does not retry %s', async (_label, failure, unavailable) => {
    const acquire = jest
      .spyOn(Pool.prototype, 'connect')
      .mockImplementation(() => Promise.reject(failure));
    await expect(pool.connect()).rejects.toBeInstanceOf(
      unavailable ? DatabaseConnectionError : Error,
    );
    expect(acquire).toHaveBeenCalledTimes(1);
  });

  it('never replays SQL when a connection fails during a query', async () => {
    const connection = client();
    const failure = transient();
    connection.query = jest.fn(
      (_query: unknown, _values: unknown, callback: (error: Error) => void) => callback(failure),
    ) as unknown as typeof connection.query;
    const acquire = jest
      .spyOn(Pool.prototype, 'connect')
      .mockImplementation(() => Promise.resolve(connection));
    await expect(pool.query('INSERT INTO example VALUES (1)')).rejects.toBe(failure);
    expect(acquire).toHaveBeenCalledTimes(1);
    expect(connection.query).toHaveBeenCalledTimes(1);
    expect(connection.release).toHaveBeenCalledWith(failure);
  });
});
