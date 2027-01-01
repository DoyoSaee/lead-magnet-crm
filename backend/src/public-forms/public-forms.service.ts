import {
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as cheerio from 'cheerio';
import { randomUUID } from 'node:crypto';
import { isClosed, isUpcoming, toDay } from '../forms/deadline';
import type { FieldMapping } from '../forms/field-mapping';
import {
  parseSubmission,
  type SubmittedValues,
} from '../forms/submission-parser';
import type { HtmlField } from '../html-files/html-analyzer';
import { PrismaService } from '../prisma/prisma.service';
import type { PublicFormDto, VisitDto } from './public-forms.dto';

const VISIT_MISMATCH =
  '방문 정보가 맞지 않아요. 새로 고친 뒤 다시 신청해 주세요.';

/** 지금 신청을 받는지 정하는 값 */
const PERIOD = { startDate: true, deadline: true, closedAt: true } as const;

@Injectable()
export class PublicFormsService {
  constructor(private readonly prisma: PrismaService) {}

  /** pageId를 주면 그 페이지를 보낸다. 바뀐 페이지는 이 링크에서 누가 봤을 때만 보낸다. */
  async getHtml(slug: string, pageId?: string): Promise<string> {
    const { htmlFile } = await this.findForm(slug);
    if (!pageId || pageId === htmlFile.id) return htmlFile.content;
    const visit = await this.prisma.visit.findFirst({
      where: { htmlFileId: pageId, channelLink: { slug } },
      select: { htmlFile: { select: { content: true } } },
    });
    if (!visit) throw this.notFound();
    return visit.htmlFile.content;
  }

  async getInfo(slug: string): Promise<PublicFormDto> {
    const form = await this.findForm(slug);
    const $ = cheerio.load(form.htmlFile.content);
    return {
      pageId: form.htmlFile.id,
      title: $('head > title').first().text().trim() || '신청하기',
      closed: isClosed(form),
      opensOn: isUpcoming(form) ? toDay(form.startDate) : null,
    };
  }

  /** 방문을 기록하고 방문자 ID를 돌려준다. 같은 방문 ID는 한 번만 센다. */
  async recordVisit(
    slug: string,
    { visitId, pageId }: VisitDto,
    visitorId: string | null,
  ): Promise<string> {
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        id: true,
        campaign: {
          select: {
            form: {
              select: { ...PERIOD, htmlFileId: true },
            },
          },
        },
      },
    });
    const form = link?.campaign.form;
    if (!link || !form) throw this.notFound();
    this.assertOpen(form);

    // 여는 사이에 페이지가 바뀌었으면 무엇을 봤는지 알 수 없어서 새로 기록하지 않는다.
    if (pageId === form.htmlFileId) {
      await this.prisma.visit.createMany({
        data: {
          id: visitId,
          channelLinkId: link.id,
          visitorId: visitorId ?? randomUUID(),
          htmlFileId: pageId,
        },
        skipDuplicates: true,
      });
    }
    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
    });
    if (
      visit?.channelLinkId !== link.id ||
      visit.htmlFileId !== pageId ||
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
                ...PERIOD,
              },
            },
          },
        },
      },
    });
    const form = link?.campaign.form;
    if (!link || !form?.dedupField) throw this.notFound();
    this.assertOpen(form);

    const visit = await this.prisma.visit.findUnique({
      where: { id: visitId },
      include: { htmlFile: { select: { fields: true } } },
    });
    if (
      visit?.channelLinkId !== link.id ||
      (visitorId && visit.visitorId !== visitorId)
    ) {
      throw new ConflictException(VISIT_MISMATCH);
    }

    // 신청하는 사이에 페이지가 바뀌어도, 방문자가 본 페이지의 질문으로 확인한다.
    const fields = visit.htmlFile.fields as unknown as HtmlField[];
    const mapping = form.fieldMapping as unknown as FieldMapping[];
    const submission = parseSubmission(
      fields,
      mapping.filter((m) => fields.some(({ key }) => key === m.key)),
      form.dedupField,
      values,
    );
    await this.prisma.submission.createMany({
      data: { campaignId: link.campaignId, visitId, ...submission },
      skipDuplicates: true,
    });
  }

  private async findForm(slug: string) {
    const link = await this.prisma.channelLink.findUnique({
      where: { slug },
      select: {
        campaign: {
          select: {
            form: {
              select: {
                ...PERIOD,
                htmlFile: { select: { id: true, content: true } },
              },
            },
          },
        },
      },
    });
    if (!link?.campaign.form) throw this.notFound();
    return link.campaign.form;
  }

  private assertOpen(
    form: Parameters<typeof isClosed>[0] & { startDate: Date | null },
  ) {
    if (isClosed(form)) {
      throw new GoneException('모집이 끝나서 신청할 수 없어요.');
    }
    if (isUpcoming(form)) {
      throw new ForbiddenException('아직 모집을 시작하지 않았어요.');
    }
  }

  private notFound() {
    return new NotFoundException('신청 페이지를 찾을 수 없어요.');
  }
}
