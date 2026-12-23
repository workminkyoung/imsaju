import { describe, expect, it } from 'vitest';
import { checkDraft, leapMonthExists, toDraft, visibleDay, type BirthDraft } from '@/lib/birthDraft';
import type { SajuInput } from '@/lib/saju/types';
import { parseSajuInput } from '@/lib/validate';

const filled: BirthDraft = {
  ...toDraft(), gender: 'female', year: 1990, month: 5, day: 3, hour: 0, minute: 0,
};

describe('카드 폼의 빈 칸', () => {
  it('새 카드는 아무것도 고르지 않은 채로 저장되지 않는다', () => {
    const { errors } = checkDraft(toDraft());
    expect(Object.keys(errors!)).toEqual(['gender', 'year', 'month', 'day', 'hour', 'minute']);
  });

  it('0시 0분은 미입력이 아니라 고른 값이다', () => {
    expect(checkDraft(filled).input).toMatchObject({ hour: 0, minute: 0, timeUnknown: false });
  });

  it('시간 모름이면 시와 분을 묻지도 저장하지도 않는다', () => {
    const { input } = checkDraft({ ...filled, hour: '', minute: '', timeUnknown: true });
    expect(input).toMatchObject({ timeUnknown: true, hour: undefined, minute: undefined });
    expect(checkDraft({ ...filled, timeUnknown: true }).input!.hour).toBeUndefined();
  });

  it('그 달에 없는 날은 끌어내리지 않고 다시 고르게 한다', () => {
    const draft = { ...filled, day: 31, month: 2 };
    expect(visibleDay(draft)).toBe('');
    expect(checkDraft(draft).errors).toHaveProperty('day');
    expect(visibleDay({ ...draft, month: 3 })).toBe(31);
  });
});

describe('음력과 윤달', () => {
  const lunar: BirthDraft = { ...filled, calendar: 'lunar' };

  it('윤달이 있는 달에서만 윤달로 저장한다', () => {
    expect(leapMonthExists(lunar)).toBe(true);
    expect(checkDraft({ ...lunar, isLeapMonth: true }).input!.isLeapMonth).toBe(true);
    expect(leapMonthExists({ ...lunar, month: 6 })).toBe(false);
    expect(checkDraft({ ...lunar, month: 6, isLeapMonth: true }).input!.isLeapMonth).toBe(false);
    expect(checkDraft({ ...lunar, calendar: 'solar', isLeapMonth: true }).input!.isLeapMonth).toBe(false);
  });

  it('없는 음력 날짜는 날짜 칸의 오류로 알린다', () => {
    // 1990년 윤5월은 29일까지다.
    const { errors } = checkDraft({ ...lunar, isLeapMonth: true, day: 30 });
    expect(errors!.day).toContain('윤5월에는 30일이 없습니다');
  });
});

describe('저장된 카드 고치기', () => {
  const saved: SajuInput[] = [
    { name: '가', gender: 'male', calendar: 'solar', year: 1988, month: 2, day: 29, isLeapMonth: false,
      timeUnknown: false, hour: 23, minute: 59, city: '뉴욕', solarTimeMode: 'apparent', lateZiHour: true },
    { name: '나', gender: 'female', calendar: 'lunar', year: 1990, month: 5, day: 29, isLeapMonth: true,
      timeUnknown: true, hour: undefined, minute: undefined, city: '부산', solarTimeMode: 'none', lateZiHour: false },
  ];

  it.each(saved)('고치지 않고 저장하면 값이 그대로다 ($name)', (input) => {
    const result = checkDraft(toDraft(input)).input!;
    expect(result).toEqual(input);
    // 서버가 받는 규칙도 그대로 통과한다.
    expect(parseSajuInput(JSON.parse(JSON.stringify(result)))).toMatchObject(JSON.parse(JSON.stringify(input)));
  });
});
