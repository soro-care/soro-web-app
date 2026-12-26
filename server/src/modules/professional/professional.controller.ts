import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser, Roles } from '../auth/decorators';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
@Controller('professional')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
export class ProfessionalController {
  constructor(private readonly prisma: PrismaService) {}
  @Get('stats') async stats(@CurrentUser('id') userId: string) {
    const where = { professional: { id: userId } };
    const week = new Date(Date.now() - 7 * 86400000);
    const [
      totalBookings,
      upcomingBookings,
      completedBookings,
      pendingRequests,
      clients,
      weeklyBookings,
    ] = await Promise.all([
      this.prisma.booking.count({ where }),
      this.prisma.booking.count({
        where: {
          ...where,
          date: { gte: new Date(new Date().toISOString().slice(0, 10)) },
          status: { in: ['Confirmed', 'Rescheduled'] },
        },
      }),
      this.prisma.booking.count({ where: { ...where, status: 'Completed' } }),
      this.prisma.booking.count({ where: { ...where, status: 'Pending' } }),
      this.prisma.booking.groupBy({ by: ['userPseudonymousId'], where }),
      this.prisma.booking.count({ where: { ...where, date: { gte: week } } }),
    ]);
    return {
      totalBookings,
      upcomingBookings,
      completedBookings,
      pendingRequests,
      totalClients: clients.length,
      weeklyBookings,
      monthlyRevenue: null,
      averageRating: null,
    };
  }
}
