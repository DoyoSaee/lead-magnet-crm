import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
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
    summary: '캠페인별 성과',
    description: '배포한 캠페인만 포함한다.',
  })
  @ApiOkResponse({ type: [CampaignMetricsDto] })
  getCampaigns(): Promise<CampaignMetricsDto[]> {
    return this.stats.getCampaigns();
  }

  @Get(':id')
  @ApiOperation({
    summary: '한 캠페인의 전체·채널별 성과',
    description: '방문이 없는 채널도 0으로 포함한다.',
  })
  @ApiOkResponse({ type: CampaignStatsDto })
  @ApiNotFoundResponse({ description: '캠페인이 없거나 배포하지 않음' })
  getCampaign(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CampaignStatsDto> {
    return this.stats.getCampaign(id);
  }
}
