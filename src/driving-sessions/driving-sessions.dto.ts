import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

const WITH_TIMEZONE = /(Z|[+-]\d{2}:\d{2})$/;
const TIMEZONE_MESSAGE =
  'A data deve estar em ISO-8601 com fuso horário (ex.: 2026-10-31T22:30:00.000Z)';

export class DrivingSessionDto {
  @IsInt()
  @Min(0)
  initialOdometer!: number;

  @IsInt()
  @Min(0)
  finalOdometer!: number;

  @IsISO8601()
  @Matches(WITH_TIMEZONE, { message: TIMEZONE_MESSAGE })
  startedAt!: string;

  @IsISO8601()
  @Matches(WITH_TIMEZONE, { message: TIMEZONE_MESSAGE })
  finishedAt!: string;

  @IsInt()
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

  @IsString()
  selectedDate!: string;
}
