import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import {
  HtmlFileDto,
  HtmlFileSummaryDto,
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
  @ApiOkResponse({ type: [HtmlFileSummaryDto] })
  findAll(): Promise<HtmlFileSummaryDto[]> {
    return this.htmlFiles.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '등록한 HTML 조회' })
  @ApiOkResponse({ type: HtmlFileDto })
  @ApiNotFoundResponse({ description: 'HTML이 없음' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<HtmlFileDto> {
    return this.htmlFiles.findOne(id);
  }
}
