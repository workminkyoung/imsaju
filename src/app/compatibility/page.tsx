'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CompatibilityHero } from '@/components/CompatibilityHero';
import { CompatibilityDetails, CompatibilityRules } from '@/components/CompatibilityResult';
import { ManseDisclosure } from '@/components/ManseTable';
import { ReadingPanel } from '@/components/ReadingPanel';
import { distinctNames } from '@/lib/compatibilityView';
import { getProfile, touchProfile, type StoredProfile } from '@/lib/profiles';
import {
  DEFAULT_RELATIONSHIP,
  describeRelationship,
  findRelationship,
  type RelationshipId,
} from '@/lib/relationship';
import type { PublicChart } from '@/lib/compatibilityRequest';
import type { CompatibilityResult as Result } from '@/lib/saju/compatibility';

interface ApiResponse {
  chartA: PublicChart;
  chartB: PublicChart;
  names: { a: string; b: string };
  compatibility: Result;
  error?: string;
}

/**
 * 궁합 결과.
 *
 * 어떤 두 사람을 볼지는 메인 카드 테이블에서 정하고, 여기는 관계 설정과 결과만 맡는다.
 * 카드 id 는 주소로 받으므로 새로고침해도 유지된다. 카드는 이 브라우저에만 있으므로
 * 여기서 꺼내 이름과 입력을 서버로 보낸다. 서버는 계산만 하고 저장하지 않는다.
 */
function CompatibilityInner() {
  const params = useSearchParams();
  const aId = params.get('a') ?? '';
  const bId = params.get('b') ?? '';

  const [relationship, setRelationship] = useState<RelationshipId>(DEFAULT_RELATIONSHIP);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  /** 이 브라우저에서 꺼낸 두 카드. 없으면 null */
  const [cards, setCards] = useState<{ a: StoredProfile; b: StoredProfile } | null>(null);

  useEffect(() => {
    if (!aId || !bId) return;
    // 다른 두 사람으로 바뀌었으면 앞사람들의 결과를 남기지 않는다.
    setResult(null);
    const a = getProfile(aId);
    const b = getProfile(bId);
    if (!a || !b) {
      setError(
        `${!a ? 'A' : 'B'} 카드가 이 브라우저에 없습니다. 카드는 만든 브라우저에만 저장되고, 오래 쓰지 않으면 지워집니다.`,
      );
      return;
    }
    touchProfile(a.id);
    touchProfile(b.id);
    setCards({ a, b });
  }, [aId, bId]);

  /** 서버로 보내는 두 사람. 풀이 요청에도 같은 것을 쓴다. */
  const requestPeople = cards && {
    a: { label: cards.a.label, input: cards.a.input },
    b: { label: cards.b.label, input: cards.b.input },
  };

  const calculate = useCallback(
    async (relationshipId: RelationshipId) => {
      if (!cards) return;
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/compatibility', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            a: { label: cards.a.label, input: cards.a.input },
            b: { label: cards.b.label, input: cards.b.input },
            relationship: relationshipId,
          }),
        });
        const data = (await response.json()) as ApiResponse;
        if (!response.ok || !data.compatibility) {
          // 이미 나온 결과는 그대로 둔다. 관계를 바꿔도 수치는 같고, 지우면 만들어 둔 풀이까지 사라진다.
          setError(data.error ?? '궁합을 계산하지 못했습니다.');
          return;
        }
        setResult(data);
      } catch {
        setError('서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.');
      } finally {
        setLoading(false);
      }
    },
    [cards],
  );

  // 들어오자마자 한 번 계산한다. 관계는 수치를 바꾸지 않으므로 기본값으로 먼저 보여 준다.
  useEffect(() => {
    void calculate(DEFAULT_RELATIONSHIP);
  }, [calculate]);

  if (!aId || !bId) {
    return (
      <main className="page-top page-shell space-y-6 pb-16">
        <BackLink />
        <div className="max-w-reading text-body">
          볼 카드가 정해지지 않았습니다. 카드 테이블에서 두 장을 위 칸에 올려 주세요.
        </div>
      </main>
    );
  }

  // 계산을 기다리는 동안에도 카드에 적힌 이름을 보여 준다.
  const aName = result?.names.a ?? (cards?.a.label || 'A');
  const bName = result?.names.b ?? (cards?.b.label || 'B');

  const people = distinctNames(aName, bName);

  return (
    <main className="page-top page-shell space-y-6 pb-16">
      <BackLink />

      {/* 카드를 찾지 못했으면 이름도 점수도 없으므로 안내만 보여 준다 */}
      {cards && (
        <CompatibilityHero
          aName={aName}
          bName={bName}
          relationship={relationship}
          onRelationshipChange={(id) => {
            setRelationship(id);
            // 수치는 그대로지만 풀이 관점이 달라지므로 다시 받아 둔다.
            void calculate(id);
          }}
          result={result?.compatibility ?? null}
          loading={loading}
        />
      )}

      {error && (
        <div role="alert" className="notice notice-error text-body">
          {error}
          {cards && (
            <button
              type="button"
              onClick={() => void calculate(relationship)}
              disabled={loading}
              className="btn-secondary mt-3 block text-label"
            >
              다시 계산
            </button>
          )}
        </div>
      )}

      {result && (
        <>
          {/* 결론(점수·풀이)을 먼저, 근거(분석·원국·배점)를 뒤에 둔다 */}
          <ReadingPanel
            endpoint="/api/compatibility/reading"
            body={{ ...requestPeople, relationship }}
            title="궁합 풀이"
            description="두 사람의 점수와 관계를 바탕으로 어떻게 지내면 좋을지 AI가 풀어 드려요."
            actionLabel="궁합 풀이 생성"
            basis={describeRelationship(findRelationship(relationship)!, aName, bName)}
          />

          <div className="space-y-12 pt-10">
            <CompatibilityDetails result={result.compatibility} people={people} />

            <section>
              <h2 className="text-section">두 사람의 원국</h2>
              <p className="mt-2 max-w-reading text-help text-muted">
                점수의 바탕이 된 두 사람의 사주 여덟 글자입니다.
              </p>
              <div className="mt-4 border-t border-line lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12 lg:border-t-0">
                <ManseDisclosure chart={result.chartA} name={people.a} />
                <ManseDisclosure chart={result.chartB} name={people.b} />
              </div>
            </section>

            <CompatibilityRules
              result={result.compatibility}
              people={people}
              strengthA={result.chartA.analysis.strength.verdict}
              strengthB={result.chartB.analysis.strength.verdict}
            />
          </div>
        </>
      )}
    </main>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      className="link-quiet inline-flex min-h-11 items-center text-help"
    >
      ← 카드 테이블로
    </Link>
  );
}

export default function CompatibilityPage() {
  // useSearchParams 는 Suspense 안에 있어야 한다.
  return (
    <Suspense fallback={<main className="page-top page-shell py-10 text-center text-body text-muted">불러오는 중…</main>}>
      <CompatibilityInner />
    </Suspense>
  );
}
