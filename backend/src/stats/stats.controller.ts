import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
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
import { CampaignMetricsDto, CampaignStatsDto } from './stats.dto';
import { StatsService } from './stats.service';

@ApiTags('성과 조회')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: '로그인하지 않음' })
@Controller('stats/campaigns')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get()
  @ApiOperation({
    summary: '캠페인별 성과 조회',
    description: '배포한 캠페인만 포함한다.',
  })
  @ApiOkResponse({ description: '성공', type: [CampaignMetricsDto] })
  getCampaigns(): Promise<CampaignMetricsDto[]> {
    return this.stats.getCampaigns();
  }

  @Get(':id')
  @ApiOperation({
    summary: '채널별 성과 조회',
    description:
      '한 캠페인의 전체 성과와 채널별 성과. 방문이 없는 채널도 0으로 포함한다.',
  })
  @ApiParam({ name: 'id', description: '캠페인 ID' })
  @ApiBadRequestResponse({ description: '요청 형식이 틀림' })
  @ApiOkResponse({ description: '성공', type: CampaignStatsDto })
  @ApiNotFoundResponse({ description: '캠페인이 없거나 배포하지 않음' })
  getCampaign(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CampaignStatsDto> {
    return this.stats.getCampaign(id);
  }
}
