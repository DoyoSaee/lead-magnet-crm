import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { IsDay } from '../forms/deadline';
import type { CrmTarget } from './html-analyzer';

export class FieldOptionDto {
  @ApiProperty({ description: 'HTML의 값', example: 'some' })
  value: string;

  @ApiProperty({ description: '화면에 보이는 글자', example: '가끔' })
  label: string;
}

export class HtmlFieldDto {
  @ApiProperty({ example: 'user_nm', description: '신청 데이터의 키' })
  key: string;

  @ApiProperty({ description: '화면에 보이는 글자', example: '성함' })
  label: string;

  @ApiProperty({ description: '입력칸 종류', example: 'text' })
  type: string;

  @ApiProperty({ description: '필수 여부' })
  required: boolean;

  @ApiPropertyOptional({ type: [FieldOptionDto], description: '선택지' })
  options?: FieldOptionDto[];

  @ApiProperty({
    enum: ['NAME', 'PHONE', 'EMAIL'],
    nullable: true,
    description: '미리 고른 CRM 항목. 판단할 수 없으면 null',
  })
  suggestion: CrmTarget | null;
}

export class HtmlIssueDto {
  @ApiProperty({ description: '문제 종류', example: 'NO_CONSENT' })
  code: string;

  @ApiProperty({
    description: '문제 설명',
    example: '개인정보 수집에 동의하는 칸이 보이지 않아요.',
  })
  message: string;

  @ApiProperty({ description: 'AI에 붙여 넣을 수정 요청' })
  fix: string;
}

export class HtmlFileSummaryDto {
  @ApiProperty({ description: 'HTML ID', format: 'uuid' })
  id: string;

  @ApiProperty({ description: '페이지 제목', example: '식단표 신청' })
  name: string;

  @ApiProperty({ description: '등록한 시각' })
  createdAt: Date;
}

export class HtmlFileListItemDto extends HtmlFileSummaryDto {
  @ApiProperty({ example: 1, description: '등록할 때 찾은 주의 사항의 수' })
  warningCount: number;

  @ApiProperty({
    description: '캠페인에서 쓰고 있거나 신청자가 봐서 지울 수 없으면 true',
  })
  inUse: boolean;
}

export class HtmlFilesQueryDto {
  @ApiPropertyOptional({ description: '쪽 번호', default: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page = 1;

  @ApiPropertyOptional({
    format: 'date',
    example: '2027-01-01',
    description: '이날부터 등록한 HTML. 한국 시간',
  })
  @IsOptional()
  @IsDay()
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2027-01-31',
    description: '이날까지 등록한 HTML. 한국 시간',
  })
  @IsOptional()
  @IsDay()
  to?: string;
}

export class HtmlFilePageDto {
  @ApiProperty({ description: '조건에 맞는 전체 수', example: 42 })
  total: number;

  @ApiProperty({ description: '쪽 번호', example: 1 })
  page: number;

  @ApiProperty({ description: '한 쪽에 보여주는 수', example: 20 })
  pageSize: number;

  @ApiProperty({ description: 'HTML 목록', type: [HtmlFileListItemDto] })
  items: HtmlFileListItemDto[];
}

export class DeleteHtmlFilesDto {
  @ApiProperty({ description: '지울 HTML의 ID', format: 'uuid', isArray: true })
  @ArrayNotEmpty({ message: '지울 페이지를 골라 주세요.' })
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids: string[];
}

export class DeletedCountDto {
  @ApiProperty({
    description: '지운 수. 그사이 캠페인에서 쓰기 시작한 HTML은 남긴다.',
    example: 3,
  })
  deleted: number;
}

export class HtmlFileDto extends HtmlFileSummaryDto {
  @ApiProperty({ description: '찾은 입력칸', type: [HtmlFieldDto] })
  fields: HtmlFieldDto[];

  @ApiProperty({ description: '주의할 점', type: [HtmlIssueDto] })
  warnings: HtmlIssueDto[];

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: '페이지에 적힌 모집 시작일. 찾지 못하면 null',
  })
  startDate: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: '페이지에 적힌 모집 마감일. 찾지 못하면 null',
  })
  deadline: string | null;
}

export class HtmlContentDto {
  @ApiProperty({ description: '등록한 HTML 원문' })
  content: string;
}

export class HtmlRejectedDto {
  @ApiProperty({ description: '상태 코드', example: 422 })
  statusCode: number;

  @ApiProperty({
    description: '문제 설명',
    example: '이 파일로는 신청을 받을 수 없어요.',
  })
  message: string;

  @ApiProperty({ description: '거부한 이유', type: [HtmlIssueDto] })
  errors: HtmlIssueDto[];
}
