import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AUTH_COOKIE_NAME } from './auth.cookie';

export interface AuthenticatedRequest extends Request {
  user: { id: string; email: string };
}

type TokenPayload = { sub: string; email: string; ver?: number };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, string> | undefined;
    const token = cookies?.[AUTH_COOKIE_NAME];

    if (!token) throw new UnauthorizedException();

    const payload = await this.verify(token);

    // Fora do try: uma falha do banco deve virar 500, não encerrar a sessão.
    const driver = await this.prisma.driver.findUnique({
      where: { id: payload.sub },
      select: { email: true, tokenVersion: true },
    });

    // Tokens emitidos antes de existir `ver` equivalem à versão 0.
    if (!driver || driver.tokenVersion !== (payload.ver ?? 0)) {
      throw new UnauthorizedException();
    }

    request.user = { id: payload.sub, email: driver.email };
    return true;
  }

  private async verify(token: string): Promise<TokenPayload> {
    try {
      return await this.jwtService.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }
  }
}
