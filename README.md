# 리드마그넷 CRM 운영 시스템

## 실행 방법

Docker가 필요하고, 3000번과 5432번 포트가 비어 있어야 합니다.

```bash
git clone https://github.com/DoyoSaee/lead-magnet-crm.git
cd lead-magnet-crm
cp .env.example .env
docker compose up --build -d --wait
```

| 화면 | 주소 |
|---|---|
| 관리자 | http://localhost:3000 |
| API 문서 | http://localhost:3000/api/docs |

- 로그인 계정은 `.env`의 `ADMIN_EMAIL`, `ADMIN_PASSWORD`입니다. 기본값은 `admin@example.com` / `change-me-1234`입니다.
- 등록해 볼 HTML은 `samples` 폴더에 있습니다.
- 끄려면 `docker compose down`, 데이터까지 지우려면 `docker compose down -v`를 실행합니다.

다른 주소로 배포할 때는 `.env`의 `ADMIN_PASSWORD`를 바꾸고, `APP_ORIGIN`에 실제 `https` 주소를 끝의 `/` 없이 적습니다.

### 개발 서버로 실행

Node.js 24와 위에서 만든 `.env`가 필요합니다. 위에서 켠 앱이 있으면 `docker compose down`으로 먼저 끕니다.

```bash
docker compose up -d --wait db

# 터미널 1 (lead-magnet-crm 폴더)
cd backend && npm ci && npm run db:deploy && npm run start:dev

# 터미널 2 (lead-magnet-crm 폴더)
cd frontend && npm ci && npm run dev
```

## 테스트 방법

Node.js 24, Docker, 위에서 만든 `.env`가 필요합니다. 모든 테스트는 별도 DB를 쓰므로 실행 중인 앱의 데이터를 지우지 않습니다.

### 단위 테스트와 API 통합 테스트

```bash
docker compose up -d --wait db
cd backend
npm ci
npm test          # 단위 테스트
npm run test:e2e  # API 통합 테스트
```

### 브라우저 전체 흐름 테스트

`lead-magnet-crm` 폴더로 돌아와 실행합니다. 앱 전체를 3100번 포트에 따로 켜서 확인하고, 끝나면 지웁니다. 내려받은 파일을 확인할 때 `unzip` 명령을 씁니다(macOS에는 들어 있습니다).

```bash
cd e2e
npm ci
npx playwright install chromium
npm test
```
