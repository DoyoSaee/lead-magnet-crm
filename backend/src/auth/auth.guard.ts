import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { SESSION_COOKIE } from './auth.constants';
import type { OperatorDto } from './auth.dto';
import { AuthService } from './auth.service';
import { IS_PUBLIC } from './public.decorator';

export type AuthenticatedRequest = Request & { operator: OperatorDto };

/** 모든 API에 적용한다. @Public()을 붙인 API만 로그인 없이 통과한다. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token: unknown = request.cookies?.[SESSION_COOKIE];
    const operator =
      typeof token === 'string' ? await this.auth.findOperator(token) : null;
    if (!operator) throw new UnauthorizedException('로그인이 필요합니다.');
    request.operator = operator;
    return true;
  }
}
