import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SubmissionPageDto, SubmissionsQueryDto } from './submissions.dto';
import { SubmissionsService } from './submissions.service';

@ApiTags('CRM 명단')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: '로그인하지 않음' })
@Controller('campaigns/:id/submissions')
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  @Get()
  @ApiOperation({
    summary: '캠페인의 신청자 명단',
    description: '최근 신청부터 50명씩 보여준다.',
  })
  @ApiOkResponse({ type: SubmissionPageDto })
  @ApiBadRequestResponse({ description: '쪽 번호가 올바르지 않음' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  findPage(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() { page }: SubmissionsQueryDto,
  ): Promise<SubmissionPageDto> {
    return this.submissions.findPage(id, page);
  }
}
