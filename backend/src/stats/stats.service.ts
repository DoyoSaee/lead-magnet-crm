import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { Channel } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { CampaignMetricsDto, CampaignStatsDto } from './stats.dto';

interface Row {
  campaignId: string;
  /** null이면 캠페인 전체 */
  channel: Channel | null;
  visits: number;
  visitors: number;
  submissions: number;
  convertedVisitors: number;
}

const toMetrics = (row: Row) => ({
  visits: row.visits,
  visitors: row.visitors,
  submissions: row.submissions,
  convertedVisitors: row.convertedVisitors,
  conversionRate: row.visitors ? row.convertedVisitors / row.visitors : null,
});

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 배포한 모든 캠페인의 성과 */
  async getCampaigns(): Promise<CampaignMetricsDto[]> {
    const rows = await this.query(Prisma.sql`TRUE`);
    return rows
      .filter((row) => row.channel === null)
      .map((row) => ({ campaignId: row.campaignId, ...toMetrics(row) }));
  }

  async getCampaign(campaignId: string): Promise<CampaignStatsDto> {
    const rows = await this.query(
      Prisma.sql`l.campaign_id = ${campaignId}::uuid`,
    );
    const total = rows.find((row) => row.channel === null);
    if (!total)
      throw new NotFoundException('배포한 캠페인을 찾을 수 없습니다.');
    return {
      total: toMetrics(total),
      channels: Object.values(Channel).map((channel) => ({
        channel,
        ...toMetrics(rows.find((row) => row.channel === channel)!),
      })),
    };
  }

  /**
   * 채널별 행과 캠페인 전체 행을 한 번에 구한다.
   * 여러 채널로 온 방문자가 전체에서 두 번 세어지지 않도록 전체도 따로 DISTINCT로 센다.
   */
  private query(where: Prisma.Sql): Promise<Row[]> {
    return this.prisma.$queryRaw<Row[]>`
      SELECT
        l.campaign_id AS "campaignId",
        l.channel::text AS "channel",
        COUNT(DISTINCT v.id)::int AS "visits",
        COUNT(DISTINCT v.visitor_id)::int AS "visitors",
        COUNT(DISTINCT s.id)::int AS "submissions",
        COUNT(DISTINCT v.visitor_id) FILTER (WHERE s.id IS NOT NULL)::int
          AS "convertedVisitors"
      FROM channel_links l
      LEFT JOIN visits v ON v.channel_link_id = l.id
      LEFT JOIN submissions s ON s.visit_id = v.id
      WHERE ${where}
      GROUP BY GROUPING SETS ((l.campaign_id, l.channel::text), (l.campaign_id))
    `;
  }
}
