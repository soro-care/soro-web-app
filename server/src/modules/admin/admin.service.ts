import { AccountDataService } from '../../common/account-data.service';
import { EmailService } from '../email/email.service';
import { ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { publicUser } from '../../common/public-user';
// src/modules/admin/admin.service.ts

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  GetBookingsQueryDto,
  GetDashboardStatsDto,
  GetUsersQueryDto,
  UpdateBookingStatusDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
} from './dto';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private readonly account: AccountDataService,
    private readonly email: EmailService,
  ) {}

  // ============================================
  // DASHBOARD OVERVIEW
  // ============================================

  async getDashboardStats(adminId: string, query?: GetDashboardStatsDto) {
    const { startDate, endDate } = query || {};

    const dateFilter: Prisma.DateTimeFilter = {};
    if (startDate) dateFilter.gte = new Date(startDate);
    if (endDate) dateFilter.lte = new Date(endDate);

    // User statistics
    const [totalUsers, activeUsers, newUsersThisMonth, totalProfessionals, totalPeerCounselors] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { status: 'Active' } }),
        this.prisma.user.count({
          where: {
            createdAt: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
            },
          },
        }),
        this.prisma.user.count({ where: { role: 'PROFESSIONAL' } }),
        this.prisma.user.count({ where: { isPeerCounselor: true } }),
      ]);

    // Booking statistics
    const [
      totalBookings,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
    ] = await Promise.all([
      this.prisma.booking.count(
        startDate || endDate ? { where: { createdAt: dateFilter } } : undefined,
      ),
      this.prisma.booking.count({ where: { status: 'Pending' } }),
      this.prisma.booking.count({ where: { status: 'Confirmed' } }),
      this.prisma.booking.count({ where: { status: 'Completed' } }),
      this.prisma.booking.count({ where: { status: 'Cancelled' } }),
    ]);

    // PSN statistics
    const [totalPSNApplications, pendingApplications, acceptedApplications, totalPSNFellows] =
      await Promise.all([
        this.prisma.pSNApplication.count(),
        this.prisma.pSNApplication.count({ where: { status: 'Pending' } }),
        this.prisma.pSNApplication.count({ where: { status: 'Accepted' } }),
        this.prisma.user.count({ where: { isPeerCounselor: true } }),
      ]);

    // Blog statistics
    const [totalBlogPosts, publishedPosts, totalBlogViews] = await Promise.all([
      this.prisma.blogPost.count(),
      this.prisma.blogPost.count({ where: { published: true } }),
      this.prisma.blogPost.aggregate({
        _sum: { views: true },
      }),
    ]);

    // Echo statistics
    const [totalEchoes, moderatedEchoes, crisisEchoes, flaggedEchoes] = await Promise.all([
      this.prisma.echo.count(),
      this.prisma.echo.count({ where: { moderated: true } }),
      this.prisma.echo.count({ where: { crisisFlag: true } }),
      this.prisma.echo.count({
        where: {
          isArchived: false,
          OR: [{ moderated: false }, { reports: { some: { status: 'Pending' } } }],
        },
      }),
    ]);

    // Survey statistics
    const totalSurveys = await this.prisma.survey.count();

    // Recent activity
    const recentUsers = await this.prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    const recentBookings = await this.prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        date: true,
        status: true,
        modality: true,
        createdAt: true,
      },
    });

    // Growth trends (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      return date;
    }).reverse();

    const userGrowth = await Promise.all(
      last7Days.map(async (date) => {
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        const count = await this.prisma.user.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDay,
            },
          },
        });
        return {
          date: date.toISOString().split('T')[0],
          count,
        };
      }),
    );

    const bookingGrowth = await Promise.all(
      last7Days.map(async (date) => {
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        const count = await this.prisma.booking.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDay,
            },
          },
        });
        return {
          date: date.toISOString().split('T')[0],
          count,
        };
      }),
    );

    const result = {
      totalUsers,
      activeUsers,
      newUsersThisMonth,
      totalProfessionals,
      totalBookings,
      completedBookings,
      pendingBookings,
      totalEchoStories: totalEchoes,
      flaggedContent: flaggedEchoes,
      totalRevenue: null,
      overview: {
        users: {
          total: totalUsers,
          active: activeUsers,
          newThisMonth: newUsersThisMonth,
          professionals: totalProfessionals,
          peerCounselors: totalPeerCounselors,
        },
        bookings: {
          total: totalBookings,
          pending: pendingBookings,
          confirmed: confirmedBookings,
          completed: completedBookings,
          cancelled: cancelledBookings,
          completionRate:
            totalBookings > 0 ? ((completedBookings / totalBookings) * 100).toFixed(1) : 0,
        },
        psn: {
          totalApplications: totalPSNApplications,
          pending: pendingApplications,
          accepted: acceptedApplications,
          totalFellows: totalPSNFellows,
        },
        blog: {
          totalPosts: totalBlogPosts,
          published: publishedPosts,
          totalViews: totalBlogViews._sum.views || 0,
        },
        echo: {
          total: totalEchoes,
          moderated: moderatedEchoes,
          crisis: crisisEchoes,
          flagged: flaggedEchoes,
        },
        survey: {
          total: totalSurveys,
          withDiagnosis: null,
          diagnosisRate: null,
        },
      },
      recentActivity: {
        users: recentUsers,
        bookings: recentBookings,
      },
      trends: {
        userGrowth,
        bookingGrowth,
      },
    };
    const actor = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true },
    });
    if (actor?.role === 'SUPERADMIN') return result;
    const { overview: _overview, recentActivity: _activity, trends: _trends, ...basic } = result;
    return basic;
  }

  // ============================================
  // USER MANAGEMENT
  // ============================================

  async getAllUsers(adminId: string, query: GetUsersQueryDto) {
    const {
      role,
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      startDate,
      endDate,
    } = query;

    const where: Prisma.UserWhereInput = {};

    if (role) where.role = role;
    if (status) where.status = status;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          pseudonymousId: true,
          name: true,
          username: true,
          email: true,
          avatar: true,
          role: true,
          status: true,
          isPeerCounselor: true,
          verifyEmail: true,
          lastLoginDate: true,
          createdAt: true,
          _count: {
            select: {
              bookingsAsUser: true,
              bookingsAsPro: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      total,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getUserDetails(adminId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        survey: { select: { id: true, createdAt: true } },
        bookingsAsUser: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        bookingsAsPro: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        availability: true,
        blogPosts: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            bookingsAsUser: true,
            bookingsAsPro: true,
            blogPosts: true,
            blogComments: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.auditLog.create({
      data: {
        userId: adminId,
        action: 'user.details.read',
        resourceType: 'User',
        resourceId: userId,
      },
    });
    return publicUser(user);
  }

  async updateUserStatus(adminId: string, userId: string, dto: UpdateUserStatusDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const actor = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true },
    });
    if (['ADMIN', 'SUPERADMIN'].includes(user.role) && actor?.role !== 'SUPERADMIN')
      throw new ForbiddenException('Only a superadmin can manage administrators');

    // Prevent admin from suspending themselves
    if (userId === adminId && dto.status !== 'Active') {
      throw new BadRequestException('Cannot suspend your own account');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status },
    });

    await this.email.sendEmail(
      user.email,
      'Your Soro account access has changed',
      '<p>An administrator updated your account status. Sign in to Soro or contact support if this was unexpected.</p>',
    );
    return {
      message: 'User status updated successfully',
      user: publicUser(updatedUser),
    };
  }

  async updateUserRole(adminId: string, userId: string, dto: UpdateUserRoleDto) {
    const actor = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true },
    });
    if (actor?.role !== 'SUPERADMIN')
      throw new ForbiddenException('Only a superadmin can change roles');
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent admin from changing their own role
    if (userId === adminId) {
      throw new BadRequestException('Cannot change your own role');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role },
    });

    await this.email.sendEmail(
      user.email,
      'Your Soro account access has changed',
      '<p>An administrator updated your account role. Sign in to Soro or contact support if this was unexpected.</p>',
    );
    return {
      message: 'User role updated successfully',
      user: publicUser(updatedUser),
    };
  }

  async deleteUser(adminId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const actor = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true },
    });
    if (['ADMIN', 'SUPERADMIN'].includes(user.role) && actor?.role !== 'SUPERADMIN')
      throw new ForbiddenException('Only a superadmin can manage administrators');

    // Prevent admin from deleting themselves
    if (userId === adminId) {
      throw new BadRequestException('Cannot delete your own account');
    }

    // Check if user has active bookings
    const activeBookings = await this.prisma.booking.count({
      where: {
        OR: [
          { userPseudonymousId: user.pseudonymousId },
          { counselorPseudonymousId: user.pseudonymousId },
        ],
        status: { in: ['Pending', 'Confirmed', 'Rescheduled'] },
      },
    });

    if (activeBookings > 0) {
      throw new BadRequestException(
        'Cannot delete user with active bookings. Cancel or complete bookings first.',
      );
    }

    await this.account.remove(userId, adminId);

    return {
      message: 'User deleted successfully',
    };
  }

  // ============================================
  // BOOKING MANAGEMENT
  // ============================================

  async getAllBookings(adminId: string, query: GetBookingsQueryDto) {
    const { status, userId, professionalId, page = 1, limit = 20, startDate, endDate } = query;

    const where: Prisma.BookingWhereInput = {};

    if (status) where.status = status;
    if (userId) where.user = { id: userId };
    if (professionalId) where.professional = { id: professionalId };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              pseudonymousId: true,
            },
          },
          professional: {
            select: {
              id: true,
              name: true,
              email: true,
              pseudonymousId: true,
              isPeerCounselor: true,
            },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      bookings,
      total,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async updateBookingStatus(adminId: string, bookingId: string, dto: UpdateBookingStatusDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: { select: { email: true } }, professional: { select: { email: true } } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const transitions: Record<string, string[]> = {
      Pending: ['Cancelled'],
      Confirmed: ['Completed', 'Cancelled'],
      Rescheduled: ['Cancelled'],
      Completed: [],
      Cancelled: [],
    };
    if (!transitions[booking.status].includes(dto.status))
      throw new BadRequestException('Use the professional booking workflow for this transition');
    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId, status: booking.status },
      data: {
        status: dto.status,
        ...(dto.cancellationReason && {
          cancellationReason: dto.cancellationReason,
        }),
      },
    });

    await Promise.all(
      [booking.user.email, booking.professional.email].map((to) =>
        this.email.sendEmail(
          to,
          'Your Soro booking was updated',
          '<p>An administrator updated your booking. Sign in to Soro to view its current status.</p>',
        ),
      ),
    );
    return {
      message: 'Booking status updated successfully',
      booking: updatedBooking,
    };
  }

  // ============================================
  // SYSTEM ANALYTICS
  // ============================================

  async getSystemAnalytics(_adminId: string) {
    const databaseSize = await this.prisma.$queryRaw<
      { bytes: bigint }[]
    >`SELECT pg_database_size(current_database()) AS bytes`;
    const dbStats = {
      totalRecords: await this.getTotalRecords(),
      storageBytes: Number(databaseSize[0]?.bytes || 0),
    };
    // User engagement metrics
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [activeUsersLast30Days, bookingsLast30Days, echoesLast30Days] = await Promise.all([
      this.prisma.user.count({
        where: {
          lastLoginDate: { gte: thirtyDaysAgo },
        },
      }),
      this.prisma.booking.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
      this.prisma.echo.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);

    return {
      platformHealth: {
        totalApiCalls: null,
        errorRate: null,
        averageResponseTime: null,
        uptimeSeconds: Math.floor(process.uptime()),
      },
      database: dbStats,
      engagement: {
        activeUsersLast30Days,
        bookingsLast30Days,
        echoesLast30Days,
        averageSessionDuration: null, // Would come from analytics
      },
    };
  }

  private async getTotalRecords() {
    const [users, bookings, echoes, blogs, surveys] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.booking.count(),
      this.prisma.echo.count(),
      this.prisma.blogPost.count(),
      this.prisma.survey.count(),
    ]);

    return users + bookings + echoes + blogs + surveys;
  }

  // ============================================
  // CONTENT MODERATION
  // ============================================

  async getContentModerationQueue(adminId: string, q = { page: 1, limit: 20 }) {
    const where: Prisma.EchoWhereInput = {
      isArchived: false,
      OR: [{ moderated: false }, { reports: { some: { status: 'Pending' } } }],
    };
    await this.prisma.auditLog.create({
      data: { userId: adminId, action: 'moderation.queue.read', resourceType: 'Echo' },
    });
    const [flaggedEchoes, pendingComments, count, commentsCount, reportedContent] =
      await Promise.all([
        this.prisma.echo.findMany({
          where,
          orderBy: [{ reportCount: 'desc' }, { createdAt: 'desc' }],
          take: q.limit,
          skip: (q.page - 1) * q.limit,
          select: {
            id: true,
            content: true,
            authorName: true,
            room: true,
            circleId: true,
            createdAt: true,
            moderated: true,
            crisisFlag: true,
            reportCount: true,
            reports: {
              where: { status: 'Pending' },
              take: 20,
              select: { reason: true, createdAt: true },
            },
          },
        }),
        this.prisma.blogComment.findMany({
          where: { approved: false },
          take: q.limit,
          skip: (q.page - 1) * q.limit,
          orderBy: { createdAt: 'desc' },
          include: { postRel: { select: { title: true } }, authorRel: { select: { name: true } } },
        }),
        this.prisma.echo.count({ where }),
        this.prisma.blogComment.count({ where: { approved: false } }),
        this.prisma.echo.count({ where: { reports: { some: { status: 'Pending' } } } }),
      ]);
    return {
      flaggedEchoes: { items: flaggedEchoes, count },
      pendingComments: { items: pendingComments, count: commentsCount },
      totalReported: reportedContent,
      pagination: q,
    };
  }
}
