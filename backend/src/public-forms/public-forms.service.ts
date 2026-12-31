import {
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as cheerio from 'cheerio';
import { randomUUID } from 'node:crypto';
import { isClosed } from '../forms/deadline';
import type { FieldMapping } from '../forms/field-mapping';
import {
  parseSubmission,
  type SubmittedValues,
} from '../forms/submission-parser';
import type { HtmlField } from '../html-files/html-analyzer';
import { PrismaService } from '../prisma/prisma.service';
import type { PublicFormDto } from './public-forms.dto';

const VISIT_MISMATCH =
  '방문 정보가 맞지 않아요. 새로 고친 뒤 다시 신청해 주세요.';

@Injectable()
export class PublicFormsService {
  constructor(private readonly prisma: PrismaService) {}

  async getHtml(slug: string): Promise<string> {
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        campaign: {
          select: {
            form: { select: { htmlFile: { select: { content: true } } } },
          },
        },
      },
    });
    const content = link?.campaign.form?.htmlFile.content;
    if (content === undefined) throw this.notFound();
    return content;
  }

  async getInfo(slug: string): Promise<PublicFormDto> {
    const $ = cheerio.load(await this.getHtml(slug));
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        campaign: { select: { form: { select: { closedAt: true } } } },
      },
    });
    return {
      title: $('head > title').first().text().trim() || '신청하기',
      closed: Boolean(link?.campaign.form && isClosed(link.campaign.form)),
    };
  }

  /** 방문을 기록하고 방문자 ID를 돌려준다. 같은 방문 ID는 한 번만 센다. */
  async recordVisit(
    slug: string,
    visitId: string,
    visitorId: string | null,
  ): Promise<string> {
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        id: true,
        campaign: { select: { form: { select: { closedAt: true } } } },
      },
    });
    if (!link) throw this.notFound();
    if (link.campaign.form && isClosed(link.campaign.form)) throw this.closed();

    await this.prisma.visit.createMany({
      data: {
        id: visitId,
        channelLinkId: link.id,
        visitorId: visitorId ?? randomUUID(),
      },
      skipDuplicates: true,
    });
    const visit = await this.prisma.visit.findUniqueOrThrow({
      where: { id: visitId },
    });
    if (
      visit.channelLinkId !== link.id ||
      (visitorId && visit.visitorId !== visitorId)
    ) {
      throw new ConflictException(VISIT_MISMATCH);
    }
    return visit.visitorId;
  }

  /** 신청을 저장한다. 이미 신청한 연락처면 처음 신청을 그대로 둔다. */
  async submit(
    slug: string,
    visitId: string,
    visitorId: string | null,
    values: SubmittedValues,
  ): Promise<void> {
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        id: true,
        campaignId: true,
        campaign: {
          select: {
            form: {
              select: {
                fieldMapping: true,
                dedupField: true,
                closedAt: true,
                htmlFile: { select: { fields: true } },
              },
            },
          },
        },
      },
    });
    const form = link?.campaign.form;
    if (!link || !form?.dedupField) throw this.notFound();
    if (isClosed(form)) throw this.closed();

    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (
      visit?.channelLinkId !== link.id ||
      (visitorId && visit.visitorId !== visitorId)
    ) {
      throw new ConflictException(VISIT_MISMATCH);
    }

    const submission = parseSubmission(
      form.htmlFile.fields as unknown as HtmlField[],
      form.fieldMapping as unknown as FieldMapping[],
      form.dedupField,
      values,
    );
    await this.prisma.submission.createMany({
      data: { campaignId: link.campaignId, visitId, ...submission },
      skipDuplicates: true,
    });
  }

  private closed() {
    return new GoneException('모집이 끝나서 신청할 수 없어요.');
  }

  private notFound() {
    return new NotFoundException('신청 페이지를 찾을 수 없어요.');
  }
}
