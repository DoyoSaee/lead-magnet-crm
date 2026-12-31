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
import { HtmlFileDto, HtmlFileListItemDto } from './html-files.dto';

const DETAIL = {
  id: true,
  name: true,
  fields: true,
  warnings: true,
  createdAt: true,
} satisfies Prisma.HtmlFileSelect;

@Injectable()
export class HtmlFilesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(fileName: string, data: Buffer): Promise<HtmlFileDto> {
    if (!/\.html?$/i.test(fileName)) {
      throw new BadRequestException('.html 파일만 등록할 수 있습니다.');
    }
    const content = decodeUtf8(data);
    const { fields, errors, warnings } = analyzeHtml(content);
    if (errors.length) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: '등록할 수 없는 HTML입니다.',
        errors,
      });
    }
    const created = await this.prisma.htmlFile.create({
      data: {
        name: fileName.replace(/\.html?$/i, '').slice(0, 100),
        content,
        fields: fields as unknown as Prisma.InputJsonValue,
        warnings: warnings as unknown as Prisma.InputJsonValue,
      },
      select: DETAIL,
    });
    return created as unknown as HtmlFileDto;
  }

  async findAll(): Promise<HtmlFileListItemDto[]> {
    const files = await this.prisma.htmlFile.findMany({
      select: { id: true, name: true, warnings: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return files.map(({ warnings, ...file }) => ({
      ...file,
      warningCount: (warnings as unknown[]).length,
    }));
  }

  async findOne(id: string): Promise<HtmlFileDto> {
    const file = await this.prisma.htmlFile.findUnique({
      where: { id },
      select: DETAIL,
    });
    if (!file) throw new NotFoundException('HTML을 찾을 수 없습니다.');
    return file as unknown as HtmlFileDto;
  }

  async getContent(id: string): Promise<string> {
    const file = await this.prisma.htmlFile.findUnique({
      where: { id },
      select: { content: true },
    });
    if (!file) throw new NotFoundException('HTML을 찾을 수 없습니다.');
    return file.content;
  }

  /** 캠페인에서 쓰지 않는 HTML만 지운다. */
  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.htmlFile.deleteMany({
      where: { id, forms: { none: {} } },
    });
    if (count) return;
    await this.findOne(id);
    throw new ConflictException(
      '캠페인에서 쓰고 있는 HTML은 지울 수 없습니다.',
    );
  }
}

function decodeUtf8(data: Buffer): string {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    if (!text.includes('\0')) return text;
  } catch {
    // 아래에서 같은 오류로 알린다.
  }
  throw new BadRequestException(
    'UTF-8로 저장한 HTML 파일만 등록할 수 있습니다.',
  );
}
