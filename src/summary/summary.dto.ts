import { IsEnum, IsOptional } from 'class-validator';
import { IsCalendarDate } from '../common/validators';
import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';

export class SummaryQueryDto {
  @IsOptional()
  @IsEnum(SessionPeriod)
  period: SessionPeriod = SessionPeriod.ALL;

  @IsCalendarDate()
  date!: string;
}
