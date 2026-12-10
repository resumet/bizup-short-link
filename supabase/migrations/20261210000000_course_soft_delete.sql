-- 강의 삭제 (강의 관리)
-- 행은 남기고 deleted_at 으로 표시한다: 링크·트래킹 업로드·감사 기록이 강의를 참조한다.
-- 강의를 삭제하면 그 강의의 링크도 모두 삭제(deleted_at) 처리된다 → 짧은 주소는 즉시 404.
-- 삭제된 강의는 목록·선택지·외부 API 에서 빠지고, 같은 UUID 를 다시 가져오면 되살아난다(링크는 복구되지 않음).
alter table bzup.courses
  add column deleted_at timestamptz,
  add column deleted_by uuid;
