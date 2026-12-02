import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ConfirmResetDto {
  @IsEmail()
  email!: string;

  @Matches(/^\d{6}$/, { message: 'O código deve ter 6 dígitos' })
  code!: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter pelo menos 12 caracteres' })
  @MaxLength(72) // limite do bcrypt: acima disso o final da senha é ignorado
  newPassword!: string;
}
