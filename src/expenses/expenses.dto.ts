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
import { IsCalendarDate, MAX_INT } from '../common/validators';
import { SessionPeriod } from '../driving-sessions/driving-sessions.dto';
import { Type } from 'class-transformer';

const MAX_INSTALLMENTS = 24; // o mesmo limite do formulário

const WITH_TIMEZONE = /(Z|[+-]\d{2}:\d{2})$/;
const TIMEZONE_MESSAGE =
  'A data deve estar em ISO-8601 com fuso horário (ex.: 2026-10-31T22:30:00.000Z)';

/** Na edição, vale só para a parcela escolhida; o parcelamento não muda. */
export class UpdateExpenseDto {
  @IsString()
  category!: string;

  /** Em centavos. */
  @IsInt()
  @Min(1)
  @Max(MAX_INT)
  amount!: number;

  @IsString()
  @IsOptional()
  description?: string;

  @IsISO8601()
  @Matches(WITH_TIMEZONE, { message: TIMEZONE_MESSAGE })
  createdAt!: string;
}

export class ExpensesDto extends UpdateExpenseDto {
  @IsInt()
  @Min(1)
  @Max(MAX_INSTALLMENTS)
  installments!: number;
}

export class ListQueryDto {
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
