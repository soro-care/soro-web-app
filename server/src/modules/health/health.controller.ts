import { safetyResources } from '../../common/safety-policy';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../../prisma/prisma.service';
@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}
  @Get('support') support() {
    return safetyResources();
  }
  @Get()
  live() {
    return {
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
  @Get('ready')
  async ready() {
    if (!(await this.prisma.healthCheck()))
      throw new ServiceUnavailableException('Database unavailable');
    return { status: 'ok', database: 'connected' };
  }
}
