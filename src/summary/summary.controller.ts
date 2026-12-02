import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SummaryService } from './summary.service';
import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';

@Controller('summary')
export class SummaryController {
  constructor(private readonly summaryService: SummaryService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getSummaryData(
    @CurrentUser() user: { id: string },
    @Query() { period }: { period: SessionPeriod },
  ) {
    return await this.summaryService.getSummary(user.id, period);
  }
}
