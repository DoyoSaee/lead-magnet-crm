import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { SubmittedValuesDto } from '../forms/submitted-values.dto';

export class PublicFormDto {
  @ApiProperty({ example: '4주 다이어트 식단표 무료 배포' })
  title: string;
}

export class VisitDto {
  @ApiProperty({
    format: 'uuid',
    description:
      '페이지를 열 때마다 만드는 값. 재시도할 때는 같은 값을 보낸다.',
  })
  @IsUUID()
  visitId: string;
}

export class SubmissionDto extends SubmittedValuesDto {
  @ApiProperty({ format: 'uuid', description: '기록한 방문 ID' })
  @IsUUID()
  visitId: string;
}
