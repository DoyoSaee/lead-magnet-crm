# ADR 0004. 기술 스택

- 상태: 확정
- 날짜: 2026-12-31

## 결정

- 화면: Next.js, TypeScript, Tailwind CSS, shadcn/ui
- 서버: NestJS, Prisma, Swagger
- DB: PostgreSQL
- 테스트: Jest, Playwright
- 실행: Docker Compose
- 화면은 스마트폰 너비를 먼저 맞춘다. 배포 링크가 SNS에 게시되어 대부분 스마트폰에서 열린다고 가정한다.

## 이유

- 화면과 서버를 모두 TypeScript로 작성한다.
- 인증, 신청 처리, 집계를 NestJS 모듈로 나누고, 필수 제출물인 API 문서를 Swagger로 코드에서 생성한다.
- Prisma는 DB 구조를 스키마 파일 하나에 모으고 마이그레이션을 SQL로 남긴다. 집계는 SQL을 직접 작성한다.

## 검토한 대안

- **Next.js 하나로 구현:** 설정은 가장 적지만 API 문서화와 서버 구조 분리를 직접 해야 한다.
- **Spring Boot와 Next.js:** 두 언어의 빌드와 실행 환경을 함께 관리해야 한다.
- **TypeORM:** Prisma와 역할이 같아 하나만 사용한다.

## 결과

- 앱이 두 개라 로컬 실행과 배포 설정이 늘어난다.
