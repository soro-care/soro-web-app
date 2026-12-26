// src/modules/blog/blog.module.ts

import { EditorController } from './editor.controller';
import { Global, Module } from '@nestjs/common';
import { BlogController } from './blog.controller';
import { BlogService } from './blog.service';
import { UsersModule } from '../users/users.module';

@Global()
@Module({
  imports: [UsersModule],
  controllers: [BlogController, EditorController],
  providers: [BlogService],
  exports: [BlogService],
})
export class BlogModule {}
