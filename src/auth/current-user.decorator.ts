import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Atalho para pegar req.user (preenchido pelo JwtStrategy.validate).
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user,
);
