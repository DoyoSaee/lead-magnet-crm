import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Channel } from '../generated/prisma/enums';

export class SubmissionsQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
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
  @ApiProperty({ example: '운동 경험' })
  label: string;

  @ApiProperty({ type: [String], example: ['가끔'] })
  values: string[];
}

export class SubmissionItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true, example: '김지우' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, example: '01012345678' })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'jiu@example.com' })
  email: string | null;

  @ApiProperty({ type: [ExtraAnswerDto], description: '추가 항목' })
  extra: ExtraAnswerDto[];

  @ApiProperty({ enum: Channel, enumName: 'Channel' })
  channel: Channel;

  @ApiProperty()
  createdAt: Date;
}

export class SubmissionPageDto {
  @ApiProperty({ type: [SubmissionItemDto] })
  items: SubmissionItemDto[];

  @ApiProperty({ example: 21, description: '조건에 맞는 전체 신청 수' })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 50 })
  pageSize: number;
}
