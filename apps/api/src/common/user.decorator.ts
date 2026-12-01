import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Returns the authenticated user's id (JWT `sub`). */
export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  return ctx.switchToHttp().getRequest().user.sub;
});
