import { Injectable, NotFoundException } from '@nestjs/common';
import type { Channel } from '../generated/prisma/enums';
import type { HtmlField } from '../html-files/html-analyzer';
import { PrismaService } from '../prisma/prisma.service';
import type { SubmissionPageDto } from './submissions.dto';

const PAGE_SIZE = 50;

@Injectable()
export class SubmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPage(
    campaignId: string,
    page: number,
    channel?: Channel,
  ): Promise<SubmissionPageDto> {
    const form = await this.prisma.form.findUnique({
      where: { campaignId },
      select: { htmlFile: { select: { fields: true } } },
    });
    if (!form) throw new NotFoundException('캠페인을 찾을 수 없어요.');
    const fields = form.htmlFile.fields as unknown as HtmlField[];

    const where = {
      campaignId,
      ...(channel && { visit: { channelLink: { channel } } }),
    };
    const [total, submissions] = await this.prisma.$transaction([
      this.prisma.submission.count({ where }),
      this.prisma.submission.findMany({
        where,
        include: {
          visit: { select: { channelLink: { select: { channel: true } } } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);

    return {
      total,
      page,
      pageSize: PAGE_SIZE,
      items: submissions.map((submission) => {
        const extra = submission.extra as Record<string, string | string[]>;
        return {
          id: submission.id,
          name: submission.name,
          phone: submission.phone,
          email: submission.email,
          channel: submission.visit.channelLink.channel,
          createdAt: submission.createdAt,
          // 폼에 적힌 순서와 이름으로 보여준다.
          extra: fields
            .filter(({ key }) => Object.hasOwn(extra, key))
            .map(({ key, label }) => ({ label, values: [extra[key]].flat() })),
        };
      }),
    };
  }
}
