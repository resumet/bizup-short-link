'use client';
// 강의 삭제: 함께 무효화되는 링크 안내 → 강의명 입력 확인 → 삭제
import { useEffect, useRef, useState } from 'react';
import { apiFetch, ApiError, newIdempotencyKey } from '@/lib/client/api';

interface PreviewLink { id: string; name: string; short_url: string; kind: string; status: 'active' | 'inactive' }
interface Preview { course: { id: string; name: string }; links: PreviewLink[]; etag: string }

export function CourseDeleteDialog({ courseId, onClose, onDeleted }: {
  courseId: string;
  onClose: () => void;
  onDeleted: (result: { name: string; deletedLinkCount: number }) => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [etag, setEtag] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef(newIdempotencyKey());

  const name = preview?.course.name ?? '';
  const matches = preview !== null && typed.trim() === name;

  async function load() {
    setLoadError(null);
    try {
      const r = await apiFetch<{ data: Preview }>(`/internal/admin/courses/${courseId}/delete-preview`);
      setPreview(r.body.data);
      // 응답 헤더 ETag 는 압축 과정에서 weak(W/) 로 바뀔 수 있어 본문 값을 쓴다
      setEtag(r.body.data.etag);
      keyRef.current = newIdempotencyKey();
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : '강의 정보를 불러오지 못했습니다.');
    }
  }

  useEffect(() => { void load(); }, [courseId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  async function remove() {
    if (!matches || !etag) return;
    setBusy(true);
    setError(null);
    try {
      const r = await apiFetch<{ data: { deleted_link_count: number } }>(`/internal/admin/courses/${courseId}`, {
        method: 'DELETE', ifMatch: etag, idempotencyKey: keyRef.current, body: { confirm_name: typed.trim() },
      });
      onDeleted({ name, deletedLinkCount: r.body.data.deleted_link_count });
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.code === 'PRECONDITION_FAILED') {
        setError('그 사이 강의 정보가 바뀌었습니다. 함께 삭제될 링크 목록을 다시 불러왔으니 확인 후 다시 시도해 주세요.');
        await load();
        return;
      }
      setError(e instanceof ApiError ? e.message : '삭제하지 못했습니다.');
    }
  }

  const links = preview?.links ?? [];
  const activeCount = links.filter((l) => l.status === 'active').length;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="course-delete-title">
      <div className="modal wide">
        <h2 id="course-delete-title">강의를 삭제할까요?</h2>
        {!preview && !loadError && <p className="muted"><span className="spinner" aria-hidden="true" />불러오는 중…</p>}
        {loadError && <p className="error" role="alert">{loadError}</p>}
        {preview && (
          <>
            <p><strong>{name}</strong></p>
            {links.length === 0 ? (
              <p className="muted">이 강의에 연결된 링크가 없습니다. 강의만 목록에서 사라집니다.</p>
            ) : (
              <>
                <p className="warn">
                  이 강의의 링크 <strong>{links.length}개</strong>가 함께 삭제되어 <strong>즉시 작동을 멈춥니다</strong>
                  {activeCount > 0 && <> (현재 사용 중 {activeCount}개)</>}. 이미 공유한 짧은 주소로 들어오면 &lsquo;찾을 수 없음&rsquo;이 표시되며, 되돌릴 수 없습니다.
                </p>
                <div className="modal-scroll">
                  <table className="table small">
                    <thead><tr><th>구분</th><th>링크 명칭</th><th>짧은 주소</th><th>상태</th></tr></thead>
                    <tbody>
                      {links.map((l) => (
                        <tr key={l.id}>
                          <td className="nowrap">{l.kind}</td>
                          <td className="col-name">{l.name}</td>
                          <td className="mono small nowrap">{l.short_url.replace(/^https?:\/\//, '')}</td>
                          <td>{l.status === 'active' ? <span className="pill on">사용</span> : <span className="pill off plain">중지</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <ul className="muted small">
              <li>강의는 강의 목록·링크 만들기·외부 API 강의 목록에서 사라집니다.</li>
              <li>삭제된 짧은 주소(코드)는 다시 발급되지 않습니다. 변경 이력·조회수 기록은 보관됩니다.</li>
              <li>가져온 강의는 강의정보 가져오기로 다시 추가할 수 있지만, 삭제된 링크는 복구되지 않습니다.</li>
            </ul>
            <form className="form" onSubmit={(e) => { e.preventDefault(); void remove(); }}>
              <label>
                확인을 위해 강의명 <strong>{name}</strong> 을(를) 그대로 입력해 주세요.
                <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" disabled={busy} aria-invalid={typed !== '' && !matches} />
              </label>
              {typed !== '' && !matches && <p className="muted small" style={{ margin: 0 }}>강의명이 일치하지 않습니다.</p>}
              {error && <p className="error" role="alert">{error}</p>}
              <div className="modal-actions">
                <button type="button" className="button secondary" onClick={onClose} disabled={busy}>취소</button>
                <button type="submit" className="button danger" disabled={!matches || busy}>
                  {busy && <span className="spinner" aria-hidden="true" />}
                  {links.length ? `강의와 링크 ${links.length}개 삭제` : '강의 삭제'}
                </button>
              </div>
            </form>
          </>
        )}
        {!preview && (
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={onClose}>닫기</button>
          </div>
        )}
      </div>
    </div>
  );
}
