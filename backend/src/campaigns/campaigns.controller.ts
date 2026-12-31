import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { sendFormPage } from '../forms/form-page';
import { SubmittedValuesDto } from '../forms/submitted-values.dto';
import {
  CampaignBasicsDto,
  CampaignDto,
  CampaignSummaryDto,
  TestSubmissionResultDto,
  UpdateClosedDto,
  UpdateMappingDto,
  UpdatePageDto,
} from './campaigns.dto';
import { CampaignsService } from './campaigns.service';

@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: '로그인하지 않음' })
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Post()
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '캠페인 생성',
    description: '등록한 HTML로 신청 폼을 만들고 입력칸을 미리 연결한다.',
  })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiCreatedResponse({ description: '성공', type: CampaignDto })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  create(@Body() dto: CampaignBasicsDto): Promise<CampaignDto> {
    return this.campaigns.create(dto);
  }

  @Get()
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({ summary: '캠페인 목록 조회' })
  @ApiOkResponse({ description: '성공', type: [CampaignSummaryDto] })
  findAll(): Promise<CampaignSummaryDto[]> {
    return this.campaigns.findAll();
  }

  @Get(':id')
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '캠페인 조회',
    description: '배포 링크를 포함한다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CampaignDto> {
    return this.campaigns.findOne(id);
  }

  @Put(':id')
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '캠페인 수정',
    description:
      '이름, 마감일, HTML을 바꾼다. HTML을 바꾸면 입력칸 연결과 테스트 결과를 초기화한다. 배포한 뒤에는 이름과 마감일만 바꿀 수 있다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  @ApiNotFoundResponse({ description: '캠페인이나 HTML이 없음' })
  @ApiConflictResponse({ description: '배포한 뒤에 HTML을 바꾸려고 함' })
  updateBasics(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CampaignBasicsDto,
  ): Promise<CampaignDto> {
    return this.campaigns.updateBasics(id, dto);
  }

  @Put(':id/page')
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '배포한 페이지 교체',
    description:
      '링크, 명단, 성과를 그대로 두고 HTML, 이름, 마감일을 한 번에 바꾼다. 이미 받는 질문과 필수 체크가 그대로고, 새 HTML로 해 본 테스트 신청이 올바를 때만 바뀐다. 새 질문은 비어 있는 이름, 연락처, 이메일이나 추가 항목으로 저장한다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  @ApiNotFoundResponse({ description: '캠페인이나 HTML이 없음' })
  @ApiConflictResponse({ description: '아직 배포하지 않았거나 그사이 바뀜' })
  @ApiUnprocessableEntityResponse({
    description: '이미 받는 질문이 바뀌었거나 테스트 신청이 올바르지 않음',
  })
  updatePage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePageDto,
  ): Promise<CampaignDto> {
    return this.campaigns.updatePage(id, dto);
  }

  @Put(':id/mapping')
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '입력칸 연결 수정',
    description:
      '입력칸을 이름, 연락처, 이메일, 추가 항목에 연결한다. 바꾸면 테스트 신청을 다시 해야 한다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  @ApiConflictResponse({ description: '이미 배포함' })
  @ApiUnprocessableEntityResponse({ description: '연결이 올바르지 않음' })
  updateMapping(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMappingDto,
  ): Promise<CampaignDto> {
    return this.campaigns.updateMapping(id, dto);
  }

  @Get(':id/preview')
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '캠페인 신청 폼 미리보기',
    description:
      '공개 페이지와 같은 격리 설정으로 HTML을 보낸다. `autofill`이 true면 예시 값을 채워 스스로 신청하는 코드를 넣는다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  @ApiQuery({
    name: 'autofill',
    description: '예시 값으로 자동 신청',
    required: false,
    type: Boolean,
  })
  @ApiProduces('text/html')
  @ApiOkResponse({ description: '성공', schema: { type: 'string' } })
  async preview(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('autofill') autofill: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    sendFormPage(
      response,
      await this.campaigns.getPreviewHtml(id),
      autofill === 'true',
    );
  }

  @Post(':id/test-submission')
  @HttpCode(200)
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '테스트 신청',
    description:
      '실제 신청과 같은 검증을 하고 저장될 값을 돌려준다. 명단과 집계에는 넣지 않는다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  @ApiOkResponse({ description: '성공', type: TestSubmissionResultDto })
  @ApiConflictResponse({ description: '이미 배포했거나 그사이 바뀜' })
  @ApiUnprocessableEntityResponse({ description: '입력값이 올바르지 않음' })
  testSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmittedValuesDto,
  ): Promise<TestSubmissionResultDto> {
    return this.campaigns.testSubmission(id, dto.values);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @ApiTags('배포 링크')
  @ApiOperation({
    summary: '채널별 배포 링크 생성',
    description:
      '인스타그램, X, 유튜브, 스레드 링크를 하나씩 만들고 입력칸 연결을 잠근다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  @ApiConflictResponse({ description: '이미 배포했거나 테스트 신청 전' })
  publish(@Param('id', ParseUUIDPipe) id: string): Promise<CampaignDto> {
    return this.campaigns.publish(id);
  }

  @Put(':id/closed')
  @ApiTags('배포 링크')
  @ApiOperation({
    summary: '모집 종료와 재개',
    description:
      '끝내면 배포 링크에 안내 화면을 보여주고 새 방문과 신청을 받지 않는다. 명단과 성과는 남는다. 다시 받으면 이미 지난 마감일은 지운다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  @ApiConflictResponse({ description: '아직 배포하지 않음' })
  @ApiOkResponse({ description: '성공', type: CampaignDto })
  updateClosed(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClosedDto,
  ): Promise<CampaignDto> {
    return this.campaigns.updateClosed(id, dto.closed);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiTags('폼 관리 - 캠페인')
  @ApiOperation({
    summary: '캠페인 삭제',
    description:
      '배포 링크, 방문 기록, 신청자 명단도 함께 지운다. 등록한 HTML은 남는다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNoContentResponse({ description: '성공' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.campaigns.remove(id);
  }
}
