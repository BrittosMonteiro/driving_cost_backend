import { Module } from '@nestjs/common';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { AuthModule } from '../auth/auth.module';
import { RateLimitModule } from '../rate-limit/rate-limit.module';

@Module({
  imports: [AuthModule, RateLimitModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
