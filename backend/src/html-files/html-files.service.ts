import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { analyzeHtml } from './html-analyzer';
import { endOfDay, startOfDay, toDay } from '../forms/deadline';
import {
  HtmlFileDto,
  HtmlFilePageDto,
  HtmlFilesQueryDto,
} from './html-files.dto';

const PAGE_SIZE = 20;
/** 캠페인에서 쓰지 않고 방문자가 본 적도 없는 HTML만 지울 수 있다. */
const UNUSED = { forms: { none: {} }, visits: { none: {} } };

const DETAIL = {
  id: true,
  name: true,
  fields: true,
  warnings: true,
  startDate: true,
  deadline: true,
  createdAt: true,
} satisfies Prisma.HtmlFileSelect;

@Injectable()
export class HtmlFilesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(fileName: string, data: Buffer): Promise<HtmlFileDto> {
    if (!/\.html?$/i.test(fileName)) {
      throw new BadRequestException(
        '이름이 .html로 끝나는 파일만 올릴 수 있어요.',
      );
    }
    const content = decodeUtf8(data);
    const { title, startDate, deadline, fields, errors, warnings } =
      analyzeHtml(content);
    if (errors.length) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: '이 파일로는 신청을 받을 수 없어요.',
        errors,
      });
    }
    const created = await this.prisma.htmlFile.create({
      data: {
        // AI가 만든 파일은 이름이 비슷해서 페이지 제목을 먼저 쓴다.
        name: title || fileName.replace(/\.html?$/i, '').slice(0, 100),
        content,
        fields: fields as unknown as Prisma.InputJsonValue,
        warnings: warnings as unknown as Prisma.InputJsonValue,
        startDate: startDate && new Date(startDate),
        deadline: deadline && new Date(deadline),
      },
      select: DETAIL,
    });
    return toHtmlFileDto(created);
  }

  async findPage({
    page,
    from,
    to,
  }: HtmlFilesQueryDto): Promise<HtmlFilePageDto> {
    const where = {
      createdAt: {
        gte: from ? startOfDay(from) : undefined,
        lt: to ? endOfDay(to) : undefined,
      },
    };
    const [total, files] = await this.prisma.$transaction([
      this.prisma.htmlFile.count({ where }),
      this.prisma.htmlFile.findMany({
        where,
        select: {
          id: true,
          name: true,
          warnings: true,
          createdAt: true,
          forms: { select: { id: true }, take: 1 },
          visits: { select: { id: true }, take: 1 },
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
      items: files.map(({ warnings, forms, visits, ...file }) => ({
        ...file,
        warningCount: (warnings as unknown[]).length,
        inUse: forms.length + visits.length > 0,
      })),
    };
  }

  async findOne(id: string): Promise<HtmlFileDto> {
    const file = await this.prisma.htmlFile.findUnique({
      where: { id },
      select: DETAIL,
    });
    if (!file) throw new NotFoundException('신청 페이지를 찾을 수 없어요.');
    return toHtmlFileDto(file);
  }

  async getContent(id: string): Promise<string> {
    const file = await this.prisma.htmlFile.findUnique({
      where: { id },
      select: { content: true },
    });
    if (!file) throw new NotFoundException('신청 페이지를 찾을 수 없어요.');
    return file.content;
  }

  /** 고른 것 가운데 지울 수 있는 것만 지우고 그 수를 돌려준다. */
  async removeMany(ids: string[]): Promise<number> {
    const { count } = await this.prisma.htmlFile.deleteMany({
      where: { id: { in: ids }, ...UNUSED },
    });
    return count;
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.htmlFile.deleteMany({
      where: { id, ...UNUSED },
    });
    if (count) return;
    await this.findOne(id);
    throw new ConflictException(
      '캠페인에서 쓰고 있거나 신청자가 본 페이지는 지울 수 없어요.',
    );
  }
}

export const toHtmlFileDto = (file: {
  startDate: Date | null;
  deadline: Date | null;
}) =>
  ({
    ...file,
    startDate: toDay(file.startDate),
    deadline: toDay(file.deadline),
  }) as unknown as HtmlFileDto;

function decodeUtf8(data: Buffer): string {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    if (!text.includes('\0')) return text;
  } catch {
    // 아래에서 같은 오류로 알린다.
  }
  throw new BadRequestException(
    '파일의 글자를 읽을 수 없어요. AI에게 UTF-8 형식으로 다시 저장해 달라고 해 주세요.',
  );
}
