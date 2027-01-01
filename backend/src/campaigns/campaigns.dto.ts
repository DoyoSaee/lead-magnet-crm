import {
  ApiProperty,
  ApiPropertyOptional,
  IntersectionType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsDay } from '../forms/deadline';
import { MAPPING_TARGETS, type MappingTarget } from '../forms/field-mapping';
import { SubmittedValuesDto } from '../forms/submitted-values.dto';
import { Channel, DedupField } from '../generated/prisma/enums';
import { HtmlFileDto } from '../html-files/html-files.dto';

export class CampaignBasicsDto {
  @ApiProperty({ description: '캠페인 이름', example: '1월 식단표 이벤트' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: '캠페인 이름을 입력해 주세요.' })
  @MaxLength(100, { message: '캠페인 이름은 100자까지 쓸 수 있어요.' })
  name: string;

  @ApiProperty({ format: 'uuid', description: '등록한 HTML' })
  @IsUUID(undefined, { message: '신청 페이지를 골라 주세요.' })
  htmlFileId: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2027-01-05',
    description:
      '모집 시작일. 한국 시간으로 그날 0시부터 신청을 받는다. 없으면 공개하자마자 받는다. 수정할 때 빼면 그대로 두고, null이면 없앤다.',
  })
  @IsOptional()
  @IsDay('시작일을 확인해 주세요.')
  startDate?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2027-01-10',
    description:
      '모집 마감일. 한국 시간으로 그날 밤 12시까지 신청을 받는다. 수정할 때 빼면 그대로 두고, null이면 없앤다.',
  })
  @IsOptional()
  @IsDay('마감일을 확인해 주세요.')
  deadline?: string | null;
}

/** 새 HTML과, 그 HTML로 해 본 테스트 신청 */
export class UpdatePageDto extends IntersectionType(
  CampaignBasicsDto,
  SubmittedValuesDto,
) {}

export class FieldMappingDto {
  @ApiProperty({ description: '입력칸의 키', example: 'user_nm' })
  @IsString()
  key: string;

  @ApiProperty({ description: '저장할 CRM 항목', enum: MAPPING_TARGETS })
  @IsIn(MAPPING_TARGETS)
  target: MappingTarget;
}

export class UpdateMappingDto {
  @ApiProperty({
    type: [FieldMappingDto],
    description: '저장할 입력칸. 빠진 입력칸은 저장하지 않는다.',
  })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => FieldMappingDto)
  mapping: FieldMappingDto[];

  @ApiProperty({
    enum: DedupField,
    enumName: 'DedupField',
    nullable: true,
    description: '중복 신청을 확인할 항목. 배포하려면 필요하다.',
  })
  @ValidateIf((_, value) => value !== null)
  @IsIn(Object.values(DedupField))
  dedupField: DedupField | null;
}

export class ChannelLinkDto {
  @ApiProperty({ description: '채널', enum: Channel, enumName: 'Channel' })
  channel: Channel;

  @ApiProperty({
    description: '배포 링크 주소',
    example: 'http://localhost:3000/f/3f9a1c07be',
  })
  url: string;
}

export class UpdateClosedDto {
  @ApiProperty({ description: '모집을 끝내면 true, 다시 받으면 false' })
  @IsBoolean()
  closed: boolean;
}

export class CampaignSummaryDto {
  @ApiProperty({ description: '캠페인 ID', format: 'uuid' })
  id: string;

  @ApiProperty({ description: '캠페인 이름', example: '1월 식단표 이벤트' })
  name: string;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: '배포한 시각. null이면 작성 중',
  })
  publishedAt: Date | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: '모집 시작일. 정하지 않았으면 null',
  })
  startDate: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: '모집 마감일. 정하지 않았으면 null',
  })
  deadline: string | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: '모집을 직접 끝낸 시각. 끝내지 않았으면 null',
  })
  closedAt: Date | null;

  @ApiProperty({
    description: '직접 끝냈거나 마감일이 지나 새 신청을 받지 않으면 true',
  })
  closed: boolean;

  @ApiProperty({
    description: '시작일이 오지 않아 아직 신청을 받지 않으면 true',
  })
  upcoming: boolean;

  @ApiProperty({ description: '만든 시각' })
  createdAt: Date;
}

export class CampaignDto extends CampaignSummaryDto {
  @ApiProperty({ description: '등록한 HTML', type: HtmlFileDto })
  htmlFile: HtmlFileDto;

  @ApiProperty({ description: '입력칸 연결', type: [FieldMappingDto] })
  mapping: FieldMappingDto[];

  @ApiProperty({
    description: '중복 신청을 확인할 항목',
    enum: DedupField,
    enumName: 'DedupField',
    nullable: true,
  })
  dedupField: DedupField | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: '테스트 신청에 성공한 시각',
  })
  testedAt: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: '공개한 뒤 페이지를 마지막으로 바꾼 시각',
  })
  pageChangedAt: Date | null;

  @ApiProperty({
    type: [ChannelLinkDto],
    description: '채널별 배포 링크. 배포하기 전에는 비어 있다.',
  })
  links: ChannelLinkDto[];
}

export class TestSubmissionResultDto {
  @ApiPropertyOptional({ description: '이름', type: String, nullable: true })
  name: string | null;

  @ApiPropertyOptional({ description: '연락처', type: String, nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ description: '이메일', type: String, nullable: true })
  email: string | null;

  @ApiProperty({
    description: '추가 항목의 키와 값',
    type: 'object',
    additionalProperties: {
      oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    },
  })
  extra: Record<string, string | string[]>;
}
