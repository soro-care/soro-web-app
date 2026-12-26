import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  RegisterProfessionalDto,
  ResetPasswordDto,
  VerifyOtpDto,
  VerifyResetOtpDto,
} from './dto';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const emailAddress = (value: string) => value.trim().toLowerCase();
const publicUser = {
  id: true,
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
  bio: true,
  qualifications: true,
  yearsOfExperience: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;
function registrationData(value: Prisma.JsonValue) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    typeof value.name !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.passwordHash !== 'string'
  )
    throw new BadRequestException('Please restart registration.');
  return { name: value.name, email: value.email, passwordHash: value.passwordHash };
}
interface TokenPayload {
  userId: string;
  role?: UserRole;
  purpose?: string;
  credentialVersion?: string;
}
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = emailAddress(dto.email);
    if (await this.prisma.user.findUnique({ where: { email } }))
      throw new ConflictException('Email already registered');
    const otp = randomInt(1000, 10000).toString();
    const userData = {
      name: dto.name.trim(),
      email,
      passwordHash: await bcrypt.hash(dto.password, 12),
    };
    const data = { otp: digest(otp), expiry: new Date(Date.now() + 600000), attempts: 0, userData };
    await this.prisma.oTP.upsert({ where: { email }, create: { email, ...data }, update: data });
    if (
      !(await this.emailService.sendEmail(
        email,
        'Your Soro verification code',
        this.emailService.otpTemplate(userData.name, otp),
      ))
    )
      throw new ServiceUnavailableException(
        'Verification email could not be sent. Please try resending the code.',
      );
    return { message: 'OTP sent to your email', nextStep: 'verify-otp' };
  }
  async verifyOtp(dto: VerifyOtpDto) {
    const email = emailAddress(dto.email);
    const record = await this.prisma.oTP.findUnique({ where: { email } });
    if (!record || record.expiry <= new Date() || record.attempts >= 5)
      throw new BadRequestException('OTP expired or invalid. Please request a new one.');
    if (record.otp !== digest(dto.otp)) {
      await this.prisma.oTP.updateMany({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }
    const data = registrationData(record.userData);
    const user = await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.oTP.deleteMany({
        where: { id: record.id, otp: record.otp, expiry: { gt: new Date() }, attempts: { lt: 5 } },
      });
      if (!consumed.count) throw new BadRequestException('OTP already used or expired');
      return tx.user.create({
        data: {
          name: data.name,
          email,
          password: data.passwordHash,
          username: this.username(data.name),
          verifyEmail: true,
          consentGivenAt: new Date(),
        },
        select: publicUser,
      });
    });
    await this.emailService.sendEmail(
      email,
      'Welcome to Soro',
      this.emailService.welcomeTemplate(user.name),
    );
    return { message: 'Account created successfully', data: user };
  }
  async resendOtp(value: string) {
    const email = emailAddress(value);
    const record = await this.prisma.oTP.findUnique({ where: { email } });
    if (!record) throw new NotFoundException('No pending registration found');
    const data = registrationData(record.userData);
    const otp = randomInt(1000, 10000).toString();
    await this.prisma.oTP.update({
      where: { email },
      data: { otp: digest(otp), expiry: new Date(Date.now() + 600000), attempts: 0 },
    });
    if (
      !(await this.emailService.sendEmail(
        email,
        'Your new Soro verification code',
        this.emailService.otpTemplate(data.name, otp),
      ))
    )
      throw new ServiceUnavailableException(
        'Email delivery is unavailable. Please try again later.',
      );
    return { message: 'New OTP sent to your email' };
  }
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: emailAddress(dto.email) } });
    if (
      !user ||
      user.status !== 'Active' ||
      !user.verifyEmail ||
      !(await bcrypt.compare(dto.password, user.password))
    )
      throw new UnauthorizedException('Invalid credentials or inactive account');
    const tokens = this.tokens(user.id, user.role);
    const profile = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginDate: new Date(), refreshToken: digest(tokens.refreshToken) },
      select: publicUser,
    });
    return { message: 'Login successful', data: { user: profile, ...tokens } };
  }
  async logout(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { refreshToken: null } });
  }
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: publicUser });
    if (!user) throw new NotFoundException('User not found');
    return { message: 'Profile retrieved successfully', data: user };
  }
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.password)))
      throw new BadRequestException('Current password is incorrect');
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: await bcrypt.hash(dto.newPassword, 12), refreshToken: null },
    });
    return { message: 'Password updated successfully', success: true };
  }
  async forgotPassword(dto: ForgotPasswordDto) {
    const message = "If this email exists, we've sent a password reset code";
    const user = await this.prisma.user.findUnique({ where: { email: emailAddress(dto.email) } });
    if (!user) return { message };
    const otp = randomInt(100000, 1000000).toString();
    await this.prisma.user.update({
      where: { id: user.id },
      data: { forgotPasswordOtp: digest(otp), forgotPasswordExpiry: new Date(Date.now() + 600000) },
    });
    await this.emailService.sendEmail(
      user.email,
      'Your Soro password reset code',
      this.emailService.passwordResetTemplate(user.name, otp),
    );
    return { message };
  }
  async verifyResetOtp(dto: VerifyResetOtpDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        email: emailAddress(dto.email),
        forgotPasswordOtp: digest(dto.otp),
        forgotPasswordExpiry: { gt: new Date() },
      },
    });
    if (!user) throw new BadRequestException('Invalid or expired OTP');
    const consumed = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        forgotPasswordOtp: digest(dto.otp),
        forgotPasswordExpiry: { gt: new Date() },
      },
      data: { forgotPasswordOtp: null, forgotPasswordExpiry: null },
    });
    if (!consumed.count) throw new BadRequestException('OTP already used');
    const tempToken = this.jwtService.sign(
      { userId: user.id, purpose: 'password_reset', credentialVersion: digest(user.password) },
      { expiresIn: '15m' },
    );
    return { message: 'OTP verified successfully', tempToken };
  }
  async resetPassword(dto: ResetPasswordDto) {
    let payload: TokenPayload;
    try {
      payload = this.jwtService.verify<TokenPayload>(dto.tempToken, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (payload.purpose !== 'password_reset' || typeof payload.userId !== 'string')
      throw new UnauthorizedException('Invalid reset token');
    if (dto.newPassword !== dto.confirmPassword)
      throw new BadRequestException('Passwords do not match');
    const user = await this.prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || payload.credentialVersion !== digest(user.password))
      throw new UnauthorizedException('Reset token already used');
    const updated = await this.prisma.user.updateMany({
      where: { id: user.id, password: user.password },
      data: { password: await bcrypt.hash(dto.newPassword, 12), refreshToken: null },
    });
    if (!updated.count) throw new UnauthorizedException('Reset token already used');
    await this.emailService.sendEmail(
      user.email,
      'Your Soro password has been reset',
      this.emailService.passwordResetConfirmationTemplate(user.name),
    );
    return { message: 'Password updated successfully' };
  }
  async registerProfessional(dto: RegisterProfessionalDto) {
    const email = emailAddress(dto.email);
    if (await this.prisma.user.findUnique({ where: { email } }))
      throw new ConflictException('Email already registered');
    if (!(await this.prisma.preAuthorization.findUnique({ where: { email } })))
      throw new UnauthorizedException('Get authorization from an admin first');
    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        password: await bcrypt.hash(dto.password, 12),
        username: this.username(dto.name),
        role: 'PROFESSIONAL',
        isPeerCounselor: dto.isPeerCounselor || false,
        counselorId: dto.isPeerCounselor ? `SORO-${randomUUID()}` : null,
        specialization: dto.specialization,
        qualifications: dto.qualifications || [],
        bio: dto.bio,
        yearsOfExperience: dto.yearsOfExperience,
        consentGivenAt: new Date(),
        verifyEmail: true,
      },
      select: publicUser,
    });
    await this.emailService.sendEmail(
      email,
      'Welcome to Soro',
      this.emailService.professionalWelcomeTemplate({
        name: user.name,
        isPeerCounselor: user.isPeerCounselor,
        counselorId: user.counselorId ?? undefined,
      }),
    );
    return { message: 'Professional registered successfully', data: user };
  }
  async refreshToken(token: string) {
    try {
      const payload = this.jwtService.verify<TokenPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        algorithms: ['HS256'],
      });
      if (typeof payload.userId !== 'string' || (payload.purpose && payload.purpose !== 'refresh'))
        throw new Error();
      const user = await this.prisma.user.findUnique({ where: { id: payload.userId } });
      if (!user || user.status !== 'Active' || user.refreshToken !== digest(token))
        throw new Error();
      return {
        message: 'Token refreshed successfully',
        accessToken: this.jwtService.sign(
          { userId: user.id, role: user.role, purpose: 'access' },
          { expiresIn: '15m' },
        ),
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
  private tokens(userId: string, role: UserRole) {
    return {
      accessToken: this.jwtService.sign({ userId, role, purpose: 'access' }, { expiresIn: '15m' }),
      refreshToken: this.jwtService.sign(
        { userId, role, purpose: 'refresh' },
        {
          secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
          expiresIn: '7d',
          jwtid: randomUUID(),
        },
      ),
    };
  }
  private username(name: string) {
    return `${name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12)}_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
}
