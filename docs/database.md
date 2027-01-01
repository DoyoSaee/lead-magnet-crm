# 데이터베이스 설계

- 상태: 확정

## 관계

```mermaid
erDiagram
    operators ||--o{ sessions : has
    html_files ||--o{ forms : "used by"
    campaigns ||--o| forms : has
    campaigns ||--o{ channel_links : has
    channel_links ||--o{ visits : receives
    html_files ||--o{ visits : "seen in"
    visits ||--o{ submissions : produces
    campaigns ||--o{ submissions : collects
```

## 테이블

| 테이블 | 주요 열 | 제약 |
|---|---|---|
| `operators` 운영자 | `email`, `password_hash` | `email` 유일 |
| `sessions` 로그인 | `token_hash`, `operator_id`, `expires_at` | `token_hash` 유일 |
| `html_files` 등록한 HTML | `name`, `content`, `fields`(JSONB), `warnings`(JSONB), `start_date`(DATE), `deadline`(DATE) | |
| `campaigns` 캠페인 | `name` | |
| `forms` 신청 폼 | `campaign_id`, `html_file_id`, `field_mapping`(JSONB), `dedup_field`, `tested_at`, `published_at`, `start_date`(DATE), `deadline`(DATE), `closed_at`, `page_changed_at` | `campaign_id` 유일 |
| `channel_links` 배포 링크 | `campaign_id`, `channel`, `slug` | (`campaign_id`, `channel`) 유일, `slug` 유일 |
| `visits` 방문 | `id`(방문 ID), `channel_link_id`, `visitor_id`, `html_file_id` | (`channel_link_id`, `visitor_id`) 색인 |
| `submissions` 신청 | `campaign_id`, `visit_id`, `dedup_key`, `name`, `phone`, `email`, `extra`(JSONB) | (`campaign_id`, `dedup_key`) 유일 |

모든 테이블에 `id`와 `created_at`을 둡니다.

- `channel`: `INSTAGRAM`, `X`, `YOUTUBE`, `THREADS`
- `dedup_field`: `PHONE`, `EMAIL`
- `tested_at`: 테스트 신청에 성공한 시각. 배포하기 전에는 HTML이나 필드 연결을 바꾸면 비우고, 배포한 뒤에는 바꾼 페이지를 확인한 시각을 넣습니다.
- `published_at`: 배포한 시각. 값이 있으면 이미 받는 질문을 빼거나 바꿀 수 없습니다.
- `page_changed_at`: 배포한 뒤 페이지를 마지막으로 바꾼 시각.
- `visits.html_file_id`: 방문자가 본 페이지. 한 번 기록하면 바뀌지 않아서, 어떤 질문으로 확인할지 정하고 그때의 HTML 원문을 찾을 수 있습니다.
- `forms.start_date`: 모집 시작일. 그날 0시(한국 시간)부터 방문과 신청을 받습니다. 비어 있으면 공개하자마자 받습니다.
- `forms.deadline`: 모집 마감일. 그날 밤 12시(한국 시간)가 지나면 새 방문과 신청을 받지 않습니다.
- `closed_at`: 모집 끝내기를 누른 시각. 값이 있으면 마감일과 상관없이 새 방문과 신청을 받지 않습니다. 다시 모집하면 비웁니다.
- `html_files.start_date`, `html_files.deadline`: HTML에 적힌 모집 기간. 캠페인을 만들 때 시작일과 마감일을 미리 채우는 데 씁니다.

## 설계 이유

- HTML은 파일 저장소 대신 데이터베이스에 저장합니다. 이유는 [ADR 0008](../ADR.md#0008-올린-html-보관)에 있습니다.
- 신청의 채널은 `visits`와 `channel_links`를 따라 구합니다. 같은 값을 두 곳에 저장하지 않습니다.
- 캠페인을 지우면 신청 폼, 배포 링크, 방문, 신청이 함께 지워집니다(`ON DELETE CASCADE`). 여러 캠페인이 함께 쓸 수 있는 `html_files`는 남깁니다. 지우는 동안 들어온 방문이나 신청이 주인 없이 남지 않게 DB의 규칙으로 처리합니다.
- `submissions.campaign_id`는 방문을 따라가면 알 수 있지만, 캠페인 단위의 중복 제약을 걸기 위해 함께 저장합니다. 값은 서버가 배포 링크로 정합니다.
- 집계 결과는 따로 저장하지 않고 조회할 때 계산합니다.
- 질문이 늘어나도 테이블은 바뀌지 않습니다. 이름, 연락처, 이메일만 열로 두고 나머지 답은 `submissions.extra`에 JSON으로 저장합니다.
