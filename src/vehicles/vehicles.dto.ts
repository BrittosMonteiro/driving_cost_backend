import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const POWERTRAINS = [
  'FLEX',
  'GASOLINE',
  'ETHANOL',
  'DIESEL',
  'CNG',
  'HYBRID',
  'ELECTRIC',
] as const;

const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

/** Nos campos opcionais, `null` apaga o valor e a ausência mantém o atual. */
export class VehicleDto {
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  brand!: string;

  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  model!: string;

  @IsIn(POWERTRAINS)
  powertrain!: (typeof POWERTRAINS)[number];

  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nickname?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number | null;

  /** km por litro, m³ (GNV) ou kWh (elétrico). */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0.1)
  @Max(999.9)
  averageConsumption?: number | null;
}
