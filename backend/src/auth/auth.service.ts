import {
  Injectable,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SESSION_TTL_MS } from './auth.constants';
import { OperatorDto } from './auth.dto';
import { hashPassword, verifyPassword } from './password';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  private dummyHash: string;

  constructor(private readonly prisma: PrismaService) {}

  /** 환경 변수의 운영자 계정을 만들고, 이미 있으면 비밀번호를 맞춘다. */
  async onApplicationBootstrap() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('ADMIN_EMAIL과 ADMIN_PASSWORD를 설정해야 합니다.');
    }
    this.dummyHash = await hashPassword(randomBytes(16).toString('hex'));
    const email = ADMIN_EMAIL.toLowerCase();
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    await this.prisma.operator.upsert({
      where: { email },
      create: { email, passwordHash },
      update: { passwordHash },
    });
  }

  async login(email: string, password: string) {
    const operator = await this.prisma.operator.findUnique({
      where: { email: email.toLowerCase() },
    });
    // 계정이 없어도 같은 시간이 걸리게 해서 계정 존재 여부를 숨긴다.
    const valid = await verifyPassword(
      password,
      operator?.passwordHash ?? this.dummyHash,
    );
    if (!operator || !valid) {
      throw new UnauthorizedException(
        '이메일 또는 비밀번호가 올바르지 않습니다.',
      );
    }

    const token = randomBytes(32).toString('base64url');
    await this.prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    await this.prisma.session.create({
      data: {
        tokenHash: hashToken(token),
        operatorId: operator.id,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });
    return { token, operator: { id: operator.id, email: operator.email } };
  }

  async findOperator(token: string): Promise<OperatorDto | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { operator: { select: { id: true, email: true } } },
    });
    return session && session.expiresAt > new Date() ? session.operator : null;
  }

  async logout(token: string) {
    await this.prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
}
