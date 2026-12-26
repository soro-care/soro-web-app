// src/prisma/prisma.service.ts
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { databasePoolConfig } from '../config/database.config';
import { ResilientPool } from './resilient-pool';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: ResilientPool;

  constructor() {
    const pool = new ResilientPool(databasePoolConfig());

    const adapter = new PrismaPg(pool);

    super({
      adapter,
      log: ['error'],
    });

    this.pool = pool;
    pool.on('error', () => this.logger.error('Idle database connection failed'));
  }

  async onModuleInit() {
    try {
      await this.$connect();
      await this.$queryRaw`SELECT 1`;
      this.logger.log('✅ Database connected successfully');
    } catch (error) {
      this.logger.error('Failed to connect to database');
      throw error;
    }
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
      await this.pool.end();
      this.logger.log('Database disconnected and pool closed');
    } catch {
      this.logger.error('Error disconnecting from database');
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      this.logger.error('Database health check failed');
      return false;
    }
  }
}
