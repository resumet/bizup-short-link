-- 공용 링크: 강의에 속하지 않는 링크 (links.course_id is null)
-- - 공용 링크는 유형 없는 일반 링크만 (유형 링크는 강의당 유형별 1개 규칙이 강의를 전제로 한다)
-- - 강의 → 공용 변경 금지는 기존 links_guard_immutable 트리거가 보장한다
do $$
begin
  if exists (select 1 from bzup.links where course_id is null and type_key is not null) then
    raise exception '강의 없이 유형이 지정된 링크가 있어 중단합니다. 먼저 해당 링크에 강의를 지정해 주세요.';
  end if;
end $$;

alter table bzup.links add constraint links_global_untyped
  check (course_id is not null or type_key is null);

-- 공용 링크 생성 시 중복 검토 기록에는 강의가 없다
alter table bzup.generation_reviews alter column resolved_course_id drop not null;
