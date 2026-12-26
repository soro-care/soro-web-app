import { AccountDataService, EXPORT_SECTIONS } from '../../common/account-data.service';
import { PaginationDto } from '../../common/pagination.dto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser } from '../auth/decorators';
import { JwtAuthGuard } from '../auth/guards';
import { UpdateUserDto } from '../users/dto';
import { UsersService } from '../users/users.service';
class DeleteAccountDto {
  @IsString() @MinLength(1) @MaxLength(200) password: string;
}
class EmergencyContactDto {
  @IsString() @MinLength(2) @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(100) relationship?: string;
  @IsString() @Matches(/^\+?[\d\s()-]{7,25}$/) phone: string;
  @IsOptional() @IsEmail() email?: string;
  @IsBoolean() canBeContacted: boolean;
}
@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly account: AccountDataService,
    private readonly users: UsersService,
    private readonly prisma: PrismaService,
  ) {}
  @Get('export/sections') sections() {
    return { sections: EXPORT_SECTIONS };
  }
  @Get('export/:section') export(
    @CurrentUser('id') id: string,
    @Param('section') section: string,
    @Query() q: PaginationDto,
  ) {
    return this.account.export(id, section, q);
  }
  @Delete('account') async deleteAccount(
    @CurrentUser('id') id: string,
    @Body() dto: DeleteAccountDto,
  ) {
    await this.account.verifyPassword(id, dto.password);
    return this.account.remove(id, id);
  }
  @Get() get(@CurrentUser('id') id: string) {
    return this.users.getUserById(id);
  }
  @Put() async update(@CurrentUser('id') id: string, @Body() data: UpdateUserDto) {
    await this.users.updateUser(id, data);
    return this.users.getUserById(id);
  }
  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, done) =>
        done(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
    }),
  )
  async avatar(@CurrentUser('id') id: string, @UploadedFile() file: Express.Multer.File) {
    const result = await this.users.uploadAvatar(id, file);
    return { avatarUrl: result.data.avatar };
  }
  @Get('emergency-contacts') contacts(@CurrentUser('id') id: string) {
    return this.prisma.emergencyContact.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
  @Post('emergency-contacts') async add(
    @CurrentUser('id') id: string,
    @Body() data: EmergencyContactDto,
  ) {
    if ((await this.prisma.emergencyContact.count({ where: { userId: id } })) >= 20)
      throw new BadRequestException('Maximum 20 emergency contacts');
    return this.prisma.emergencyContact.create({
      data: { ...data, userId: id, consentGivenAt: new Date() },
    });
  }
  @Delete('emergency-contacts/:id') async remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    const result = await this.prisma.emergencyContact.deleteMany({ where: { id, userId } });
    if (!result.count) throw new NotFoundException('Contact not found');
    return { message: 'Contact deleted' };
  }
}
