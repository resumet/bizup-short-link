-- 짧은 주소 유형은 free_chat(무료단톡방, 단톡방 → 유튜브 라이브 → 줌 라이브 전환) 하나만 남긴다.
-- landing(기본 랜딩 QR)·payment(결제페이지 QR)·aftersales 등 나머지 유형은 제거한다.
-- 그 유형으로 발급된 링크는 삭제하지 않고 유형 정보만 지워 일반 링크로 유지한다
-- (짧은 주소·목적지·강의·명칭·조회수·이력 그대로, 이미 배포한 QR 도 계속 동작).

-- 1) 유형 정보 제거 + 링크별 변경 이력(시스템)
with prev as (
  select id, workspace_id, type_key
    from bzup.links
   where type_key is not null and type_key <> 'free_chat'
   for update
), upd as (
  update bzup.links l
     set type_key = null, version = l.version + 1,
         updated_by_type = 'system', updated_by_id = null, updated_by_label = '시스템',
         updated_at = clock_timestamp()
    from prev
   where l.id = prev.id
  returning l.id, l.workspace_id, l.version, l.updated_at
)
insert into bzup.link_revisions
  (workspace_id, link_id, version, action, changed_fields, before_snapshot, after_snapshot,
   actor_type, actor_id, actor_label_snapshot, reason, created_at)
select upd.workspace_id, upd.id, upd.version, 'updated', array['type_key'],
       jsonb_build_object('type_key', prev.type_key), jsonb_build_object('type_key', null),
       'system', null, '시스템', '유형 제거: 일반 링크로 전환', upd.updated_at
  from upd join prev on prev.id = upd.id;

-- 2) free_chat 외 유형 삭제 (이제 참조하는 링크가 없다)
delete from bzup.short_link_types where key <> 'free_chat';

-- 3) 앞으로도 free_chat 하나만
alter table bzup.short_link_types add constraint short_link_types_only_free_chat check (key = 'free_chat');
alter table bzup.links add constraint links_type_key_only_free_chat check (type_key is null or type_key = 'free_chat');
