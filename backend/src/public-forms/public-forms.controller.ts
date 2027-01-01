import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { isUUID } from 'class-validator';
import type { Request, Response } from 'express';
import { Public } from '../auth/public.decorator';
import { sendFormPage } from '../forms/form-page';
import { PublicFormDto, SubmissionDto, VisitDto } from './public-forms.dto';
import { PublicFormsService } from './public-forms.service';
import { SubmissionThrottlerGuard } from './submission-throttler.guard';

const VISITOR_COOKIE = 'visitor';
const VISITOR_TTL_MS = 365 * 24 * 60 * 60 * 1000;

const visitorOf = (request: Request): string | null => {
  const value: unknown = request.cookies?.[VISITOR_COOKIE];
  return isUUID(value) ? (value as string) : null;
};

@Public()
@ApiTags('공개 폼 제출')
@ApiParam({ name: 'slug', description: '배포 링크의 마지막 부분' })
@ApiNotFoundResponse({ description: '배포 링크가 없음' })
@Controller('public/forms/:slug')
export class PublicFormsController {
  constructor(private readonly publicForms: PublicFormsService) {}

  @Get()
  @ApiOperation({ summary: '신청 페이지 정보 조회' })
  @ApiOkResponse({ description: '성공', type: PublicFormDto })
  findOne(@Param('slug') slug: string): Promise<PublicFormDto> {
    return this.publicForms.getInfo(slug);
  }

  @Get('page')
  @ApiOperation({
    summary: '신청 폼 HTML 조회',
    description:
      'sandbox와 CSP로 격리한 문서를 보낸다. 방문으로 세지 않는다. 그사이 페이지가 바뀌어도 방문에 기록한 것과 같은 페이지를 보여주려면 `pageId`를 함께 보낸다.',
  })
  @ApiQuery({
    name: 'pageId',
    description: '보여줄 페이지. 없으면 지금 페이지',
    required: false,
    format: 'uuid',
  })
  @ApiBadRequestResponse({ description: '페이지 ID 형식이 틀림' })
  @ApiProduces('text/html')
  @ApiOkResponse({ description: '성공', schema: { type: 'string' } })
  async page(
    @Param('slug') slug: string,
    @Query('pageId', new ParseUUIDPipe({ optional: true }))
    pageId: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    sendFormPage(response, await this.publicForms.getHtml(slug, pageId));
  }

  @Post('visits')
  @HttpCode(204)
  @ApiOperation({
    summary: '방문 기록 저장',
    description:
      '채널은 배포 링크로 정한다. visitor 쿠키로 같은 방문자를 구분하고, 같은 방문 ID는 한 번만 센다. 한 방문은 한 페이지만 가리키므로, 페이지가 바뀌었으면 새 방문 ID를 보낸다.',
  })
  @ApiNoContentResponse({ description: '성공' })
  @ApiBadRequestResponse({ description: '방문 ID 형식이 틀림' })
  @ApiForbiddenResponse({
    description: '허용되지 않은 출처이거나 모집을 시작하기 전',
  })
  @ApiConflictResponse({
    description: '다른 링크나 방문자, 페이지의 방문 ID이거나 이미 바뀐 페이지',
  })
  @ApiGoneResponse({ description: '모집이 끝남' })
  async recordVisit(
    @Param('slug') slug: string,
    @Body() dto: VisitDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const visitorId = await this.publicForms.recordVisit(
      slug,
      dto,
      visitorOf(request),
    );
    response.cookie(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.APP_ORIGIN?.startsWith('https://'),
      path: '/api/public',
      maxAge: VISITOR_TTL_MS,
    });
  }

  @Post('submissions')
  @HttpCode(204)
  @UseGuards(SubmissionThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: '신청 저장',
    description:
      '연결한 입력칸만 저장한다. 이미 신청한 연락처여도 같은 응답을 보낸다. 방문마다 1분에 10번까지 보낼 수 있다.',
  })
  @ApiNoContentResponse({ description: '성공' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({
    description: '허용되지 않은 출처이거나 모집을 시작하기 전',
  })
  @ApiConflictResponse({ description: '기록한 방문과 맞지 않음' })
  @ApiUnprocessableEntityResponse({ description: '입력값이 올바르지 않음' })
  @ApiTooManyRequestsResponse({ description: '요청 횟수 초과' })
  @ApiGoneResponse({ description: '모집이 끝남' })
  async submit(
    @Param('slug') slug: string,
    @Body() dto: SubmissionDto,
    @Req() request: Request,
  ): Promise<void> {
    await this.publicForms.submit(
      slug,
      dto.visitId,
      visitorOf(request),
      dto.values,
    );
  }
}
