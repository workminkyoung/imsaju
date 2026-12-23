'use client';

import { Fragment, useRef, useState, type ReactNode } from 'react';
import { Markdown } from './Markdown';
import { IconScroll } from './icons';
import { withJosa } from '@/lib/josa';
import { splitInterrupt } from '@/lib/streamMarker';

/** 풀이가 무엇을 근거로 삼는지 보여 주는 한 칸. */
export interface ReadingStep {
  icon: ReactNode;
  label: string;
  hint: string;
}

interface Props {
  /** 스트리밍 엔드포인트 (/api/reading 또는 /api/compatibility/reading) */
  endpoint: string;
  /** 그대로 JSON 으로 보낼 요청 본문 */
  body: unknown;
  title?: string;
  description?: string;
  /** 첫 생성 버튼 문구 */
  actionLabel?: string;
  /**
   * 'hero' 는 아직 생성 전일 때만 테두리를 두른 큰 칸으로 그린다.
   * 분석 칸이 여럿 쌓인 뒤라 같은 모양이면 묻히기 때문이다.
   * 한 번 생성하고 나면 결과가 주인공이므로 보통 패널로 돌아간다.
   */
  variant?: 'panel' | 'hero';
  /** hero 에서 버튼 왼쪽에 놓을 '무엇을 근거로 삼는지' 목록 */
  steps?: readonly ReadingStep[];
  /** 이미 만들어 둔 풀이. 있으면 생성하지 않고 그대로 보여 준다. */
  saved?: { text: string; model: string } | null;
  /**
   * 끝까지 성공했을 때만 불린다. 중단·오류는 부르지 않는다 —
   * 반 토막 난 글이 '이미 만든 풀이'로 굳으면 다시 만들 수 없다.
   */
  onComplete?: (text: string, model: string) => void;
  /**
   * 한 번만 만들게 할지.
   *
   * 같은 만세력이면 근거가 같고 표현만 달라지는데 생성마다 LLM 할당량이 나간다.
   * 그래서 성공한 풀이에는 「다시 생성」을 띄우지 않는다. 다만 API 가 끊기거나 오류로
   * 끝난 경우는 사용자 잘못이 아니므로 그때는 언제든 다시 시도할 수 있어야 한다.
   */
  once?: boolean;
  /**
   * 풀이를 만든 조건을 부르는 말(궁합의 관계 등). 만든 뒤에 조건이 바뀌면 풀이는 그대로 두고
   * 무엇을 기준으로 쓴 글인지 알린다.
   */
  basis?: string;
}

/** 화면에 보이는 풀이 한 편 */
interface Reading {
  text: string;
  model: string;
  /** 만들 때의 basis */
  madeWith?: string;
  /** 끝까지 받아 냈는지 */
  complete: boolean;
}

/**
 * LLM 풀이 생성 패널. 개인 사주와 궁합이 같은 흐름이라 하나를 공유한다.
 *
 * 계산 결과는 이미 화면에 떠 있고, 여기서 버튼을 눌러야 비로소 Gemini를 호출한다.
 * 계산만 보고 나가는 사용자는 API 할당량을 전혀 쓰지 않는다.
 */
