'use client';

import { useMemo } from 'react';
import { ELEMENT_COLOR } from './elementColor';
import { IconLuck } from './icons';
import type { SajuChart } from '@/lib/saju/types';

/** 대운·세운만 있으면 그린다. */
export type LuckChart = Pick<SajuChart, 'daeun' | 'seun'>;

export function LuckCycles({ chart }: { chart: LuckChart }) {
  const { daeun, seun } = chart;
  const thisYear = new Date().getFullYear();

  /** 지금 지나는 대운 */
  const currentIndex = useMemo(() => {
    let index = -1;
    daeun.list.forEach((d, i) => {
      if (d.startYear <= thisYear) index = i;
    });
    return index;
  }, [daeun.list, thisYear]);

  const { years, months, days } = daeun.startAfter;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-title">
          <IconLuck className="size-[18px] shrink-0 text-brand" />
          대운 · 세운
        </h2>
        <span className="text-help text-muted">
          {daeun.forward ? '순행' : '역행'} · 대운수 {daeun.startAge}
          <span className="ml-1">
            ({daeun.referenceTerm.name} 절입까지 {years}년 {months}개월 {days}일 → {daeun.list[0].startYear}년부터)
          </span>
        </span>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-1">
          {daeun.list.map((entry, index) => {
            const active = index === currentIndex;
            return (
              <div
                key={entry.order}
                aria-current={active || undefined}
                className={`min-w-18 flex-1 rounded-control px-1 py-3 text-center ${active ? 'on-brand' : ''}`}
              >
                <div className="text-meta tabular-nums text-muted">{entry.startAge}세{active && ' 지금'}</div>
                <div className="ganji mt-1 text-hanja-sm"
                  style={{ color: ELEMENT_COLOR[entry.pillar.stemElement] }}>
                  {entry.pillar.stem}
                </div>
                <div className="ganji text-hanja-sm"
                  style={{ color: ELEMENT_COLOR[entry.pillar.branchElement] }}>
                  {entry.pillar.branch}
                </div>
                <div className="mt-1 text-meta text-muted">
                  {entry.pillar.tenGodOfStem}
                </div>
                <div className="text-meta tabular-nums text-muted">{entry.startYear}</div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-2 text-meta text-muted">
        나이는 만 나이 기준입니다. 「지금」으로 표시한 칸이 현재 지나는 대운입니다.
      </p>

      <h3 className="mt-8 mb-3 text-label text-muted">세운 (향후 10년)</h3>
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-1">
          {seun.map((entry) => {
            const active = entry.year === thisYear;
            return (
              <div
                key={entry.year}
                aria-current={active || undefined}
                className={`min-w-18 flex-1 rounded-control px-1 py-3 text-center ${active ? 'on-brand' : ''}`}
              >
                <div className="text-meta tabular-nums text-muted">{entry.year}{active && ' 지금'}</div>
                <div className="ganji mt-1 text-hanja-sm">
                  <span style={{ color: ELEMENT_COLOR[entry.pillar.stemElement] }}>{entry.pillar.stem}</span>
                  <span style={{ color: ELEMENT_COLOR[entry.pillar.branchElement] }}>{entry.pillar.branch}</span>
                </div>
                <div className="text-meta tabular-nums text-muted">{entry.age}세</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
