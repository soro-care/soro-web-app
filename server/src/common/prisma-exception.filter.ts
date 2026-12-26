import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { DatabaseConnectionError } from '../prisma/database-connection.error';

@Catch()
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);
  catch(error: unknown, host: ArgumentsHost) {
    if (error instanceof HttpException) return super.catch(error, host);
    const connectionFailure =
      error instanceof DatabaseConnectionError ||
      (error instanceof Error &&
        /^Connection terminated (unexpectedly|due to connection timeout)$/.test(error.message)) ||
      (error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P1001', 'P1002', 'P1008', 'P1017', 'P2024'].includes(error.code));
    if (connectionFailure) {
      this.logger.warn('Database unavailable; request returned 503');
      host.switchToHttp().getResponse<Response>().status(HttpStatus.SERVICE_UNAVAILABLE).json({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message: 'The database is temporarily unavailable. Please try again shortly.',
      });
      return;
    }
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) &&
      !(error instanceof Prisma.PrismaClientValidationError)
    )
      return super.catch(error, host);
    const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : 'VALIDATION';
    const status =
      code === 'P2025'
        ? HttpStatus.NOT_FOUND
        : ['P2002', 'P2003', 'P2034'].includes(code)
          ? HttpStatus.CONFLICT
          : HttpStatus.INTERNAL_SERVER_ERROR;
    this.logger.error(`Database operation failed (${code})`);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        statusCode: status,
        message:
          status === 404
            ? 'Record not found'
            : status === 409
              ? 'The request conflicts with existing data. Refresh and try again.'
              : 'The request could not be completed.',
      });
  }
}
