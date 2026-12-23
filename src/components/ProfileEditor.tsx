'use client';

import { useEffect, useRef, useState } from 'react';
import { BirthFields, FormSection } from './BirthFields';
import { BIRTH_FIELD_ORDER, checkDraft, toDraft, type BirthDraft } from '@/lib/birthDraft';
import { PROFILE_TTL_DAYS, type StoredProfile } from '@/lib/profiles';
import type { SajuInput } from '@/lib/saju/types';

interface Props {
  /** 수정이면 고칠 카드, 추가면 undefined */
  editing?: StoredProfile;
  onSave: (input: SajuInput, memo: string | undefined) => Promise<void>;
  onDelete?: () => Promise<void>;
  onCancel: () => void;
}

/**
 * 카드 추가·수정 화면.
 *
 * 적는 중인 값은 여기서 쥐고 있고, 저장에 실패해도 화면을 떠나지 않으므로 그대로 남는다.
 */
export function ProfileEditor({ editing, onSave, onDelete, onCancel }: Props) {
  const [draft, setDraft] = useState<BirthDraft>(() => toDraft(editing?.input));
  const [memo, setMemo] = useState(editing?.memo ?? '');
  /** 한 번 저장을 눌러 본 뒤부터 오류를 보여 준다. 적기도 전에 빨갛게 만들지 않는다 */
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 카드 테이블을 통째로 바꿔 끼우는 화면이라 누른 버튼이 사라진다. 읽기 시작할 자리로 초점을 옮긴다.
  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const errors = (submitted && checkDraft(draft).errors) || {};
  const errorCount = Object.keys(errors).length;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setError('');

    const checked = checkDraft(draft);
    if (checked.errors) {
      const first = BIRTH_FIELD_ORDER.find((field) => checked.errors[field]);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    setBusy(true);
    try {
      await onSave(checked.input, memo.trim() || undefined);
    } catch (err) {
      setError((err as Error)?.message ?? '저장하지 못했습니다.');
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    if (!confirm(`「${editing?.label}」 카드를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    setError('');
    try {
      await onDelete();
    } catch (err) {
      setError((err as Error)?.message ?? '삭제하지 못했습니다.');
      setBusy(false);
    }
  }

  return (
    <main>
      <button
        type="button"
        onClick={onCancel}
        className="link-quiet inline-flex min-h-11 items-center text-help"
      >
        ← 카드 테이블로 돌아가기
      </button>

      <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-page outline-none">
        {editing ? '카드 수정' : '카드 추가'}
      </h2>
      <p className="mt-1 text-body text-muted">
        {editing
          ? '저장된 내용을 불러왔습니다. 고칠 부분만 바꿔 주세요.'
          : '사주를 볼 사람의 출생 정보를 입력해 주세요.'}
      </p>

      <form onSubmit={handleSubmit} noValidate className="card mt-6">
        <BirthFields
          draft={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          errors={errors}
        />

        <FormSection title="메모 (선택)">
          <div>
            <label className="sr-only" htmlFor="profile-memo">메모</label>
            <input
              id="profile-memo"
              className="field"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="직속 상사 / 같은 팀 후임"
              maxLength={40}
              autoComplete="off"
              aria-describedby="memo-help"
            />
            <p id="memo-help" className="mt-2 text-meta text-muted">
              카드 앞면에 그대로 보이니 민감한 내용은 적지 마세요.
            </p>
          </div>
        </FormSection>

        <section className="form-section">
          <h3 className="text-label">개인정보는 이렇게 다뤄요</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-help text-muted">
            <li>카드는 지금 쓰는 브라우저에만 저장됩니다. 다른 기기나 브라우저에서는 보이지 않습니다.</li>
            {PROFILE_TTL_DAYS !== null && (
              <li>
                {PROFILE_TTL_DAYS}일 동안 쓰지 않은 카드는 다음에 접속할 때 만들어 둔 사주풀이와 함께
                지워집니다. 사주나 궁합을 보거나 카드를 고치면 기간을 다시 셉니다.
              </li>
            )}
            <li>
              궁합 계산이나 풀이를 요청할 때는 이름과 출생 정보를 서버로 보내고, 풀이는
              AI(Google Gemini)에도 전달합니다. 서버에는 저장하지 않습니다.
            </li>
          </ul>
        </section>

        {(error || errorCount > 0) && (
          <div role="alert" className="notice notice-error mt-6 text-body">
            {error || '입력하지 않았거나 확인이 필요한 항목이 있습니다. 표시된 칸을 확인해 주세요.'}
            {error && (
              <span className="block text-help">입력한 내용은 그대로 남아 있습니다. 다시 시도해 주세요.</span>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3">
          <button type="submit" disabled={busy} className="px-btn text-button">
            {busy ? '저장하는 중…' : editing ? '수정 내용 저장' : '카드 저장'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="btn-secondary min-h-12 text-button"
          >
            취소
          </button>
        </div>

        {editing && onDelete && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy}
              className="link-quiet min-h-11 px-3 text-label"
            >
              이 카드 삭제
            </button>
          </div>
        )}
      </form>
    </main>
  );
}
