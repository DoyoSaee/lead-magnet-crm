import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** 로그인하지 않아도 쓸 수 있는 API. 붙이지 않으면 로그인이 필요하다. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
