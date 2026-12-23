'use client';

import type { Element } from '@/lib/saju/constants';
import { ELEMENT_COLOR } from './elementColor';
import { Disclosure } from './Disclosure';
import { IconPillars } from './icons';
import type { Pillar, SajuChart } from '@/lib/saju/types';

/**
 * 원국 표가 실제로 쓰는 부분만.
 *
 * 궁합 화면은 생년월일을 뺀 축소본을 받으므로 SajuChart 전체를 요구하면 안 된다.
 */
export type ManseChart = Pick<
  SajuChart,
  'pillars' | 'dayMaster' | 'voidBranches' | 'zodiac'
> & {
  /** 궁합 화면에서는 생년을 평문으로 넘기지 않으므로 없을 수 있다. 그때는 띠만 보여 준다. */
  sajuYear?: number;
};

/** 원국은 시주부터 연주 순으로, 오른쪽이 과거가 되게 배열하는 것이 관례다. */
const COLUMNS = [
  ['시주', 'hour'],
  ['일주', 'day'],
  ['월주', 'month'],
  ['연주', 'year'],
] as const;

/** 기둥 하나의 천간이나 지지. 한자가 주인공이고 독음과 십신은 그 아래 작게 둔다. */
function Glyph({ char, ko, yinYang, element, tenGod }: {
  char: string;
  ko: string;
  yinYang: string;
  element: Element;
  tenGod: string;
}) {
  return (
    <div>
      <div className="ganji text-hanja" style={{ color: ELEMENT_COLOR[element] }}>{char}</div>
      <div className="mt-1 text-label">{ko}</div>
      <div className="text-meta text-muted">{yinYang}{element}</div>
      <div className="text-meta text-muted">{tenGod}</div>
    </div>
  );
}

/** 여덟 글자. 칸마다 상자를 두르지 않고 버건디 면 하나에 네 기둥을 세운다. */
function Pillars({ pillars }: { pillars: ManseChart['pillars'] }) {
  return (
    <div className="on-brand grid grid-cols-4 rounded-card px-2 py-6 text-center sm:px-6 sm:py-8">
      {COLUMNS.map(([label, key]) => {
        const pillar = pillars[key];
        return (
          <div key={key} className="flex flex-col">
            <div className="text-meta text-muted">{label}</div>
            {pillar ? (
              <div className="mt-4 space-y-6">
                <Glyph
                  char={pillar.stem}
                  ko={pillar.stemKo}
                  yinYang={pillar.stemYinYang}
                  element={pillar.stemElement}
                  tenGod={pillar.tenGodOfStem}
                />
                <Glyph
                  char={pillar.branch}
                  ko={pillar.branchKo}
                  yinYang={pillar.branchYinYang}
                  element={pillar.branchElement}
                  tenGod={pillar.tenGodOfBranch}
                />
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-help text-muted">
                시간
                <br />
                모름
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 지지 속에 숨은 천간과 십이운성·납음. 처음 보는 사람에게는 필요 없어 접어 둔다. */
function PillarExtras({ pillars }: { pillars: ManseChart['pillars'] }) {
  const rows: [string, (pillar: Pillar) => React.ReactNode][] = [
    ['지장간', (p) => <span className="ganji">{p.hiddenStems.map((h) => h.stem).join(' ')}</span>],
    ['12운성', (p) => p.twelveStage],
    ['납음', (p) => p.nayin],
  ];

  return (
    <table className="w-full table-fixed text-center text-help">
      <thead className="text-meta text-muted">
        <tr>
          <th className="w-13 pb-2"><span className="sr-only">항목</span></th>
          {COLUMNS.map(([label]) => <th key={label} scope="col" className="pb-2 font-normal">{label}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, render]) => (
          <tr key={label} className="border-t border-line">
            <th scope="row" className="py-3 text-left text-meta font-normal text-muted">{label}</th>
            {COLUMNS.map(([, key]) => {
              const pillar = pillars[key];
              return <td key={key} className="px-1 py-3">{pillar ? render(pillar) : '모름'}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DayMaster({ chart }: { chart: ManseChart }) {
  return (
    <span>
      일간{' '}
      <strong className="ganji" style={{ color: ELEMENT_COLOR[chart.dayMaster.element as Element] }}>
        {chart.dayMaster.stem}
      </strong>{' '}
      {chart.dayMaster.yinYang}{chart.dayMaster.element}
    </span>
  );
}

function Voids({ chart }: { chart: ManseChart }) {
  return <span>공망 <span className="ganji">{chart.voidBranches.join('')}</span></span>;
}

function Body({ chart }: { chart: ManseChart }) {
  return (
    <>
      <Pillars pillars={chart.pillars} />
      <Disclosure
        className="mt-2"
        summary={<span className="text-help text-muted">지장간 · 12운성 · 납음</span>}
      >
        <PillarExtras pillars={chart.pillars} />
      </Disclosure>
    </>
  );
}

/** 사주 화면의 원국. 이 화면의 바탕이 되는 값이라 늘 펼쳐 둔다. */
export function ManseTable({ chart }: { chart: ManseChart }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-title">
          <IconPillars className="size-[18px] shrink-0 text-brand" />
          원국
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-help text-muted">
          <DayMaster chart={chart} />
          <span>{chart.sajuYear ? `${chart.sajuYear}년 ` : ''}{chart.zodiac}띠</span>
          <Voids chart={chart} />
        </div>
      </div>
      <Body chart={chart} />
    </section>
  );
}

/** 궁합 화면의 원국. 두 사람을 견줄 때 필요한 만큼만 보이고 나머지는 펼쳐서 본다. */
export function ManseDisclosure({ chart, name }: { chart: ManseChart; name: string }) {
  return (
    <Disclosure
      className="border-b border-line"
      openLabel="원국 보기"
      summary={
        <>
          <span className="block text-title">{name}</span>
          <span className="mt-1 flex flex-wrap gap-x-4 text-help text-muted">
            <DayMaster chart={chart} />
            <span>{chart.zodiac}띠</span>
          </span>
        </>
      }
    >
      <p className="mb-3 text-help text-muted"><Voids chart={chart} /></p>
      <Body chart={chart} />
    </Disclosure>
  );
}
