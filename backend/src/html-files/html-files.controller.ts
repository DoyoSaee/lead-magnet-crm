import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { sendFormPage } from '../forms/form-page';
import {
  HtmlContentDto,
  HtmlFileDto,
  HtmlFileListItemDto,
  HtmlRejectedDto,
} from './html-files.dto';
import { HtmlFilesService } from './html-files.service';

const MAX_FILE_SIZE = 2 * 1024 * 1024;

@ApiTags('폼 관리 - HTML')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: '로그인하지 않음' })
@Controller('html-files')
export class HtmlFilesController {
  constructor(private readonly htmlFiles: HtmlFilesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE, files: 1 },
      defParamCharset: 'utf8',
    }),
  )
  @ApiOperation({
    summary: 'HTML 등록',
    description: '입력칸을 찾아 CRM 항목을 미리 고르고, 주의할 점을 알려준다.',
  })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ description: '성공', type: HtmlFileDto })
  @ApiBadRequestResponse({ description: '파일이 없거나 HTML 파일이 아님' })
  @ApiPayloadTooLargeResponse({ description: '2MB를 넘음' })
  @ApiUnprocessableEntityResponse({
    type: HtmlRejectedDto,
    description: '신청 폼으로 쓸 수 없음',
  })
  create(@UploadedFile() file?: Express.Multer.File): Promise<HtmlFileDto> {
    if (!file) throw new BadRequestException('파일을 골라 주세요.');
    return this.htmlFiles.create(file.originalname, file.buffer);
  }

  @Get()
  @ApiOperation({ summary: 'HTML 목록 조회' })
  @ApiOkResponse({ description: '성공', type: [HtmlFileListItemDto] })
  findAll(): Promise<HtmlFileListItemDto[]> {
    return this.htmlFiles.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'HTML 조회' })
  @ApiParam({ name: 'id', description: 'HTML ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiOkResponse({ description: '성공', type: HtmlFileDto })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<HtmlFileDto> {
    return this.htmlFiles.findOne(id);
  }

  @Get(':id/preview')
  @ApiOperation({
    summary: 'HTML 미리보기',
    description:
      '공개 페이지와 같은 격리 설정으로 HTML을 보낸다. `autofill`이 true면 예시 값을 채워 스스로 신청하는 코드를 넣는다.',
  })
  @ApiParam({ name: 'id', description: 'HTML ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiQuery({
    name: 'autofill',
    description: '예시 값으로 자동 신청',
    required: false,
    type: Boolean,
  })
  @ApiProduces('text/html')
  @ApiOkResponse({ description: '성공', schema: { type: 'string' } })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  async preview(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('autofill') autofill: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    sendFormPage(
      response,
      await this.htmlFiles.getContent(id),
      autofill === 'true',
    );
  }

  @Get(':id/content')
  @ApiOperation({
    summary: 'HTML 원문 조회',
    description: 'AI에 수정을 부탁하는 글에 넣을 원래 HTML을 글자로 돌려준다.',
  })
  @ApiParam({ name: 'id', description: 'HTML ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiOkResponse({ description: '성공', type: HtmlContentDto })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  async content(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<HtmlContentDto> {
    return { content: await this.htmlFiles.getContent(id) };
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'HTML 삭제' })
  @ApiParam({ name: 'id', description: 'HTML ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiForbiddenResponse({ description: '허용되지 않은 출처' })
  @ApiNoContentResponse({ description: '성공' })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  @ApiConflictResponse({ description: '캠페인에서 쓰고 있음' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.htmlFiles.remove(id);
  }
}
