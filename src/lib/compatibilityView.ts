/**
 * 궁합 계산 결과를 화면에 옮겨 적는 말.
 *
 * 계산 결과(compatibility.ts)는 프롬프트에도 그대로 들어가므로 거기 문구는 고치지 않는다. 여기서는
 * **이미 나온 값의 표현만** 바꾼다. 계산에 없는 뜻을 덧붙이지 않는다.
 */

import { withJosa } from './josa';
import type {
  CompatibilityItem,
  CompatibilityResult,
  DetectedRelation,
  SlotName,
} from './saju/compatibility';

/** 자리 이름을 쉬운 말로. compatibility.ts 의 SLOT_REASON 을 줄인 것이다 */
export const SLOT_TITLE: Record<SlotName, string> = {
  일간: '두 사람의 본질',
  월지: '사회 활동과 직업',
  연지: '사회적 위치와 첫인상',
  일지: '내면과 친밀도',
  시지: '실무와 결과',
  오행보완: '부족한 기운 채우기',
};

export interface People {
  a: string;
  b: string;
}

/** 이름이 같으면 누구를 말하는지 알 수 없으므로 칸 이름을 덧붙인다. */
export function distinctNames(aName: string, bName: string): People {
  return aName === bName ? { a: `${aName} (A)`, b: `${bName} (B)` } : { a: aName, b: bName };
}

/** 항목 점수. 화면에서는 소수 둘째 자리까지만 쓴다 */
export function itemPoints(item: CompatibilityItem): number {
  return Math.round(item.weightedScore * 100) / 100;
}

/** 부호까지 적은 점수. 색을 못 봐도 좋고 나쁨을 알 수 있어야 한다 */
export function signed(points: number): string {
  if (points > 0) return `+${points}`;
  return points < 0 ? `−${Math.abs(points)}` : '0';
}

export type Tone = 'positive' | 'neutral' | 'negative';

export function toneOf(points: number): Tone {
  if (points > 0) return 'positive';
  return points < 0 ? 'negative' : 'neutral';
}

export const TONE_LABEL: Record<Tone, string> = {
  positive: '맞는 편',
  neutral: '중립',
  negative: '부딪히는 편',
};

/**
 * 계산이 만든 설명에서 A·B 를 이름으로 바꾸고, 오행 뒤의 조사를 바로잡는다("수을" → "수를").
 */
export function describeRelation(detail: string, people: People): string {
  return detail
    .replace(/([목화토금수])(으로|을|이)(?= )/g, (_, element: string, josa: string) =>
      withJosa(element, josa === '으로' ? '으로/로' : josa === '을' ? '을/를' : '이/가'),
    )
    .replace(/(?<![A-Za-z])([AB])(가)?(?![A-Za-z])/g, (_, slot: string, josa?: string) => {
      const name = slot === 'A' ? people.a : people.b;
      return josa ? withJosa(name, '이/가') : name;
    });
}

/** 관계 하나를 한자와 용어 없이 한 마디로. 뜻은 계산이 만든 설명에서만 가져온다. */
function brief(relation: DetectedRelation, people: People): string | null {
  const { name, points, detail } = relation;

  if (name === '십신') {
    const same = detail.match(/같은 (.) 기운/);
    if (same) return `두 사람의 오행이 ${withJosa(same[1]!, '으로/로')} 같다`;
    // 생극이 없는 방향은 반대 방향이 이미 말해 준다.
    if (points === 0) return null;
    const [from, to] = detail.startsWith('A→B') ? [people.a, people.b] : [people.b, people.a];
    return points > 0
      ? `${from}의 기운이 ${to}의 기운을 북돋는다`
      : `${from}의 기운이 ${to}의 기운을 누른다`;
  }

  const plain =
    name === '오행보완' ? detail.replace(/ \([^)]*\)$/, '') : (detail.split(' — ')[1] ?? detail);
  // "목국으로", "수을" 처럼 한 글자로 적힌 오행은 처음 보는 사람이 뜻을 알기 어렵다.
  return describeRelation(plain.replace(/([목화토금수])국?(으로|을|이)(?= )/g, '$1 기운$2'), people);
}

/** 항목을 펼치기 전에 보이는 설명 */
export function briefItem(item: CompatibilityItem, people: People): string {
  const parts = item.relations.map((r) => brief(r, people)).filter((part) => part !== null);
  return [...new Set(parts)].join(' · ') || item.note || '특별한 관계가 없다';
}

/** 가장 크게 더한 항목과 가장 크게 뺀 항목. 점수가 같으면 앞의 것 */
export function highlights(result: CompatibilityResult): {
  best: CompatibilityItem | null;
  worst: CompatibilityItem | null;
} {
  let best: CompatibilityItem | null = null;
  let worst: CompatibilityItem | null = null;
  for (const item of result.items) {
    if (item.weightedScore > (best?.weightedScore ?? 0)) best = item;
    if (item.weightedScore < (worst?.weightedScore ?? 0)) worst = item;
  }
  return { best, worst };
}
