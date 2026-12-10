# 대시보드 담당자 전달: 공용 링크(강의 없음) 발급

BZUP Link에서 어느 강의에도 속하지 않는 **공용 링크**를 만들 수 있게 되었습니다.
회사 소개, 공지, 상시 이벤트처럼 특정 강의와 무관한 짧은 주소에 씁니다.
공식 명세: https://bizup.im/docs/api#global · https://bizup.im/openapi.yaml (`POST /api/v1/links`)

## 1. 기존 기능은 바뀌지 않습니다

- 무료단톡방(`free_chat`)은 지금처럼 `POST /api/v1/short-links`를 씁니다. 기본 랜딩 QR(`landing`)·결제페이지 QR(`payment`) 유형은 폐지되었습니다(`dashboard-short-link-type-key-handoff.md` 참고).
- 공용 링크는 **새 기능을 붙일 때만** 아래대로 구현합니다.

## 2. 규칙

| 항목 | 내용 |
| --- | --- |
| 호출 | `POST /api/v1/links` (유형 API `/api/v1/short-links`가 아님) |
| 공용 지정 | 본문에 `"course_id": null`을 **명시**. 키를 빠뜨리면 422 `COURSE_REQUIRED` |
| 유형 | 지정할 수 없음. 공용 링크는 유형 없는 일반 링크만 가능 |
| 강의 이동 | BZUP Link 관리 화면에서 공용 → 강의로 옮길 수 있음. 강의 → 공용은 불가 |
| 권한 | API 키 권한 `links:create` (기존 키 그대로) |
| 헤더 | `Idempotency-Key` **필수** (요청마다 새 UUID, 재시도 때는 같은 값) |

주의: `/api/v1/short-links`에 `course_id: null`을 보내면 422 `GLOBAL_LINK_TYPED`입니다. 공용 링크에 유형(`free_chat`)을 붙일 수 없습니다.

## 3. 호출 방법 (서버에서만)

```bash
curl -X POST https://bizup.im/api/v1/links \
  -H "Authorization: Bearer $BZUP_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 3b0c1c8e-6a51-4c1e-9d2f-0f6a2b7c9e11" \
  -d '{"course_id":null,"name":"비즈업 회사 소개","destination_url":"https://bizupclass.com/about"}'
```

- 성공(201): `data.short_url`이 짧은 주소, `data.id`가 링크 ID, `data.course_id`는 `null`
- 응답 형식이 유형 API와 다릅니다: 유형 API는 최상위 `short_url`, 이 API는 `data.short_url`

### 같은 목적지 주소가 이미 있을 때 (409 `DUPLICATE_DESTINATION`)

유형 API와 달리, 이 API는 같은 목적지를 가진 링크가 이미 있으면 바로 만들지 않고 확인을 요구합니다.

1. 응답 `error.details.duplicate_groups`에 기존 링크가 들어 있습니다. 사용자에게 "같은 주소의 링크가 이미 있습니다"라고 보여 주고, 기존 링크를 쓸지 새로 만들지 고르게 합니다.
2. 새로 만들기를 고르면, **같은 본문**에 아래 두 필드를 더해 **새 `Idempotency-Key`**로 다시 보냅니다.
   - `"review_token": error.details.review_token`
   - `"duplicate_decision": "create_new"`
3. 토큰은 10분 동안 유효합니다. 만료되면 처음부터 다시 요청합니다. 그 사이 상황이 바뀌면 409 `DUPLICATE_REVIEW_CHANGED`와 새 토큰이 오며, 다시 확인을 받습니다.

확인 화면을 만들지 않으려면, 409가 오면 "같은 주소의 링크가 이미 있습니다. BZUP Link에서 확인해 주세요"라고 안내하고 멈춰도 됩니다.

### 오류 처리

| 상태 | 코드 | 대시보드 처리 |
| --- | --- | --- |
| 409 | `DUPLICATE_DESTINATION` | 위 확인 절차 |
| 409 | `IDEMPOTENCY_KEY_REUSED` | 같은 키를 다른 본문에 씀. 새 UUID로 다시 요청 |
| 422 | `COURSE_REQUIRED` | `course_id`를 빠뜨림. `null`을 명시했는지 확인 |
| 422 | `VALIDATION_ERROR` / `INVALID_DESTINATION_URL` | 이름(1~120자)·주소(http/https 전체 주소) 확인 |
| 422 | `FORBIDDEN_DESTINATION` | bizup.im 자신을 목적지로 지정함 |
| 401 / 403 / 429 | `INVALID_API_KEY` / `INSUFFICIENT_SCOPE` / `RATE_LIMITED` | 키·권한 확인, 429는 `Retry-After` 후 재시도 |

## 4. 대시보드 수정 체크리스트

- [ ] 공용 링크 발급 화면(또는 버튼)을 강의 선택과 분리해 추가. 강의 선택 없이 이름·목적지만 입력
- [ ] 서버에서 `POST /api/v1/links` 호출, `course_id: null` 명시, `Idempotency-Key` 헤더 포함
- [ ] 응답의 `data.short_url`·`data.id`를 저장 (나중에 조회·관리에 씀)
- [ ] 409 `DUPLICATE_DESTINATION` 처리 (확인 후 재요청 또는 안내 후 중단)
- [ ] 유형 API(`/api/v1/short-links`) 호출부에는 `course_id: null`이 절대 들어가지 않게 확인
- [ ] API 키는 서버 환경변수에만 보관
