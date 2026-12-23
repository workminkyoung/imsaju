'use client';

import { RelationshipPicker } from './RelationshipPicker';
import { SLOT_TITLE, highlights, itemPoints, signed } from '@/lib/compatibilityView';
import type { RelationshipId } from '@/lib/relationship';
import type { CompatibilityItem, CompatibilityResult } from '@/lib/saju/compatibility';

interface Props {
  aName: string;
  bName: string;
  relationship: RelationshipId;
  onRelationshipChange: (id: RelationshipId) => void;
  /** 계산이 끝나기 전에는 null. 이름과 관계는 먼저 보여 준다 */
  result: CompatibilityResult | null;
  loading: boolean;
}

/** 이 화면의 결론. 누구와 누구인지, 어떤 사이인지, 몇 점인지를 한 장에 담는다. */
export function CompatibilityHero({
  aName, bName, relationship, onRelationshipChange, result, loading,
}: Props) {
  return (
    <section className="card on-brand framed" aria-label="궁합 결과">
      <RelationshipPicker
        aName={aName}
        bName={bName}
        value={relationship}
        onChange={onRelationshipChange}
      />

      {!result && loading && (
        <p role="status" className="mt-6 border-t border-line pt-6 text-body text-muted">
          궁합을 계산하는 중…
        </p>
      )}

      {result && <Score result={result} />}
    </section>
  );
}

function Score({ result }: { result: CompatibilityResult }) {
  const { best, worst } = highlights(result);

  return (
    <div className="mt-6 grid gap-6 border-t border-line pt-6 md:grid-cols-[auto_1fr] md:items-center md:gap-12">
      <div>
        <h3 className="text-label text-muted">궁합 점수</h3>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-score tabular-nums">{result.score}</span>
          <span className="text-help text-muted">/ 100점</span>
          <strong className="ml-4 text-section text-gold">{result.verdict}</strong>
        </p>
      </div>

      <div>
        {/* 50점이 중립이라 가운데에 눈금을 둔다. 점수는 위에 글자로 있으므로 읽어 주지 않는다 */}
        <div aria-hidden>
          <div className="relative h-2 rounded-full bg-sunken">
            <div className="h-full rounded-full bg-gold" style={{ width: `${result.score}%` }} />
            <span className="absolute -inset-y-1 left-1/2 w-px bg-ink" />
          </div>
          <div className="mt-2 grid grid-cols-3 text-meta text-muted">
            <span>0</span>
            <span className="text-center">50 중립</span>
            <span className="text-right">100</span>
          </div>
        </div>

        {(best || worst) && (
          <dl className="mt-4 space-y-1 text-help">
            {best && <Highlight term="가장 잘 맞는 부분" item={best} />}
            {worst && <Highlight term="가장 부딪히는 부분" item={worst} />}
          </dl>
        )}
        <p className="mt-3 text-meta text-muted">정해진 규칙으로 계산한 참고 지표입니다.</p>
      </div>
    </div>
  );
}

function Highlight({ term, item }: { term: string; item: CompatibilityItem }) {
  return (
    <div className="flex flex-wrap gap-x-3">
      <dt className="text-muted">{term}</dt>
      <dd className="font-medium">
        {SLOT_TITLE[item.slot]} <span className="tabular-nums">{signed(itemPoints(item))}</span>
      </dd>
    </div>
  );
}
