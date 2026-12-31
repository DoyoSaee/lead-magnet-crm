import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ description: '이메일', example: 'admin@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '비밀번호', example: 'change-me-1234' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password: string;
}

export class OperatorDto {
  @ApiProperty({ description: '운영자 ID', format: 'uuid' })
  id: string;

  @ApiProperty({ description: '이메일', example: 'admin@example.com' })
  email: string;
}
