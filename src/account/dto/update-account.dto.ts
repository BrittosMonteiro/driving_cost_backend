import {
  IsEmail,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateAccountDto {
  @IsString()
  name!: string;

  @IsString()
  surname!: string;

  @IsEmail()
  email!: string;

  @IsNumber()
  preferredWeekdayStart!: number;

  @IsOptional()
  @IsInt()
  targetPerKilometer!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  targetKilometersPerDay!: number;

  @IsOptional()
  @IsInt()
  workingDaysPerWeek!: number;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(8)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
