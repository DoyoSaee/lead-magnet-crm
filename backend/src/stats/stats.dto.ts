import { ApiProperty } from '@nestjs/swagger';
import { Channel } from '../generated/prisma/enums';

export class MetricsDto {
  @ApiProperty({ example: 150, description: '신청 페이지를 찾아온 횟수' })
  visits: number;

  @ApiProperty({ example: 100, description: '고유 방문자 수' })
  visitors: number;

  @ApiProperty({ example: 21, description: '저장된 신청 수' })
  submissions: number;

  @ApiProperty({ example: 20, description: '신청한 고유 방문자 수' })
  convertedVisitors: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 0.2,
    description: '신청한 방문자 ÷ 방문자. 방문자가 없으면 null',
  })
  conversionRate: number | null;
}

export class ChannelMetricsDto extends MetricsDto {
  @ApiProperty({ description: '채널', enum: Channel, enumName: 'Channel' })
  channel: Channel;
}

export class CampaignMetricsDto extends MetricsDto {
  @ApiProperty({ description: '캠페인 ID', format: 'uuid' })
  campaignId: string;
}

export class CampaignStatsDto {
  @ApiProperty({ description: '캠페인 전체 성과', type: MetricsDto })
  total: MetricsDto;

  @ApiProperty({ description: '채널별 성과', type: [ChannelMetricsDto] })
  channels: ChannelMetricsDto[];
}
