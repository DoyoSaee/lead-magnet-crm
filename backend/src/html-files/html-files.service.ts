import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { analyzeHtml } from './html-analyzer';
import { HtmlFileDto, HtmlFileSummaryDto } from './html-files.dto';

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

  findAll(): Promise<HtmlFileSummaryDto[]> {
    return this.prisma.htmlFile.findMany({
      select: { id: true, name: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<HtmlFileDto> {
    const file = await this.prisma.htmlFile.findUnique({
      where: { id },
      select: DETAIL,
    });
    if (!file) throw new NotFoundException('HTML을 찾을 수 없습니다.');
    return file as unknown as HtmlFileDto;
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
