'use client';

import type { ReactNode } from 'react';
import { Disclosure } from './Disclosure';
import { Hanja } from './Hanja';
import {
  SLOT_TITLE,
  TONE_LABEL,
  briefItem,
  describeRelation,
  itemPoints,
  signed,
  toneOf,
  type People,
  type Tone,
} from '@/lib/compatibilityView';
import { withJosa } from '@/lib/josa';
import type { CompatibilityItem, CompatibilityResult as Result } from '@/lib/saju/compatibility';

/*
 * 점수의 근거. 항목마다 쉬운 설명과 점수를 먼저 보여 주고, 한자·용어·계산식은 펼쳤을 때만 나온다.
 */

const TONE_COLOR: Record<Tone, string> = {
  positive: 'text-positive',
  neutral: 'text-muted',
  negative: 'text-negative',
};

/** 어느 자리에서 어떤 관계로 몇 점이 나왔는지 */
export function CompatibilityDetails({ result, people }: { result: Result; people: People }) {
  return (
    <section>
      <h2 className="text-section">상세 궁합 분석</h2>
      <p className="mt-2 max-w-reading text-help text-muted">
        항목마다 두 사람을 견준 점수입니다. +는 맞는 편, −는 부딪히는 편입니다.
      </p>

      <div className="mt-4 border-t border-line">
        {result.items.map((item) => (
          <Item key={item.slot} item={item} result={result} people={people} />
        ))}
      </div>
    </section>
  );
}

function Item({ item, result, people }: { item: CompatibilityItem; result: Result; people: People }) {
  const points = itemPoints(item);
  const tone = toneOf(points);
  const sum = item.relations.reduce((total, relation) => total + relation.points, 0);
  const limit = result.rules.slotScoreLimit;

  return (
    <Disclosure
      className="border-b border-line"
      summary={
        <span className="flex items-start justify-between gap-4">
          <span className="min-w-0">
            <span className="block text-title">{SLOT_TITLE[item.slot]}</span>
            <span className="mt-1 block text-help text-muted">{briefItem(item, people)}</span>
          </span>
          <span className={`shrink-0 text-right ${TONE_COLOR[tone]}`}>
            <span className="block text-title tabular-nums">{signed(points)}점</span>
            <span className="block text-meta">{TONE_LABEL[tone]}</span>
          </span>
        </span>
      }
    >
      <p className="text-help text-muted">
        <strong className="text-ink">{item.slot}</strong>: {result.rules.slotReason[item.slot]}
      </p>

      <dl className="mt-4 grid max-w-form grid-cols-2 gap-4">
        {([[people.a, item.a], [people.b, item.b]] as const).map(([name, value], index) => (
          <div key={index} className="min-w-0">
            <dt className="text-meta text-muted">{name}</dt>
            {/* 오행 보완만 글자 한 자가 아니라 "목 강 / 토 없음" 같은 말이 온다 */}
            <dd className={value.length === 1 ? 'ganji text-hanja' : 'mt-1 text-label'}>{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 text-label">관계와 배점</h3>
      {item.relations.length === 0 ? (
        <p className="mt-2 text-help text-muted">{item.note ?? '특별한 관계가 없다'} (0점)</p>
      ) : (
        <ul className="mt-2 space-y-2 text-help">
          {item.relations.map((relation, index) => (
            <li key={index} className="flex gap-3">
              <span className={`w-8 shrink-0 font-semibold tabular-nums ${TONE_COLOR[toneOf(relation.points)]}`}>
                {signed(relation.points)}
              </span>
              <span className="min-w-0">
                <Hanja>{describeRelation(relation.detail, people)}</Hanja>
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 text-label">계산 과정</h3>
      <p className="mt-2 text-help text-muted tabular-nums">
        관계 점수 합계 {signed(sum)}
        {sum !== item.rawScore && ` (한 항목의 한도에 맞춰 ${signed(item.rawScore)}, 한도 ±${limit})`}
        {' × '}가중치 {item.weight} = <strong className="text-ink">{signed(points)}점</strong>
      </p>
    </Disclosure>
  );
}

interface RulesProps {
  result: Result;
  people: People;
  /** 참고로 덧붙이는 신강·신약. 차트 전체를 받을 필요가 없다. */
  strengthA: string;
  strengthB: string;
}

/** 점수를 매긴 규칙. 궁금한 사람만 펼쳐 본다. */
export function CompatibilityRules({ result, people, strengthA, strengthB }: RulesProps) {
  const { rules, range } = result;

  return (
    <Disclosure
      className="border-y border-line"
      summary={
        <>
          <span className="block text-title">점수 계산 방법</span>
          <span className="mt-1 block text-help text-muted">배점 규칙과 100점으로 환산하는 방법</span>
        </>
      }
    >
      <div className="max-w-reading space-y-6 text-help text-muted">
        <Rule title="100점으로 환산">
          <p>
            위 항목 점수를 모두 더한 원점수는 {result.weightedTotal}점입니다. 가능한 범위({range.min} ~{' '}
            {range.max})에서 어디쯤인지를 0~100으로 바꾼 것이 궁합 점수이고, 50점이 중립입니다.
          </p>
          <p className="mt-2">격국·용신까지 본 판단이 아니라 기계적인 참고 지표입니다.</p>
        </Rule>

        <Rule title="관계 점수">
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {Object.entries(rules.relationPoints).map(([name, points]) => (
              <li key={name}>
                {name}{' '}
                <span className={`tabular-nums ${TONE_COLOR[toneOf(points)]}`}>{signed(points)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2">
            한 항목에 여러 관계가 겹칠 수 있고, 그 합은 −{rules.slotScoreLimit} ~ +{rules.slotScoreLimit}로
            제한합니다.
          </p>
        </Rule>

        <Rule title="항목별 가중치">
          <ul className="space-y-1">
            {Object.entries(rules.slotWeights).map(([slot, weight]) => (
              <li key={slot}>
                <span className="text-ink">
                  {slot} ×{weight}
                </span>
                : {rules.slotReason[slot as keyof typeof rules.slotReason]}
              </li>
            ))}
          </ul>
        </Rule>

        <Rule title="점수에 넣지 않은 값">
          <p>
            {withJosa(people.a, '은/는')} {strengthA}, {withJosa(people.b, '은/는')}{' '}
            {withJosa(strengthB, '으로/로')} 추정됩니다. 점수에는 들어가지 않고 풀이에서 참고용으로만
            쓰입니다.
          </p>
        </Rule>
      </div>
    </Disclosure>
  );
}

function Rule({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-label text-ink">{title}</h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}
