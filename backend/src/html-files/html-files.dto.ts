import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { CrmTarget } from './html-analyzer';

export class FieldOptionDto {
  @ApiProperty({ example: 'some' })
  value: string;

  @ApiProperty({ example: '가끔' })
  label: string;
}

export class HtmlFieldDto {
  @ApiProperty({ example: 'user_nm', description: '신청 데이터의 키' })
  key: string;

  @ApiProperty({ example: '성함' })
  label: string;

  @ApiProperty({ example: 'text' })
  type: string;

  @ApiProperty()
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
  @ApiProperty({ example: 'NO_CONSENT' })
  code: string;

  @ApiProperty({ example: '개인정보 수집에 동의하는 칸이 보이지 않아요.' })
  message: string;

  @ApiProperty({ description: 'AI에 붙여 넣을 수정 요청' })
  fix: string;
}

export class HtmlFileSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: '식단표 신청' })
  name: string;

  @ApiProperty()
  createdAt: Date;
}

export class HtmlFileListItemDto extends HtmlFileSummaryDto {
  @ApiProperty({ example: 1, description: '등록할 때 찾은 주의 사항의 수' })
  warningCount: number;
}

export class HtmlFileDto extends HtmlFileSummaryDto {
  @ApiProperty({ type: [HtmlFieldDto] })
  fields: HtmlFieldDto[];

  @ApiProperty({ type: [HtmlIssueDto] })
  warnings: HtmlIssueDto[];
}

export class HtmlRejectedDto {
  @ApiProperty({ example: 422 })
  statusCode: number;

  @ApiProperty({ example: '이 파일로는 신청을 받을 수 없어요.' })
  message: string;

  @ApiProperty({ type: [HtmlIssueDto] })
  errors: HtmlIssueDto[];
}
