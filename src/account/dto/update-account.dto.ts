import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { MAX_INT } from '../../common/validators';

export class UpdateAccountDto {
  @IsString()
  name!: string;

  @IsString()
  surname!: string;

  @IsEmail()
  email!: string;

  /** 0 = domingo ... 6 = sábado */
  @IsInt()
  @Min(0)
  @Max(6)
  preferredWeekdayStart!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  targetPerKilometer!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  targetKilometersPerDay!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(7)
  workingDaysPerWeek!: number;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(8)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72) // limite do bcrypt
  newPassword!: string;
}
