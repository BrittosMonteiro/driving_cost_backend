import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfirmResetDto } from './confirm-reset.dto';
import { RecoverPasswordService } from './recover-password.service';
import { Throttle } from '@nestjs/throttler';
import { AuthRateLimitGuard } from '../rate-limit/auth-rate-limit.guard';
import { RequestResetDto } from './request-rest.dto';

@Controller('recover-password')
@UseGuards(AuthRateLimitGuard)
export class RecoverPasswordController {
  constructor(private readonly service: RecoverPasswordService) {}

  @Throttle({ account: { limit: 5, ttl: 60_000 } })
  @Post('request')
  async request(@Body() dto: RequestResetDto) {
    return await this.service.requestReset(dto.email);
  }

  @Throttle({ account: { limit: 10, ttl: 60_000 } })
  @Post('set-new-password')
  async confirm(@Body() dto: ConfirmResetDto) {
    return await this.service.confirmReset(dto);
  }
}
