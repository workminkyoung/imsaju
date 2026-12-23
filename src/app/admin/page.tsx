'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Markdown } from '@/components/Markdown';

const LOGOUT_URL = '/api/admin/logout';

/**
 * 페이지를 떠나는 중에 보내는 로그아웃.
 *
 * 언로드 중에는 일반 fetch 가 중간에 잘릴 수 있어 sendBeacon 을 쓴다.
 * 브라우저가 큐에 넣고 페이지가 사라진 뒤에도 끝까지 보내 준다.
 */
function logoutBeacon() {
  try {
    if (navigator.sendBeacon?.(LOGOUT_URL)) return;
  } catch {
    // sendBeacon 이 막혀 있으면 아래로 넘어간다.
  }
  // keepalive 를 주면 fetch 도 언로드를 어느 정도 버틴다.
  void fetch(LOGOUT_URL, { method: 'POST', keepalive: true }).catch(() => {});
}

interface PromptData {
  kind: string;
  kinds: ReadonlyArray<{ id: string; label: string }>;
  template: string;
  defaultTemplate: string;
  systemInstruction: string;
  variables: ReadonlyArray<{ key: string; description: string }>;
  envOverride: boolean;
  /** 수정본을 어디에 보관하는지, 그리고 그게 오래 남는지 */
  storage: { name: string; durable: boolean };
}

