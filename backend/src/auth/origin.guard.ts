import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

/** 데이터를 바꾸는 요청은 우리 화면에서 보낸 것만 받는다. */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD'].includes(request.method)) return true;
    if (request.headers.origin !== process.env.APP_ORIGIN) {
      throw new ForbiddenException('이 주소에서는 요청할 수 없어요.');
    }
    return true;
  }
}
