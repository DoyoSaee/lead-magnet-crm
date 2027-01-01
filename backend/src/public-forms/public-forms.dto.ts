import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { SubmittedValuesDto } from '../forms/submitted-values.dto';

export class PublicFormDto {
  @ApiProperty({
    format: 'uuid',
    description: '지금 보여주는 페이지. 방문을 기록할 때 함께 보낸다.',
  })
  pageId: string;

  @ApiProperty({
    description: '신청 페이지 제목',
    example: '4주 다이어트 식단표 무료 배포',
  })
  title: string;

  @ApiProperty({ description: '모집이 끝났는지' })
  closed: boolean;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: '아직 모집 전이면 시작일. 지금 신청할 수 있으면 null',
  })
  opensOn: string | null;
}

export class VisitDto {
  @ApiProperty({
    format: 'uuid',
    description:
      '브라우저가 만드는 방문 ID. 재시도하거나 30분 안에 다시 열면 같은 값을 보낸다.',
  })
  @IsUUID()
  visitId: string;

  @ApiProperty({
    format: 'uuid',
    description: '방문자가 본 페이지. 신청을 이 페이지의 질문으로 확인한다.',
  })
  @IsUUID()
  pageId: string;
}

export class SubmissionDto extends SubmittedValuesDto {
  @ApiProperty({ format: 'uuid', description: '기록한 방문 ID' })
  @IsUUID()
  visitId: string;
}
