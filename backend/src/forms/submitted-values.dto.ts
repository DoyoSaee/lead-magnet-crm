import { ApiProperty } from '@nestjs/swagger';
import { registerDecorator, type ValidationOptions } from 'class-validator';
import type { SubmittedValues } from './submission-parser';

function isSubmittedValues(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (list) =>
        Array.isArray(list) && list.every((item) => typeof item === 'string'),
    )
  );
}

function IsSubmittedValues(options?: ValidationOptions) {
  return (target: object, propertyName: string) =>
    registerDecorator({
      name: 'isSubmittedValues',
      target: target.constructor,
      propertyName,
      options: { message: '입력값의 형식이 올바르지 않습니다.', ...options },
      validator: { validate: isSubmittedValues },
    });
}

export class SubmittedValuesDto {
  @ApiProperty({
    description: '입력칸의 키와 값 목록',
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' } },
    example: { user_nm: ['김지우'], tel: ['010-1234-5678'] },
  })
  @IsSubmittedValues()
  values: SubmittedValues;
}
