import { AccountDataService } from './account-data.service';
import { Global, Module } from '@nestjs/common';
import { EncryptionService } from './encryption.service';
@Global()
@Module({
  providers: [EncryptionService, AccountDataService],
  exports: [EncryptionService, AccountDataService],
})
export class CommonModule {}
