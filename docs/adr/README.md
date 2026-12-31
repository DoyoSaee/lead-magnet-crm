# 의사결정문서

| 번호 | 정한 것 | 한 줄 요약 |
|---|---|---|
| [0001](0001-form-data-collection.md) | HTML 폼의 데이터 수집 | HTML은 그대로 쓰고, 앱이 필드를 찾아 CRM 항목에 연결한다 |
| [0002](0002-metrics-definition.md) | 성과 지표의 정의 | 전환율은 신청한 방문자 ÷ 방문자로 계산한다 |
| [0003](0003-uploaded-html-isolation.md) | 등록한 HTML의 격리 | sandbox iframe과 CSP로 관리자 정보에 접근하지 못하게 한다 |
| [0004](0004-tech-stack.md) | 기술 스택 | Next.js, NestJS, Prisma, PostgreSQL |
| [0005](0005-auth-and-public-submission.md) | 인증과 공개 신청 API | DB 세션을 쓰고, 채널은 서버가 링크로 정한다 |
| [0006](0006-channel-distribution.md) | 채널 배포 방식 | 채널마다 다른 링크를 만들고 게시는 운영자가 한다 |

테이블 구조는 [데이터베이스 설계](../database.md), 구현하며 겪은 문제는 [TROUBLESHOOTING](../../TROUBLESHOOTING.md)에 있다.
