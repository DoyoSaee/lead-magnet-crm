import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Channel } from '../generated/prisma/enums';

export class SubmissionsQueryDto {
  @ApiPropertyOptional({ description: '쪽 번호', default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page: number = 1;

  @ApiPropertyOptional({
    enum: Channel,
    enumName: 'Channel',
    description: '이 채널의 링크로 들어온 신청만',
  })
  @IsOptional()
  @IsEnum(Channel)
  channel?: Channel;
}

export class ExtraAnswerDto {
  @ApiProperty({ description: '질문', example: '운동 경험' })
  label: string;

  @ApiProperty({ description: '답', type: [String], example: ['가끔'] })
  values: string[];
}

export class SubmissionItemDto {
  @ApiProperty({ description: '신청 ID', format: 'uuid' })
  id: string;

  @ApiProperty({
    description: '이름',
    type: String,
    nullable: true,
    example: '김지우',
  })
  name: string | null;

  @ApiProperty({
    description: '연락처',
    type: String,
    nullable: true,
    example: '01012345678',
  })
  phone: string | null;

  @ApiProperty({
    description: '이메일',
    type: String,
    nullable: true,
    example: 'jiu@example.com',
  })
  email: string | null;

  @ApiProperty({ type: [ExtraAnswerDto], description: '추가 항목' })
  extra: ExtraAnswerDto[];

  @ApiProperty({
    description: '들어온 채널',
    enum: Channel,
    enumName: 'Channel',
  })
  channel: Channel;

  @ApiProperty({ description: '신청한 시각' })
  createdAt: Date;
}

export class SubmissionPageDto {
  @ApiProperty({ description: '신청 목록', type: [SubmissionItemDto] })
  items: SubmissionItemDto[];

  @ApiProperty({ example: 21, description: '조건에 맞는 전체 신청 수' })
  total: number;

  @ApiProperty({ description: '쪽 번호', example: 1 })
  page: number;

  @ApiProperty({ description: '한 쪽의 신청 수', example: 50 })
  pageSize: number;
}
