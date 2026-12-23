import type { ReactNode } from 'react';

interface Props {
  /** 접혀 있을 때도 보이는 내용 */
  summary: ReactNode;
  children: ReactNode;
  /** 여는 버튼 문구. 무엇이 나오는지 구체적으로 적을 수 있으면 적는다 */
  openLabel?: string;
  className?: string;
}

/**
 * 펼쳐 보는 칸. 네이티브 details 라서 키보드(Enter·Space)와 스크린리더 상태 안내가 그냥 된다.
 *
 * 화살표만으로는 더 볼 것이 있는지 알기 어려워 「상세보기」를 글자로 적는다. 열린 뒤의 「접기」는
 * 보이는 글자만 바꾼다. 상태는 브라우저가 펼침·접힘으로 읽어 준다.
 */
export function Disclosure({ summary, children, openLabel = '상세보기', className = '' }: Props) {
  return (
    <details className={`disclosure ${className}`}>
      <summary>
        <span className="min-w-0 flex-1">{summary}</span>
        <span className="disclosure-toggle text-label">
          <span className="disclosure-when-closed">{openLabel}</span>
          <span className="disclosure-when-open" aria-hidden>접기</span>
        </span>
      </summary>
      <div className="disclosure-body">{children}</div>
    </details>
  );
}
