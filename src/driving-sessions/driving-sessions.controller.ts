import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { DrivingSessionsService } from './driving-sessions.service';
import {
  DrivingSessionDto,
  ListSessionsQueryDto,
} from './driving-sessions.dto';

@Controller('driving-sessions')
export class DrivingSessionsController {
  constructor(
    private readonly drivingSessionsService: DrivingSessionsService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(
    @Body()
    {
      finalOdometer,
      finishedAt,
      initialOdometer,
      startedAt,
      total,
    }: DrivingSessionDto,
    @CurrentUser() user: { id: string },
  ) {
    return await this.drivingSessionsService.create(user.id, {
      finalOdometer,
      finishedAt,
      initialOdometer,
      startedAt,
      total,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getSessionsList(
    @CurrentUser() user: { id: string },
    @Query() { selectedDate, limit, page, period }: ListSessionsQueryDto,
  ) {
    return this.drivingSessionsService.getSessionsList(user.id, {
      selectedDate,
      period,
      page,
      limit,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('byId/:id')
  async getSessionById(
    @CurrentUser() user: { id: string },
    @Param('id') sessionId: string,
  ) {
    return this.drivingSessionsService.getSessionById(user.id, sessionId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async update(
    @CurrentUser() user: { id: string },
    @Param('id') sessionId: string,
    @Body() dto: DrivingSessionDto,
  ) {
    return this.drivingSessionsService.updateSession(user.id, sessionId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async delete(
    @CurrentUser() user: { id: string },
    @Param('id') sessionId: string,
  ) {
    return this.drivingSessionsService.deleteSession(user.id, sessionId);
  }
}
