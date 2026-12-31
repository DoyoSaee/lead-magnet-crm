import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import { SESSION_COOKIE, SESSION_TTL_MS } from './auth.constants';
import { LoginDto, OperatorDto } from './auth.dto';
import type { AuthenticatedRequest } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginThrottlerGuard } from './login-throttler.guard';
import { Public } from './public.decorator';

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.APP_ORIGIN?.startsWith('https://'),
  path: '/',
});

@ApiTags('인증')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(LoginThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: '로그인',
    description:
      '성공하면 session 쿠키를 설정한다. 이메일마다 1분에 10번까지 시도할 수 있다.',
  })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiOkResponse({ description: '성공', type: OperatorDto })
  @ApiUnauthorizedResponse({ description: '이메일 또는 비밀번호가 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiTooManyRequestsResponse({ description: '시도 횟수 초과' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<OperatorDto> {
    const { token, operator } = await this.auth.login(dto.email, dto.password);
    response.cookie(SESSION_COOKIE, token, {
      ...cookieOptions(),
      maxAge: SESSION_TTL_MS,
    });
    return operator;
  }

  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth()
  @ApiOperation({ summary: '로그아웃' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNoContentResponse({ description: '성공' })
  @ApiUnauthorizedResponse({ description: '로그인하지 않음' })
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(request.cookies[SESSION_COOKIE] as string);
    response.clearCookie(SESSION_COOKIE, cookieOptions());
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOperation({ summary: '내 정보 조회' })
  @ApiOkResponse({ description: '성공', type: OperatorDto })
  @ApiUnauthorizedResponse({ description: '로그인하지 않음' })
  me(@Req() request: AuthenticatedRequest): OperatorDto {
    return request.operator;
  }
}
