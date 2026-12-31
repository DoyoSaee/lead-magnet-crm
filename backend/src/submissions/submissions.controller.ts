import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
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
    summary: '신청자 명단 조회',
    description:
      '최근 신청부터 50명씩 보여준다. 채널을 정하면 그 채널로 들어온 신청만 보여준다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiOkResponse({ description: '성공', type: SubmissionPageDto })
  @ApiBadRequestResponse({ description: '쪽 번호나 채널이 올바르지 않음' })
  @ApiNotFoundResponse({ description: '캠페인이 없음' })
  findPage(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() { page, channel }: SubmissionsQueryDto,
  ): Promise<SubmissionPageDto> {
    return this.submissions.findPage(id, page, channel);
  }
}
