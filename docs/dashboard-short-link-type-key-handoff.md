# 대시보드 담당자 전달: 짧은 주소 유형 정리 (무료단톡방만 유지)

BZUP Link 짧은 주소 API의 유형(`type_key`)을 **`free_chat`(무료단톡방) 하나만** 남기고 정리했습니다.
공식 명세: https://bizup.im/docs/api · https://bizup.im/openapi.yaml

## 1. 바뀐 점

| 유형 | 버튼 | 이후 |
| --- | --- | --- |
| `free_chat` | 무료단톡방 발급·전환 | **그대로 사용** (단톡방 → 유튜브 라이브 → 줌 라이브 전환) |
| `landing` | 기본 랜딩 QR 발급 | **폐지**. 발급 요청 시 422 `UNKNOWN_LINK_TYPE` |
| `payment` | 결제페이지 QR 발급 | **폐지**. 발급 요청 시 422 `UNKNOWN_LINK_TYPE` |

- 새 유형은 추가하지 않으며, 유형 추가 요청도 받지 않습니다.
- 대시보드의 **기본 랜딩 QR 발급·결제페이지 QR 발급 버튼은 내려 주세요.**

## 2. 이미 발급한 기본 랜딩 QR·결제페이지 QR 주소

- **삭제하지 않았습니다. 짧은 주소와 목적지는 그대로이고, 이미 배포한 QR도 계속 동작합니다.**
- 유형 정보만 지워 BZUP Link의 일반 링크(강의 연결 유지)가 되었습니다.
- 대시보드 입력란에 저장된 짧은 주소는 그대로 두어도 됩니다.
- 다만 API로 "강의 + 유형"으로 찾을 수 없게 되었습니다. 목적지 변경 등은 BZUP Link 관리 화면에서 합니다.

## 3. 무료단톡방 (그대로)

```bash
# 만들기 (유튜브·줌은 비워 둠)
curl -X POST https://bizup.im/api/v1/short-links \
  -H "Authorization: Bearer $BZUP_API_KEY" -H "Content-Type: application/json" \
  -d '{"course_id":"강의 UUID","type_key":"free_chat","name":"AI 수익화 클래스 무료단톡방",
       "slot_urls":{"chat":"https://open.kakao.com/o/abc123","youtube":null,"zoom":null}}'

# 유튜브 주소 채우고 바로 전환
curl -X PUT https://bizup.im/api/v1/short-links/slots \
  -H "Authorization: Bearer $BZUP_API_KEY" -H "Content-Type: application/json" \
  -d '{"course_id":"강의 UUID","type_key":"free_chat","slot":"youtube","destination_url":"https://youtube.com/live/xxxx","activate":true}'

# 줌으로 전환 (주소가 채워져 있어야 함)
curl -X POST https://bizup.im/api/v1/short-links/switch \
  -H "Authorization: Bearer $BZUP_API_KEY" -H "Content-Type: application/json" \
  -d '{"course_id":"강의 UUID","type_key":"free_chat","slot":"zoom"}'

# 현재 상태 조회
curl "https://bizup.im/api/v1/short-links?course_id=강의 UUID&type_key=free_chat" \
  -H "Authorization: Bearer $BZUP_API_KEY"
```

- 발급 성공(201): `short_url` 사용
- 같은 강의에 이미 있음(409 `LINK_TYPE_EXISTS`): `error.details.short_url` 사용
- 빈 주소로 전환하거나 연결 중인 주소를 비우면 409 `SLOT_EMPTY`
- 그 외 오류: `error.code`로 안내 (`UNKNOWN_LINK_TYPE`, `COURSE_NOT_ACTIVE`, `VALIDATION_ERROR` 등)
- API 키는 서버 환경변수에만 보관하고, 호출도 서버에서 합니다.

자세한 내용: https://bizup.im/docs/api#switch
