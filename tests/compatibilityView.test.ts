import { describe, expect, it } from 'vitest';
import {
  briefItem, describeRelation, distinctNames, highlights, itemPoints, signed,
} from '@/lib/compatibilityView';
import { computeSaju } from '@/lib/saju';
import { computeCompatibility } from '@/lib/saju/compatibility';
import type { SajuInput } from '@/lib/saju/types';

const chart = (year: number, month: number, day: number) =>
  computeSaju({
    name: '', gender: 'male', calendar: 'solar', year, month, day, hour: 10, minute: 0, city: '서울',
  } satisfies SajuInput);
const people = { a: '지수', b: '민준' };

const results = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) =>
  [0, 1, 2, 3, 4, 5].map((j) =>
    computeCompatibility(chart(1980 + i, 1 + i, 3 + i), chart(1991 + j, 12 - j, 20 - j)),
  ),
);

describe('궁합 결과를 옮겨 적는 말', () => {
  it('A·B 를 이름으로 바꾸고 조사를 맞춘다', () => {
    expect(describeRelation('A에게 부족한 수을 B가 채워 준다 (A 3% → B 40%)', people))
      .toBe('지수에게 부족한 수를 민준이 채워 준다 (지수 3% → 민준 40%)');
    expect(describeRelation('甲己 천간합 — 합하여 토으로 변한다', people)).toBe('甲己 천간합 — 합하여 토로 변한다');
    expect(describeRelation('둘 다 토이 약하다 (A 3% · B 4%)', people)).toContain('토가 약하다');
  });

  it('이름에 든 A·B 는 다시 바꾸지 않는다', () => {
    expect(describeRelation('A→B: 같은 목 기운 (비견)', { a: 'B', b: 'A' })).toBe('B→A: 같은 목 기운 (비견)');
    expect(distinctNames('민지', '민지')).toEqual({ a: '민지 (A)', b: '민지 (B)' });
  });

  it('접힌 설명에는 한자와 A·B 가 남지 않는다', () => {
    for (const result of results) {
      for (const item of result.items) {
        const text = briefItem(item, people);
        expect(text).not.toBe('');
        expect(text).not.toMatch(/\p{Script=Han}|[AB]/u);
      }
    }
  });

  it('가장 맞는 항목과 부딪히는 항목은 계산된 점수에서 고른다', () => {
    for (const result of results) {
      const scores = result.items.map((item) => item.weightedScore);
      const { best, worst } = highlights(result);
      expect(best?.weightedScore ?? 0).toBe(Math.max(0, ...scores));
      expect(worst?.weightedScore ?? 0).toBe(Math.min(0, ...scores));
    }
  });

  it('점수는 부호를 붙이되 값은 그대로다', () => {
    expect([signed(3), signed(0), signed(-4.5)]).toEqual(['+3', '0', '−4.5']);
    const item = results[0]!.items[0]!;
    expect(itemPoints(item)).toBeCloseTo(item.rawScore * item.weight);
  });
});
