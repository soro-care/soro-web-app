import { CommunityController } from './community.controller';
import { OperationsController } from './operations.controller';
import { SupportController } from './support.controller';
// src/modules/admin/admin.module.ts

import { Global, Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Global()
@Module({
  controllers: [CommunityController, AdminController, SupportController, OperationsController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
