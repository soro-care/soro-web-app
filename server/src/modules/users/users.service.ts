import { Prisma } from '@prisma/client';
import { EncryptionService } from '../../common/encryption.service';
// src/modules/users/users.service.ts

import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  NotImplementedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { CloudinaryService } from './cloudinary.service';
import { ContactFormDto, GetUsersQueryDto, UpdateUserDto, UpdateUsernameDto } from './dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private prisma: PrismaService,
    private encryption: EncryptionService,
    private cloudinaryService: CloudinaryService,
    private emailService: EmailService,
  ) {}

  // ============================================
  // GET USER DETAILS
  // ============================================

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        userId: true,
        pseudonymousId: true,
        name: true,
        email: true,
        username: true,
        avatar: true,
        mobile: true,
        role: true,
        status: true,
        isPeerCounselor: true,
        counselorId: true,
        specialization: true,
        qualifications: true,
        bio: true,
        yearsOfExperience: true,
        verifyEmail: true,
        lastLoginDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // ============================================
  // UPDATE USER
  // ============================================

  async updateUser(userId: string, dto: UpdateUserDto) {
    // If username is being updated, check availability
    if (dto.username) {
      const existingUser = await this.prisma.user.findUnique({
        where: { username: dto.username },
      });

      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException('Username already taken');
      }
    }

    // If email is being updated, check availability
    if (dto.email) {
      const current = await this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true },
      });
      if (dto.email.toLowerCase().trim() !== current.email)
        throw new BadRequestException('Contact support to change your verified email address');
      dto.email = current.email;
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (existingEmail && existingEmail.id !== userId) {
        throw new ConflictException('Email already registered');
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...dto,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        avatar: true,
        mobile: true,
        bio: true,
        specialization: true,
        qualifications: true,
        yearsOfExperience: true,
        updatedAt: true,
      },
    });

    return {
      message: 'User updated successfully',
      data: updatedUser,
    };
  }

  // ============================================
  // UPDATE USERNAME
  // ============================================

  async updateUsername(userId: string, dto: UpdateUsernameDto) {
    // Check if username is taken
    const existingUser = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });

    if (existingUser && existingUser.id !== userId) {
      throw new ConflictException('Username already taken');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        username: dto.username,
      },
      select: {
        id: true,
        username: true,
      },
    });

    return {
      message: 'Username updated successfully',
      data: updatedUser,
    };
  }

  // ============================================
  // UPLOAD AVATAR
  // ============================================

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Get current user
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatar: true },
    });

    if (!user) throw new NotFoundException('User not found');
    // Upload new avatar
    const uploadResult = await this.cloudinaryService.uploadImage(file, 'soro-avatars');

    // Update user
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { avatar: uploadResult.secure_url },
      select: {
        id: true,
        avatar: true,
      },
    });

    // Delete old avatar if exists
    if (user.avatar) {
      try {
        const publicId = this.cloudinaryService.extractPublicId(user.avatar);
        await this.cloudinaryService.deleteImage(publicId);
      } catch (error) {
        // Continue even if deletion fails
        void error; // The replacement is saved; stale asset cleanup can be retried.
      }
    }

    return {
      message: 'Avatar uploaded successfully',
      data: updatedUser,
    };
  }

  // ============================================
  // GET ALL PROFESSIONALS
  // ============================================

  async getAllProfessionals() {
    const professionals = await this.prisma.user.findMany({
      where: {
        role: 'PROFESSIONAL',
        status: 'Active',
      },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        isPeerCounselor: true,
        counselorId: true,
        specialization: true,
        bio: true,
        yearsOfExperience: true,
        qualifications: true,
      },
    });

    // Anonymize peer counselors
    const anonymizedProfessionals = professionals.map((pro) => {
      if (pro.isPeerCounselor) {
        return {
          id: pro.id,
          counselorId: pro.counselorId,
          avatar: pro.avatar || '',
          isPeerCounselor: true,
          specialization: 'Peer Counselor',
          yearsOfExperience: pro.yearsOfExperience,
        };
      }
      return pro;
    });

    return {
      message: 'Professionals retrieved successfully',
      data: anonymizedProfessionals,
    };
  }

  // ============================================
  // GET ALL USERS (ADMIN)
  // ============================================

  async getAllUsers(query: GetUsersQueryDto) {
    const {
      page = 1,
      limit = 10,
      role,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.UserWhereInput = {};

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { userId: { contains: search, mode: 'insensitive' } },
        { counselorId: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Get users and count
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          username: true,
          avatar: true,
          role: true,
          status: true,
          isPeerCounselor: true,
          counselorId: true,
          specialization: true,
          lastLoginDate: true,
          createdAt: true,
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      message: 'Users retrieved successfully',
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ============================================
  // FOLLOW/UNFOLLOW USER (Future Feature)
  // ============================================

  async followUser(userId: string, targetUserId: string) {
    if (userId === targetUserId) {
      throw new BadRequestException("You can't follow yourself");
    }

    // Check if target user exists
    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    // Implement follow logic here when you add followers/following fields to schema

    throw new NotImplementedException('Following users is not enabled');
  }

  // ============================================
  // CONTACT FORM
  // ============================================

  async submitContactForm(dto: ContactFormDto, userId?: string) {
    let name = dto.name;
    let email = dto.email;

    // If authenticated user, get their info
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });

      if (user) {
        name = user.name;
        email = user.email;
      }
    }

    // Validate required fields for non-authenticated users
    if (!userId && (!name || !email)) {
      throw new BadRequestException('Name and email are required');
    }

    if (!name || !email) throw new BadRequestException('Name and email are required');
    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId,
        name,
        email,
        purpose: dto.purpose ?? 'support',
        organization: dto.organization?.trim(),
        encryptedMessage: this.encryption.encrypt(dto.message),
      },
    });
    const notifications = await Promise.allSettled([
      this.emailService.sendEmail(
        (dto.purpose === 'partnership'
          ? process.env.PARTNERSHIP_EMAIL
          : process.env.SUPPORT_EMAIL) ||
          process.env.SUPPORT_EMAIL ||
          'support@sorocare.com',
        `New Soro ${dto.purpose || 'support'} request`,
        `<p>A support request has been saved. Ticket reference: ${ticket.id}. Sign in to review it.</p>`,
      ),
      this.emailService.sendEmail(
        email,
        'We received your message — Soro',
        `<p>Thank you for getting in touch. Your reference is ${ticket.id}.</p><p>Our team will review your message. This inbox is not an emergency service.</p>`,
      ),
    ]);
    if (notifications.some((result) => result.status === 'rejected'))
      this.logger.error(`Could not queue all notifications for support ticket ${ticket.id}`);
    return { message: 'Your support request has been saved', ticketId: ticket.id };
  }
}