export function ReadingPanel({
  endpoint,
  body,
  title = '사주풀이',
  description = '위 만세력을 그대로 근거 삼아 풀이해 드려요. 이 단계에서만 AI를 씁니다.',
  actionLabel = '사주풀이 생성',
  variant = 'panel',
  steps,
  saved,
  onComplete,
  once = false,
  basis,
}: Props) {
  // 저장해 둔 풀이가 있으면 다 만들어 놓은 상태로 시작한다.
  const [shown, setShown] = useState<Reading | null>(
    saved ? { text: saved.text, model: saved.model, madeWith: basis, complete: true } : null,
  );
  const [status, setStatus] = useState<'idle' | 'streaming' | 'done' | 'interrupted' | 'error'>(
    saved ? 'done' : 'idle',
  );
  /** 실패했을 때 보여 줄 말 */
  const [error, setError] = useState('');
  /** 끝까지 받아 낸 마지막 풀이. 다시 만들다 실패하면 이것으로 되돌린다 */
  const lastComplete = useRef(shown);
  /** 상태가 화면에 반영되기 전에 두 번 눌러도 요청은 한 번만 나가게 한다 */
  const running = useRef(false);

  /** 실패를 알린다. 이미 완성된 풀이가 있었다면 반 토막 난 글 대신 그것을 다시 보여 준다. */
  function fail(kind: 'interrupted' | 'error', message: string) {
    if (lastComplete.current) setShown(lastComplete.current);
    setError(message);
    setStatus(kind);
  }

  async function generate() {
    if (running.current) return;
    running.current = true;

    // 이전 풀이는 새 글이 도착할 때까지 그대로 둔다. 요청이 바로 실패하면 잃을 것이 없다.
    setError('');
    setStatus('streaming');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        fail('error', data.error ?? '잠시 후 다시 시도해 주세요.');
        return;
      }

      const model = response.headers.get('x-gemini-model') ?? '';
      const reader = response.body?.getReader();
      if (!reader) throw new Error('응답 본문을 읽을 수 없습니다.');
      const decoder = new TextDecoder();

      let raw = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        raw += decoder.decode(value, { stream: true });
        // 중단 표시는 본문에서 떼어내고 안내로 따로 보여준다.
        const text = splitInterrupt(raw).body;
        if (text) setShown({ text, model, madeWith: basis, complete: false });
      }

      const final = splitInterrupt(raw);
      if (final.interrupted) {
        fail('interrupted', final.interrupted);
        return;
      }
      // 글 없이 끝난 응답을 '만든 풀이'로 굳히면 다시 시도할 버튼이 사라진다.
      if (!final.body.trim()) {
        fail('error', '빈 답변이 돌아왔습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }
      const reading = { text: final.body, model, madeWith: basis, complete: true };
      lastComplete.current = reading;
      setShown(reading);
      setStatus('done');
      // 끝까지 받아 낸 것만 넘긴다. 저장할지는 받는 쪽이 정한다.
      onComplete?.(final.body, model);
    } catch (err) {
      // fetch 는 연결 자체가 안 될 때 영어로 된 TypeError 를 던진다.
      fail(
        'error',
        err instanceof TypeError
          ? '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.'
          : ((err as Error)?.message ?? '알 수 없는 오류가 발생했습니다.'),
      );
    } finally {
      running.current = false;
    }
  }

  // 아직 아무것도 만들지 않았을 때만 큰 칸으로. 결과가 생기면 그쪽이 주인공이다.
  if (variant === 'hero' && status === 'idle') {
    return (
      <section className="card ornate flex flex-wrap items-center justify-between gap-x-8 gap-y-6">
        <div className="flex min-w-[15rem] flex-1 items-center gap-4">
          <IconScroll className="size-9 shrink-0 text-brand" />
          <div>
            <h2 className="text-section">{title}</h2>
            <p className="mt-1 text-help text-muted">{description}</p>
          </div>
        </div>

        {steps && steps.length > 0 && (
          <ol className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {steps.map((step, index) => (
              <Fragment key={step.label}>
                {index > 0 && (
                  <span aria-hidden className="text-muted">
                    ›
                  </span>
                )}
                <li>
                  <span className="flex items-center gap-2 text-label">
                    <span className="text-brand">{step.icon}</span>
                    {step.label}
                  </span>
                  <span className="block text-meta text-muted">
                    {step.hint}
                  </span>
                </li>
              </Fragment>
            ))}
          </ol>
        )}

        <button type="button" onClick={generate} className="px-btn w-full text-button sm:w-auto">
          {actionLabel} <span aria-hidden>→</span>
        </button>
      </section>
    );
  }

  const failed = status === 'error' || status === 'interrupted';

  return (
    <section className="card" aria-busy={status === 'streaming'}>
      {/* 이어 읽는 글이라 제목부터 본문까지 같은 폭으로 가운데에 둔다 */}
      <div className="mx-auto max-w-reading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-section">{title}</h2>
            {status === 'idle' && <p className="mt-1 text-body text-muted">{description}</p>}
          </div>

          {(status === 'idle' || (status === 'done' && !once)) && (
            <button
              type="button"
              onClick={generate}
              className={status === 'idle' ? 'px-btn w-full text-button sm:w-auto' : 'btn-secondary text-label'}
            >
              {status === 'idle' ? actionLabel : '다시 생성'}
            </button>
          )}
        </div>

        {/* 진행 상황. 비어 있을 때도 자리를 지켜야 바뀐 내용을 스크린리더가 읽는다 */}
        <div role="status">
          {status === 'streaming' && (
            <div className="mt-4">
              <div className="progress" aria-hidden />
              <p className="mt-3 text-help text-muted">
                풀이를 쓰고 있습니다.
                {(!shown || shown.complete) && ' 첫 글자가 나오기까지 몇 초 걸릴 수 있습니다.'}
                {shown?.complete && ' 그동안 이전 풀이를 보여 드립니다.'}
              </p>
            </div>
          )}
          {status === 'done' && <span className="sr-only">풀이가 준비되었습니다.</span>}
        </div>

        {failed && (
          <div role="alert" className="notice notice-error mt-4 text-body">
            <strong>
              {status === 'error' ? '풀이를 만들지 못했습니다.' : '풀이가 중간에 끊겼습니다.'}
            </strong>
            <p className="mt-1 text-help text-ink">
              {error}
              {shown?.complete && ' 이전에 만든 풀이는 아래에 그대로 있습니다.'}
              {shown && !shown.complete && ' 아래는 중간까지만 쓰인 글이니 참고만 해 주세요.'}
            </p>
            <button type="button" onClick={generate} className="btn-secondary mt-3 block text-label">
              다시 시도
            </button>
          </div>
        )}

        {shown && (
          <>
            {shown.madeWith !== basis && (
              <p className="notice mt-4 text-help">
                「{shown.madeWith}」 관계로 만든 풀이입니다. 바꾼 관계로 보려면 다시 생성해 주세요.
              </p>
            )}
            <Markdown text={shown.text} className="reading mt-8" />

            {shown.complete && shown.model && (
              <p className="mt-8 border-t border-line pt-4 text-meta text-muted">
                {withJosa(shown.model, '이/가')} 생성했습니다.{' '}
                {once
                  ? '풀이는 카드 한 장당 한 번만 만들어지며, 이 브라우저에 저장됩니다.'
                  : '같은 만세력이라도 생성할 때마다 표현이 달라집니다.'}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
