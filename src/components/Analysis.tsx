'use client';

import { ELEMENTS } from '@/lib/saju/constants';
import { ELEMENT_COLOR } from './elementColor';
import { IconElements, IconTenGods } from './icons';
import type { SajuChart } from '@/lib/saju/types';

/** 분석 표가 실제로 쓰는 부분만. 생년월일이 빠진 축소본도 받을 수 있어야 한다. */
export type AnalysisChart = Pick<SajuChart, 'analysis'>;

export function Analysis({ chart }: { chart: AnalysisChart }) {
  const { elements, tenGods, strength } = chart.analysis;
  const maxPercent = Math.max(...ELEMENTS.map((e) => elements.percentages[e]), 1);

  const activeTenGods = Object.entries(tenGods).filter(([, count]) => count > 0);
  const maxTenGod = Math.max(...activeTenGods.map(([, c]) => c), 1);

  return (
    <div className="grid gap-12 md:grid-cols-2">
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-title">
          <IconElements className="size-[18px] shrink-0 text-brand" />
          오행 분포
        </h2>

        <div className="space-y-3">
          {ELEMENTS.map((element) => {
            const percent = elements.percentages[element];
            const count = elements.counts[element];
            return (
              <div key={element} className="flex items-center gap-3">
                <span className="w-5 text-label" style={{ color: ELEMENT_COLOR[element] }}>
                  {element}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(percent / maxPercent) * 100}%`, background: ELEMENT_COLOR[element] }}
                  />
                </div>
                <span className="w-28 text-right text-help whitespace-nowrap tabular-nums text-muted">
                  {count}개 · {percent}%
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-meta text-muted">
          글자 수는 여덟 글자를 센 것이고, 백분율은 지장간과 월령 가중치까지 반영한 점수입니다.
          {elements.missing.length > 0 && (
            <> 없는 오행: <strong>{elements.missing.join(', ')}</strong>.</>
          )}
        </p>
      </section>

      <section>
        <h2 className="mb-4 flex items-center gap-2 text-title">
          <IconTenGods className="size-[18px] shrink-0 text-brand" />
          십신과 세력
        </h2>

        <div className="mb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-title text-brand">
              {strength.verdict}
            </span>
            <span className="text-help tabular-nums text-muted">
              내 편 {strength.supportScore} · 덜어내는 쪽 {strength.drainScore}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${strength.supportRatio * 100}%` }}
            />
          </div>
          <p className="mt-2 text-meta text-muted">
            {strength.reason} 격국·조후까지 본 판단이 아니라 기계적인 참고 지표입니다.
          </p>
        </div>

        <div className="space-y-2">
          {activeTenGods.map(([god, count]) => (
            <div key={god} className="flex items-center gap-3">
              <span className="w-10 text-help">{god}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${(count / maxTenGod) * 100}%` }}
                />
              </div>
              <span className="w-6 text-right text-help tabular-nums text-muted">{count}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
