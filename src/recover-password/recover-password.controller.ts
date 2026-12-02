import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ConfirmResetDto } from './confirm-reset.dto';
import { RecoverPasswordService } from './recover-password.service';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { RequestResetDto } from './request-rest.dto';

@Controller('recover-password')
// @UseGuards(ThrottlerGuard)
export class RecoverPasswordController {
  constructor(private readonly service: RecoverPasswordService) {}

  // 5 pedidos por minuto por IP
  // @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('request')
  async request(@Body() dto: RequestResetDto) {
    return await this.service.requestReset(dto.email);
  }

  // @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('set-new-password')
  async confirm(@Body() dto: ConfirmResetDto) {
    return await this.service.confirmReset(dto);
  }
}
