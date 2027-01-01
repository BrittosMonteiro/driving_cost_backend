import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { IsCalendarDate, IsNotBefore, MAX_INT } from '../common/validators';

const MAX_ODOMETER = 9_999_999;

// O término vem do formulário sem segundos; o início, com. Compara por minuto.
const toMinute = (value: unknown) =>
  Math.floor(new Date(value as string).getTime() / 60_000);

const WITH_TIMEZONE = /(Z|[+-]\d{2}:\d{2})$/;
const TIMEZONE_MESSAGE =
  'A data deve estar em ISO-8601 com fuso horário (ex.: 2026-10-31T22:30:00.000Z)';

export class DrivingSessionDto {
  @IsInt()
  @Min(0)
  @Max(MAX_ODOMETER)
  initialOdometer!: number;

  @IsInt()
  @Min(0)
  @Max(MAX_ODOMETER)
  @IsNotBefore(
    'initialOdometer',
    'O odômetro final não pode ser menor que o inicial',
  )
  finalOdometer!: number;

  @IsISO8601()
  @Matches(WITH_TIMEZONE, { message: TIMEZONE_MESSAGE })
  startedAt!: string;

  @IsISO8601()
  @Matches(WITH_TIMEZONE, { message: TIMEZONE_MESSAGE })
  @IsNotBefore('startedAt', 'O término não pode ser antes do início', toMinute)
  finishedAt!: string;

  /** Em centavos. */
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  total!: number;
}

export enum SessionPeriod {
  ALL = 'all',
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
}

export class ListSessionsQueryDto {
  @IsOptional()
  @IsEnum(SessionPeriod)
  period?: SessionPeriod;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @IsCalendarDate()
  selectedDate!: string;
}
