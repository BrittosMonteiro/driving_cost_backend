import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Aplicado só nas rotas públicas de autenticação. Limites em rate-limit.module.ts.
@Injectable()
export class AuthRateLimitGuard extends ThrottlerGuard {
  protected throwThrottlingException(): Promise<void> {
    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        error: 'Too Many Requests',
        message: 'Muitas tentativas. Aguarde um minuto e tente novamente.',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
