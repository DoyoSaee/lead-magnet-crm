import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { isClosed, isPast, isUpcoming, toDay } from '../forms/deadline';
import {
  addNewQuestions,
  defaultMapping,
  type FieldMapping,
  findChangedQuestions,
  findMappingProblem,
} from '../forms/field-mapping';
import {
  parseSubmission,
  type SubmittedValues,
} from '../forms/submission-parser';
import type { Prisma } from '../generated/prisma/client';
import { Channel } from '../generated/prisma/enums';
import type { HtmlField } from '../html-files/html-analyzer';
import { toHtmlFileDto } from '../html-files/html-files.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CampaignBasicsDto,
  CampaignDto,
  CampaignSummaryDto,
  TestSubmissionResultDto,
  UpdateMappingDto,
  UpdatePageDto,
} from './campaigns.dto';

const CHANNEL_ORDER = Object.values(Channel);
const LOCKED = '배포한 캠페인은 바꿀 수 없어요.';
const NOT_PUBLISHED = '아직 공개하지 않은 캠페인이에요.';

type Period = { startDate: Date | null; deadline: Date | null };

/** 요청에서 빠진 날짜는 저장된 값을 그대로 쓴다. */
function toPeriod(
  { startDate, deadline }: Pick<CampaignBasicsDto, 'startDate' | 'deadline'>,
  saved: Period = { startDate: null, deadline: null },
): Period {
  const pick = (day: string | null | undefined, before: Date | null) =>
    day === undefined ? before : day ? new Date(day) : null;
  const period = {
    startDate: pick(startDate, saved.startDate),
    deadline: pick(deadline, saved.deadline),
  };
  if (deadline && isPast(period.deadline)) {
    throw new BadRequestException('마감일은 오늘이나 그 뒤로 정해 주세요.');
  }
  if (
    period.startDate &&
    period.deadline &&
    period.startDate > period.deadline
  ) {
    throw new BadRequestException(
      '마감일은 시작일과 같거나 그 뒤로 정해 주세요.',
    );
  }
  return period;
}

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async create({
    name,
    htmlFileId,
    ...dates
  }: CampaignBasicsDto): Promise<CampaignDto> {
    const period = toPeriod(dates);
    const form = await this.initialForm(htmlFileId);
    const { id } = await this.prisma.campaign.create({
      data: { name, form: { create: { htmlFileId, ...period, ...form } } },
    });
    return this.findOne(id);
  }

  async findAll(): Promise<CampaignSummaryDto[]> {
    const campaigns = await this.prisma.campaign.findMany({
      include: {
        form: {
          select: {
            publishedAt: true,
            startDate: true,
            deadline: true,
            closedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    // 읽는 사이에 지워진 캠페인은 폼이 비어 있으므로 뺀다.
    return campaigns.flatMap(({ id, name, createdAt, form }) =>
      form
        ? [
            {
              id,
              name,
              createdAt,
              ...form,
              startDate: toDay(form.startDate),
              deadline: toDay(form.deadline),
              closed: isClosed(form),
              upcoming: isUpcoming(form),
            },
          ]
        : [],
    );
  }

  async findOne(id: string): Promise<CampaignDto> {
    const { form, links, ...campaign } = await this.load(id);
    return {
      id,
      name: campaign.name,
      createdAt: campaign.createdAt,
      publishedAt: form.publishedAt,
      startDate: toDay(form.startDate),
      deadline: toDay(form.deadline),
      closedAt: form.closedAt,
      closed: isClosed(form),
      upcoming: isUpcoming(form),
      htmlFile: toHtmlFileDto(form.htmlFile),
      mapping: form.fieldMapping as unknown as FieldMapping[],
      dedupField: form.dedupField,
      testedAt: form.testedAt,
      pageChangedAt: form.pageChangedAt,
      links: links
        .sort(
          (a, b) =>
            CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel),
        )
        .map(({ channel, slug }) => ({
          channel,
          url: `${process.env.APP_ORIGIN}/f/${slug}`,
        })),
    };
  }

  /** 이름, HTML, 모집 기간을 바꾼다. HTML이 바뀌면 입력칸 연결도 새로 만든다. 공개한 뒤에는 HTML을 바꿀 수 없다. */
  async updateBasics(
    id: string,
    { name, htmlFileId, ...dates }: CampaignBasicsDto,
  ): Promise<CampaignDto> {
    const { form } = await this.load(id);
    const period = toPeriod(dates, form);
    const data = form.htmlFile.id !== htmlFileId && {
      htmlFileId,
      ...(await this.initialForm(htmlFileId)),
    };
    await this.prisma.$transaction(async (tx) => {
      if (data) await this.updateDraft(tx, id, data);
      await tx.form.update({ where: { campaignId: id }, data: period });
      await tx.campaign.update({ where: { id }, data: { name } });
    });
    return this.findOne(id);
  }

  /** 공개한 페이지를 이름, 모집 기간과 함께 바꾼다. 링크, 명단, 성과는 그대로 둔다. */
  async updatePage(
    id: string,
    { name, htmlFileId, values, ...dates }: UpdatePageDto,
  ): Promise<CampaignDto> {
    const { form } = await this.load(id);
    const period = toPeriod(dates, form);
    if (!form.publishedAt) throw new ConflictException(NOT_PUBLISHED);
    const before = form.htmlFile.fields as unknown as HtmlField[];
    const after = await this.fieldsOf(htmlFileId);
    const mapping = form.fieldMapping as unknown as FieldMapping[];
    const changed = findChangedQuestions(before, after, mapping);
    if (changed.length) {
      throw new UnprocessableEntityException(changed.join(' '));
    }
    const next = addNewQuestions(before, after, mapping);
    parseSubmission(after, next, form.dedupField!, values);

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.form.updateMany({
        // 그사이 다른 페이지로 바뀌었으면 비교한 결과를 믿을 수 없다.
        where: { campaignId: id, htmlFileId: form.htmlFile.id },
        data: {
          htmlFileId,
          ...period,
          fieldMapping: next as unknown as Prisma.InputJsonValue,
          testedAt: now,
          pageChangedAt: now,
        },
      });
      if (!count) {
        throw new ConflictException(
          '그사이 캠페인이 바뀌었어요. 새로 고친 뒤 다시 해 주세요.',
        );
      }
      await tx.campaign.update({ where: { id }, data: { name } });
    });
    return this.findOne(id);
  }

  async updateMapping(
    id: string,
    { mapping, dedupField }: UpdateMappingDto,
  ): Promise<CampaignDto> {
    const { form } = await this.load(id);
    const fields = form.htmlFile.fields as unknown as HtmlField[];
    const problem = findMappingProblem(fields, mapping, dedupField);
    if (problem) throw new UnprocessableEntityException(problem);
    await this.updateDraft(this.prisma, id, {
      fieldMapping: mapping.map(({ key, target }) => ({ key, target })),
      dedupField,
      testedAt: null,
    });
    return this.findOne(id);
  }

  async getPreviewHtml(id: string): Promise<string> {
    const { form } = await this.load(id);
    const { content } = await this.prisma.htmlFile.findUniqueOrThrow({
      where: { id: form.htmlFile.id },
      select: { content: true },
    });
    return content;
  }

  /** 실제 신청과 같은 검증을 거치지만 저장하지 않는다. */
  async testSubmission(
    id: string,
    values: SubmittedValues,
  ): Promise<TestSubmissionResultDto> {
    const { form } = await this.load(id);
    if (form.publishedAt) throw new ConflictException(LOCKED);
    if (!form.dedupField) {
      throw new UnprocessableEntityException(
        '먼저 연락처나 이메일로 저장할 칸을 골라 주세요.',
      );
    }
    const { name, phone, email, extra } = parseSubmission(
      form.htmlFile.fields as unknown as HtmlField[],
      form.fieldMapping as unknown as FieldMapping[],
      form.dedupField,
      values,
    );
    // 검증하는 사이에 연결이 바뀌었으면 테스트한 것으로 치지 않는다.
    const { count } = await this.prisma.form.updateMany({
      where: {
        campaignId: id,
        publishedAt: null,
        htmlFileId: form.htmlFile.id,
        dedupField: form.dedupField,
        fieldMapping: { equals: form.fieldMapping as Prisma.InputJsonValue },
      },
      data: { testedAt: new Date() },
    });
    if (!count) {
      throw new ConflictException(
        '그사이 캠페인이 바뀌었어요. 새로 고친 뒤 다시 테스트해 주세요.',
      );
    }
    return { name, phone, email, extra };
  }

  /** 폼을 잠그고 채널별 링크를 만든다. */
  async publish(id: string): Promise<CampaignDto> {
    const { form } = await this.load(id);
    if (form.publishedAt) throw new ConflictException(LOCKED);
    if (isClosed(form)) {
      throw new ConflictException('마감일이 지났어요. 마감일을 바꿔 주세요.');
    }
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.form.updateMany({
        where: {
          campaignId: id,
          publishedAt: null,
          testedAt: { not: null },
          dedupField: { not: null },
        },
        data: { publishedAt: new Date() },
      });
      if (!count) {
        throw new ConflictException('테스트 신청에 성공해야 배포할 수 있어요.');
      }
      await tx.channelLink.createMany({
        data: CHANNEL_ORDER.map((channel) => ({
          campaignId: id,
          channel,
          slug: randomBytes(5).toString('hex'),
        })),
      });
    });
    return this.findOne(id);
  }

  /** 새 신청만 막거나 다시 받는다. 링크, 명단, 성과는 그대로 둔다. */
  async updateClosed(id: string, closed: boolean): Promise<CampaignDto> {
    const { form } = await this.load(id);
    const { count } = await this.prisma.form.updateMany({
      where: { campaignId: id, publishedAt: { not: null } },
      data: closed
        ? { closedAt: new Date() }
        : {
            closedAt: null,
            // 지난 마감일을 남기면 다시 받자마자 끝난다.
            ...(isPast(form.deadline) && { deadline: null }),
          },
    });
    if (!count) throw new ConflictException(NOT_PUBLISHED);
    return this.findOne(id);
  }

  /** 링크, 방문, 신청자 명단까지 함께 지운다. 올린 HTML은 남긴다. */
  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.campaign.deleteMany({ where: { id } });
    if (!count) throw new NotFoundException('캠페인을 찾을 수 없어요.');
  }

  private async fieldsOf(htmlFileId: string): Promise<HtmlField[]> {
    const htmlFile = await this.prisma.htmlFile.findUnique({
      where: { id: htmlFileId },
      select: { fields: true },
    });
    if (!htmlFile) throw new NotFoundException('신청 페이지를 찾을 수 없어요.');
    return htmlFile.fields as unknown as HtmlField[];
  }

  private async initialForm(htmlFileId: string) {
    const { mapping, dedupField } = defaultMapping(
      await this.fieldsOf(htmlFileId),
    );
    return {
      fieldMapping: mapping as unknown as Prisma.InputJsonValue,
      dedupField,
      testedAt: null,
    };
  }

  private async updateDraft(
    db: Prisma.TransactionClient,
    campaignId: string,
    data: Prisma.FormUncheckedUpdateManyInput,
  ) {
    const { count } = await db.form.updateMany({
      where: { campaignId, publishedAt: null },
      data,
    });
    if (!count) throw new ConflictException(LOCKED);
  }

  private async load(id: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: {
        links: true,
        form: { include: { htmlFile: { omit: { content: true } } } },
      },
    });
    if (!campaign?.form) {
      throw new NotFoundException('캠페인을 찾을 수 없어요.');
    }
    return { ...campaign, form: campaign.form };
  }
}