type Tab = 'edit' | 'preview' | 'test';

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  /** 편집 중인 프롬프트 종류 (개인 사주풀이 / 궁합 풀이) */
  const [kind, setKind] = useState('reading');
  const [data, setData] = useState<PromptData | null>(null);
  const [template, setTemplate] = useState('');
  const [tab, setTab] = useState<Tab>('edit');
  /** 방금 한 일의 결과. 어느 탭에 있든 같은 자리에 보인다 */
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [rendered, setRendered] = useState('');
  const [unknownVariables, setUnknownVariables] = useState<string[]>([]);
  const [testResult, setTestResult] = useState('');
  const [testModel, setTestModel] = useState('');

  /** 서버에서 받아 온 원본. 편집 중인 template 과 다르면 저장 안 된 변경이 있다는 뜻. */
  const [savedTemplate, setSavedTemplate] = useState('');
  const dirty = authed && template !== savedTemplate;

  // 이벤트 핸들러가 최신 값을 보게 한다. 등록 시점의 값에 갇히면 안 된다.
  const authedRef = useRef(authed);
  const dirtyRef = useRef(dirty);
  authedRef.current = authed;
  dirtyRef.current = dirty;

  /** 예약해 둔 자동 로그아웃. StrictMode 가 효과를 두 번 돌릴 때 취소된다. */
  const pendingLogout = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** 불러오기에 성공했는지 돌려준다. 실패를 조용히 삼키면 화면이 아무 말도 안 한다. */
  const load = useCallback(async (which: string): Promise<boolean> => {
    // 앞단 캐시가 로그인 전 401 을 돌려주는 일을 막는다.
    const response = await fetch(`/api/admin/prompt?kind=${which}`, { cache: 'no-store' });
    if (response.status === 401) {
      setAuthed(false);
      return false;
    }
    if (!response.ok) {
      setAuthed(false);
      setLoginError(`서버가 ${response.status} 를 돌려줬습니다. 잠시 후 다시 시도해 주세요.`);
      return false;
    }
    const json = (await response.json()) as PromptData;
    setData(json);
    setTemplate(json.template);
    setSavedTemplate(json.template);
    setAuthed(true);
    // 종류를 바꾸면 이전 종류의 미리보기·테스트 결과가 남아 헷갈린다.
    setRendered('');
    setTestResult('');
    setTestModel('');
    setUnknownVariables([]);
    setMessage(null);
    setTab('edit');
    return true;
  }, []);

  useEffect(() => {
    void load(kind);
  }, [load, kind]);

  /**
   * 관리자 화면을 벗어나면 자동으로 로그아웃한다.
   *
   * 두 가지 경로를 모두 막아야 한다.
   *   - 탭을 닫거나 새로고침하거나 외부로 이동  → pagehide
   *   - 앱 안에서 다른 화면으로 이동            → 언마운트 정리
   *
   * 언마운트 정리에는 함정이 있다. 개발 모드의 StrictMode 는 효과를 일부러 두 번
   * 실행하므로 그대로 두면 로그인하자마자 로그아웃된다. 그래서 정리 단계에서는
   * 바로 보내지 않고 예약만 하고, 곧바로 다시 마운트되면 취소한다.
   */
  useEffect(() => {
    if (pendingLogout.current !== null) {
      clearTimeout(pendingLogout.current);
      pendingLogout.current = null;
    }

    const onPageHide = () => {
      if (authedRef.current) logoutBeacon();
    };
    // beforeunload 는 탭 닫기에서 신뢰할 수 없다. pagehide 가 표준이다.
    window.addEventListener('pagehide', onPageHide);

    // 저장 안 한 편집이 있으면 떠나기 전에 한 번 물어본다.
    // 자동 로그아웃 때문에 나갔다 오면 편집 내용이 사라지기 때문이다.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (!authedRef.current) return;
      pendingLogout.current = setTimeout(() => {
        pendingLogout.current = null;
        logoutBeacon();
      }, 0);
    };
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError('');
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const json = (await response.json()) as { error?: string };
      setLoginError(json.error ?? '로그인에 실패했습니다.');
      return;
    }
    setPassword('');
    // 비밀번호는 맞았는데 세션이 안 붙는 경우가 있다. 조용히 로그인 화면으로
    // 되돌아가면 사용자는 아무 단서도 없이 비밀번호만 다시 쳐 보게 된다.
    const ok = await load(kind);
    if (!ok) {
      setLoginError(
        '비밀번호는 맞았지만 세션이 유지되지 않았습니다. ' +
          '브라우저가 쿠키를 막고 있는지 확인해 보시고, 계속 같으면 새로고침 후 다시 시도해 주세요.',
      );
    }
  }

  /**
   * 세션을 끊는다.
   *
   * 세션이 12시간짜리라 로그아웃이 없으면 자리를 비웠을 때 그대로 열려 있고,
   * 로그인이 실제로 되는지 확인할 방법도 없다.
   */
  async function logout() {
    await fetch(LOGOUT_URL, { method: 'POST' });
    setAuthed(false);
    setData(null);
    setTemplate('');
    setSavedTemplate('');
    setLoginError('');
    setMessage(null);
    setRendered('');
    setTestResult('');
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const response = await fetch('/api/admin/prompt', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ template, kind }),
    });
    const json = (await response.json()) as { persisted?: boolean; note?: string; error?: string };
    if (!json.error) setSavedTemplate(template);
    setMessage(
      json.error
        ? { tone: 'error', text: json.error }
        : { tone: 'success', text: json.persisted ? '저장했습니다.' : `저장했습니다. ${json.note ?? ''}` },
    );
    setBusy(false);
  }

  async function reset() {
    if (!confirm('프롬프트를 기본값으로 되돌립니다. 지금 편집 중인 내용은 사라집니다.')) return;
    setBusy(true);
    const response = await fetch(`/api/admin/prompt?kind=${kind}`, { method: 'DELETE' });
    const json = (await response.json()) as { template?: string };
    if (json.template) {
      setTemplate(json.template);
      setSavedTemplate(json.template);
    }
    setMessage({ tone: 'success', text: '기본값으로 되돌렸습니다.' });
    setBusy(false);
  }

  async function preview(run: boolean) {
    setBusy(true);
    setMessage(null);
    if (run) {
      setTestResult('');
      setTestModel('');
    }
    const response = await fetch('/api/admin/prompt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ template, run, kind }),
    });
    const json = (await response.json()) as {
      rendered?: string;
      unknownVariables?: string[];
      result?: string;
      model?: string;
      interrupted?: string | null;
      error?: string;
    };
    if (json.rendered) setRendered(json.rendered);
    setUnknownVariables(json.unknownVariables ?? []);
    if (json.error) setMessage({ tone: 'error', text: json.error });
    if (json.result) {
      setTestResult(json.result);
      setTestModel(json.model ?? '');
      setMessage(
        json.interrupted
          ? {
              tone: 'error',
              text: `결과가 끝까지 나오지 않았습니다 (${json.interrupted}). 아래 내용은 잘린 것입니다.`,
            }
          : null,
      );
    }
    setTab(run ? 'test' : 'preview');
    setBusy(false);
  }

  if (!authed) {
    return (
      <main className="page-top mx-auto w-full max-w-md px-4 pb-16">
        <form onSubmit={login} className="card">
          <h2 className="text-section">관리자 로그인</h2>
          <p className="mt-2 text-help text-muted">
            사주풀이 프롬프트를 편집하려면 비밀번호가 필요합니다.
          </p>
          <input
            type="password"
            aria-label="비밀번호"
            className="field mt-6"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            autoFocus
          />
          {loginError && (
            <p role="alert" className="error-text mt-2 text-help">{loginError}</p>
          )}
          <button
            type="submit"
            className="px-btn mt-4 w-full text-button"
          >
            로그인
          </button>
          <p className="mt-4 text-meta text-muted">
            비밀번호는 서버의 <code>ADMIN_PASSWORD</code> 환경변수로 설정합니다.
            이 화면을 벗어나거나 새로고침하면 자동으로 로그아웃됩니다.
          </p>
        </form>
      </main>
    );
  }

  return (
    <main className="page-top page-shell space-y-12 pb-16">
      <section className="card">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-section">프롬프트 편집</h2>
          <div className="flex items-baseline gap-3">
            {dirty && (
              <span className="text-label text-danger">
                저장 안 됨
              </span>
            )}
            <span className="text-help text-muted">
              {template.length.toLocaleString()}자
            </span>
            <button
              type="button"
              onClick={logout}
              className="link-quiet min-h-11 text-help"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* 어느 프롬프트를 고치는지 항상 보이게 둔다 */}
        <div className="mt-6 flex gap-2">
          {data?.kinds.map((item) => {
            const active = item.id === kind;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                disabled={busy}
                aria-pressed={active}
                className="choice flex-1 px-3 text-label"
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {data?.envOverride && (
          <p className="notice mt-2 text-help">
            환경변수가 설정돼 있어 그 값이 우선 적용됩니다. 여기서 저장해도 반영되지 않습니다.
          </p>
        )}

        {data && !data.storage.durable && (
          <p className="notice mt-2 text-help">
            이 서버는 디스크에 쓸 수 없어 수정본이 <strong>{data.storage.name}</strong> 에만 남습니다.
            서버가 재시작하거나 다른 인스턴스로 요청이 가면 기본값으로 돌아갑니다.
            영구 반영하려면 환경변수 <code>SAJU_PROMPT_{kind.toUpperCase()}</code> 에 넣으세요.
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2 text-label">
          {([
            ['edit', '편집'],
            ['preview', '미리보기 결과'],
            ['test', '테스트 결과'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              aria-pressed={tab === value}
              className="choice px-3"
            >
              {label}
            </button>
          ))}
        </div>

        {message && (
          <p
            role={message.tone === 'error' ? 'alert' : 'status'}
            className={`notice mt-4 text-help ${message.tone === 'error' ? 'notice-error' : 'notice-success'}`}
          >
            {message.text}
          </p>
        )}

        {tab === 'edit' && (
          <>
            <textarea
              aria-label="프롬프트 내용"
              className="field mt-3 min-h-[28rem] font-mono"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              spellCheck={false}
            />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={save}
                disabled={busy}
                className="px-btn text-button"
              >
                저장
              </button>
              <button
                type="button"
                onClick={() => preview(false)}
                disabled={busy}
                className="btn-secondary text-label"
              >
                치환 미리보기
              </button>
              <button
                type="button"
                onClick={() => preview(true)}
                disabled={busy}
                className="btn-secondary text-label"
              >
                {busy ? '실행 중…' : '샘플 사주로 테스트 실행'}
              </button>
              <button
                type="button"
                onClick={reset}
                disabled={busy}
                className="link-quiet ml-auto px-3 py-2 text-label"
              >
                기본값 복원
              </button>
            </div>
          </>
        )}

        {tab === 'preview' && (
          <>
            {unknownVariables.length > 0 && (
              <p className="notice mt-3 text-help">
                치환되지 않은 변수가 있습니다: {unknownVariables.map((v) => `{{${v}}}`).join(', ')} — 오타일 수 있습니다.
              </p>
            )}
            <pre className="mt-3 max-h-[32rem] overflow-auto rounded-control bg-sunken p-4 font-mono text-meta whitespace-pre-wrap">
              {rendered || '「치환 미리보기」를 눌러 주세요.'}
            </pre>
          </>
        )}

        {tab === 'test' && (
          <div className="mt-3">
            {testResult ? (
              <>
                <Markdown text={testResult} className="reading" />
                {testModel && (
                  <p className="mt-5 border-t border-line pt-3 text-meta text-muted">
                    {testModel} 이 생성했습니다.
                  </p>
                )}
              </>
            ) : (
              <p className="text-help text-muted">
                {'「샘플 사주로 테스트 실행」을 눌러 주세요. 실제 Gemini를 호출합니다.'}
              </p>
            )}
          </div>
        )}
      </section>

      <section>
        <h3 className="text-title">사용 가능한 변수</h3>
        <dl className="mt-4 space-y-2">
          {data?.variables.map((v) => (
            <div key={v.key} className="grid gap-x-3 text-help sm:grid-cols-[11rem_1fr]">
              <dt className="font-mono text-brand">{`{{${v.key}}}`}</dt>
              <dd className="text-muted">{v.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="text-title">고정 시스템 지시</h3>
        <p className="mt-1 text-help text-muted">
          모든 요청에 항상 함께 전달되며 여기서 수정할 수 없습니다.
        </p>
        <pre className="mt-3 overflow-auto rounded-control border border-line bg-surface p-4 font-mono text-meta whitespace-pre-wrap">
          {data?.systemInstruction}
        </pre>
      </section>
    </main>
  );
}
