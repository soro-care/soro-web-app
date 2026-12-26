import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  Post,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from '../users/cloudinary.service';
import { JwtAuthGuard, AdminGuard } from '../auth/guards';
import { PrismaService } from '../../prisma/prisma.service';
import { BlogService } from './blog.service';
import { GetBlogPostsQueryDto } from './dto';
@Controller('admin/posts')
@UseGuards(JwtAuthGuard, AdminGuard)
export class EditorController {
  constructor(
    private readonly blog: BlogService,
    private readonly db: PrismaService,
    private readonly images: CloudinaryService,
  ) {}
  @Post('image')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    const image = await this.images.uploadImage(file, 'soro-drops');
    return { url: image.secure_url };
  }
  @Get() list(@Query() query: GetBlogPostsQueryDto) {
    return this.blog.getAllBlogPosts(query, true);
  }
  @Get(':id') async get(@Param('id') id: string) {
    const post = await this.db.blogPost.findUnique({
      where: { id },
      include: { categories: true },
    });
    if (!post) throw new NotFoundException('Drop not found');
    return post;
  }
}
