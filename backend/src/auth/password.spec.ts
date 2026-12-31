import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('맞는 비밀번호만 통과시킨다', async () => {
    const hash = await hashPassword('correct');
    expect(await verifyPassword('correct', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });

  it('같은 비밀번호도 매번 다른 값으로 저장한다', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });
});
