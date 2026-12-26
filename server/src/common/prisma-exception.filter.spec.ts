import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { Prisma } from '@prisma/client';
import { DatabaseConnectionError } from '../prisma/database-connection.error';
import { PrismaExceptionFilter } from './prisma-exception.filter';

describe('Database HTTP errors', () => {
  afterEach(() => jest.restoreAllMocks());
  function respond(error: unknown) {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      getHeader: jest.fn(),
      headersSent: false,
    };
    const host = {
      switchToHttp: () => ({ getResponse: () => response }),
      getArgByIndex: () => response,
    } as unknown as ArgumentsHost;
    new PrismaExceptionFilter(new ExpressAdapter()).catch(error, host);
    return response;
  }
  it.each([
    new DatabaseConnectionError(new Error('private connection details')),
    new Error('Connection terminated due to connection timeout'),
    new Prisma.PrismaClientKnownRequestError('private details', {
      code: 'P2024',
      clientVersion: '7',
    }),
  ])('returns sanitized 503 for an unavailable database', (error) => {
    const response = respond(error);
    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 503,
      message: 'The database is temporarily unavailable. Please try again shortly.',
    });
  });
  it('preserves validation errors', () => {
    const response = respond(new BadRequestException('Invalid input'));
    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid input' }),
    );
  });
  it('preserves unique constraint conflicts', () => {
    const response = respond(
      new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: '7' }),
    );
    expect(response.status).toHaveBeenCalledWith(409);
  });
  it('does not mislabel unrelated failures as a database outage', () => {
    const response = respond(
      Object.assign(new Error('another service failed'), { code: 'ECONNRESET' }),
    );
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
    });
  });
});
