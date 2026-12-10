// 전환형 짧은 주소 유형: 빈 칸으로 만들고 나중에 채우기 · 강의+유형으로 전환 (API)
import { beforeEach, describe, expect, it } from 'vitest';
import { setupDb } from './helpers/db';
import { AppError } from '@/lib/errors';
import type { ApiPrincipal, UserPrincipal } from '@/lib/auth/principal';
import {
  createTypedShortLink, getTypedLinkState, listShortLinkTypes, setTypedSlot, switchTypedSlot,
} from '@/lib/services/short-links';
import { getLinkRevisions, parsePatchBody, patchLink, getLink } from '@/lib/services/links';
import { listLinks } from '@/lib/services/link-query';

type Env = Awaited<ReturnType<typeof setupDb>>;
let env: Env;
let owner: UserPrincipal;
let api: ApiPrincipal;
let course: string;
let n = 0;

const CHAT = 'https://open.kakao.com/o/abc123';
const LIVE = 'https://www.youtube.com/live/xyz';
const LIVE2 = 'https://www.youtube.com/live/next';
const ZOOM = 'https://zoom.us/j/123456789';

const ctx = () => ({ idempotencyKey: crypto.randomUUID(), requestId: `r${++n}`, apiBase: '/api/v1' as const });
const target = (over: Record<string, unknown> = {}) => ({ course_id: course, type_key: 'free_chat', ...over });
async function err(p: Promise<unknown>): Promise<AppError> {
  try { await p; } catch (e) { if (e instanceof AppError) return e; throw e; }
  throw new Error('expected error');
}
async function create(over: Record<string, unknown> = {}) {
  return createTypedShortLink(env.db, api, { ...target(), name: '무료단톡방', slot_urls: { chat: CHAT }, ...over }, ctx());
}
async function redirectTarget() {
  const [r] = await env.db.query<{ destination_url: string }>(
    `select destination_url from bzup.links where course_id = $1 and type_key = 'free_chat' and deleted_at is null`, [course]);
  return r.destination_url;
}

beforeEach(async () => {
  env = await setupDb();
  owner = await env.addUser('owner');
  api = (await env.addApiKey(owner, ['links:create', 'links:read', 'links:update'])).principal;
  course = await env.addCourse('A 강의');
});

describe('전환형 유형', () => {
  it('기본 free_chat 유형: chat·youtube·zoom 구성이 유형 조회에 보인다', async () => {
    const t = (await listShortLinkTypes(env.db, api)).find((x) => x.key === 'free_chat')!;
    expect(t).toMatchObject({ label: '무료단톡방', active: true });
    expect(t.slots!.map((s) => s.key)).toEqual(['chat', 'youtube', 'zoom']);
  });

});

