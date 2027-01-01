import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthRateLimitGuard } from '../rate-limit/auth-rate-limit.guard';
import { clearAuthCookie, setAuthCookie } from './auth.cookie';
import { AuthService } from './auth.service';
import { AuthenticateDto } from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @UseGuards(AuthRateLimitGuard)
  @Throttle({ account: { limit: 10, ttl: 60_000 } })
  @Post()
  async authenticate(
    @Body() dto: AuthenticateDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user } = await this.authService.authenticateUser(dto);
    setAuthCookie(res, accessToken);
    return { data: user };
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    clearAuthCookie(res);
  }
}
