import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';

// Cabeçalho em que a hospedagem grava o IP de quem chamou (no Render,
// cf-connecting-ip). Só use um que ela sobrescreva: se o cliente puder enviá-lo,
// consegue forjar o IP. Sem a variável, vale o IP da conexão.
const ipOf = (req: Record<string, any>) => {
  const request = req as Request;
  const header = process.env.CLIENT_IP_HEADER;
  return (header && request.get(header)) || request.ip || 'unknown';
};

// Roda antes da validação: o e-mail ainda pode ser qualquer coisa.
const emailOf = (req: Record<string, any>) => {
  const body = (req as Request).body as { email?: unknown } | undefined;
  return typeof body?.email === 'string' ? body.email.toLowerCase() : '';
};

@Module({
  imports: [
    ThrottlerModule.forRoot([
      // Um IP tentando muitas contas.
      { name: 'ip', ttl: 60_000, limit: 60, getTracker: ipOf },
      // Um IP insistindo na mesma conta; cada rota ajusta com @Throttle.
      {
        name: 'account',
        ttl: 60_000,
        limit: 10,
        getTracker: (req) => `${ipOf(req)}|${emailOf(req)}`,
      },
    ]),
  ],
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
