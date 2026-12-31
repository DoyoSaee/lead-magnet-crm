import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * 로그인 시도를 이메일별로 제한한다.
 * 접속 주소는 방문자가 헤더로 꾸밀 수 있어 기준으로 쓰지 않는다.
 */
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Request): Promise<string> {
    const { email } = (request.body ?? {}) as { email?: unknown };
    return Promise.resolve(
      typeof email === 'string' ? email.toLowerCase() : '',
    );
  }
}
