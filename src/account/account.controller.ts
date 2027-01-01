import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AccountService } from './account.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { ChangePasswordDto, UpdateAccountDto } from './dto/update-account.dto';
import { setAuthCookie } from '../auth/auth.cookie';
import type { Response } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthRateLimitGuard } from '../rate-limit/auth-rate-limit.guard';

@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @UseGuards(AuthRateLimitGuard)
  @Post()
  async create(
    @Body() dto: CreateAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user } = await this.accountService.create(dto);
    setAuthCookie(res, accessToken);
    return { user };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: { id: string }) {
    return await this.accountService.getById(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('data')
  async update(
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateAccountDto,
  ) {
    return await this.accountService.update(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('password')
  async changePassword(
    @CurrentUser() user: { id: string },
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user: updated } =
      await this.accountService.changePassword(user.id, dto);
    // Os outros dispositivos caem; este continua com um token novo.
    setAuthCookie(res, accessToken);
    return updated;
  }
}
