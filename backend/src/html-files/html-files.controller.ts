import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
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
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { sendFormPage } from '../forms/form-page';
import {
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
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: HtmlFileDto })
  @ApiBadRequestResponse({ description: '파일이 없거나 HTML 파일이 아님' })
  @ApiPayloadTooLargeResponse({ description: '2MB를 넘음' })
  @ApiUnprocessableEntityResponse({
    type: HtmlRejectedDto,
    description: '신청 폼으로 쓸 수 없음',
  })
  create(@UploadedFile() file?: Express.Multer.File): Promise<HtmlFileDto> {
    if (!file) throw new BadRequestException('HTML 파일을 선택해 주세요.');
    return this.htmlFiles.create(file.originalname, file.buffer);
  }

  @Get()
  @ApiOperation({ summary: '등록한 HTML 목록' })
  @ApiOkResponse({ type: [HtmlFileListItemDto] })
  findAll(): Promise<HtmlFileListItemDto[]> {
    return this.htmlFiles.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '등록한 HTML 조회' })
  @ApiOkResponse({ type: HtmlFileDto })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<HtmlFileDto> {
    return this.htmlFiles.findOne(id);
  }

  @Get(':id/preview')
  @ApiOperation({
    summary: '등록한 HTML 미리보기',
    description: '공개 페이지와 같은 격리 설정으로 HTML을 보낸다.',
  })
  @ApiProduces('text/html')
  @ApiOkResponse({ schema: { type: 'string' } })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  async preview(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() response: Response,
  ): Promise<void> {
    sendFormPage(response, await this.htmlFiles.getContent(id));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: '등록한 HTML 삭제' })
  @ApiNoContentResponse({ description: '삭제함' })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  @ApiConflictResponse({ description: '캠페인에서 쓰고 있음' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.htmlFiles.remove(id);
  }
}
