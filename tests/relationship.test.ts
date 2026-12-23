import { describe, expect, it } from 'vitest';
import { withJosa } from '@/lib/josa';
import {
  RELATIONSHIPS,
  RELATIONSHIP_TYPES,
  findRelationship,
  relationshipTypeOf,
} from '@/lib/relationship';

describe('관계 유형', () => {
  it('다섯 가지 관계를 빠짐없이 한 번씩 가리킨다', () => {
    const ids = RELATIONSHIP_TYPES.flatMap((t) =>
      'only' in t ? [t.only] : [t.whenUpper.a, t.whenUpper.b],
    );
    expect([...ids].sort()).toEqual(RELATIONSHIPS.map((r) => r.id).sort());
  });

  it('위로 고른 사람이 실제로 위에 있는 관계로 이어진다', () => {
    for (const type of RELATIONSHIP_TYPES) {
      if ('only' in type) continue;
      expect(findRelationship(type.whenUpper.a)!.aRole).toBe(type.upper);
      expect(findRelationship(type.whenUpper.b)!.bRole).toBe(type.upper);
    }
  });

  it('관계에서 유형을 되찾는다', () => {
    expect(relationshipTypeOf('boss-b').id).toBe('boss');
    expect(relationshipTypeOf('senior-a').id).toBe('senior');
    expect(relationshipTypeOf('peer').id).toBe('peer');
  });
});

describe('조사', () => {
  it('받침에 맞춰 붙인다', () => {
    expect(withJosa('민경', '이/가')).toBe('민경이');
    expect(withJosa('철수', '이/가')).toBe('철수가');
    expect(withJosa('민경', '은/는')).toBe('민경은');
    expect(withJosa('철수', '은/는')).toBe('철수는');
  });

  it("'으로/로'는 ㄹ 받침을 받침 없는 말처럼 다룬다", () => {
    expect(withJosa('신강', '으로/로')).toBe('신강으로');
    expect(withJosa('중화', '으로/로')).toBe('중화로');
    expect(withJosa('서울', '으로/로')).toBe('서울로');
  });

  it('숫자는 한자음으로 읽고, 읽는 법을 모르면 함께 적는다', () => {
    expect(withJosa('직원3', '이/가')).toBe('직원3이');
    expect(withJosa('직원2', '이/가')).toBe('직원2가');
    expect(withJosa('Kevin', '이/가')).toBe('Kevin이(가)');
    expect(withJosa('A', '으로/로')).toBe('A(으)로');
  });
});
