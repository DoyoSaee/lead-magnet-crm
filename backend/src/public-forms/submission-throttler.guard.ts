import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/** 같은 방문에서 신청을 반복해서 보내지 못하게 한다. */
@Injectable()
export class SubmissionThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Request): Promise<string> {
    const { visitId } = (request.body ?? {}) as { visitId?: unknown };
    return Promise.resolve(typeof visitId === 'string' ? visitId : '');
  }
}
