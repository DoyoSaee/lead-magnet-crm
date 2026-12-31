import {
  Injectable,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { isEmail } from 'class-validator';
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

  /**
   * 운영자 계정을 환경 변수와 같게 맞춘다. 이메일이나 비밀번호를 바꾸면
   * 이전 계정과 로그인은 더 쓸 수 없다.
   */
  async onApplicationBootstrap() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('ADMIN_EMAIL과 ADMIN_PASSWORD를 설정해야 합니다.');
    }
    this.dummyHash = await hashPassword(randomBytes(16).toString('hex'));
    const email = ADMIN_EMAIL.trim().toLowerCase();
    if (!isEmail(email)) {
      throw new Error('ADMIN_EMAIL이 이메일 형식이 아닙니다.');
    }
    const removeOthers = this.prisma.operator.deleteMany({
      where: { email: { not: email } },
    });
    const operator = await this.prisma.operator.findUnique({
      where: { email },
    });
    if (
      operator &&
      (await verifyPassword(ADMIN_PASSWORD, operator.passwordHash))
    ) {
      await removeOthers;
      return;
    }
    const passwordHash = await hashPassword(ADMIN_PASSWORD);
    // 새 계정을 만들지 못하면 이전 계정도 지우지 않는다.
    await this.prisma.$transaction([
      this.prisma.operator.upsert({
        where: { email },
        create: { email, passwordHash },
        update: { passwordHash, sessions: { deleteMany: {} } },
      }),
      removeOthers,
    ]);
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
      throw new UnauthorizedException('이메일 또는 비밀번호가 맞지 않아요.');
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
