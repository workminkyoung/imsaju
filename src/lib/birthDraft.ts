/**
 * 카드 폼에 적는 중인 값.
 *
 * 저장하는 SajuInput 과 달리 **아직 고르지 않은 칸('')** 을 가질 수 있다. 예전에는 1990년 1월 1일
 * 12시, 남자를 채워 둔 채 시작해서 아무것도 고르지 않아도 남의 사주가 저장됐다. 빈 칸은 빈 칸으로
 * 두고, 다 채워졌을 때만 SajuInput 으로 바꾼다.
 */

import { hasLeapMonth, lunarToSolar } from './lunar';
import type { SajuInput } from './saju/types';

type Unset = '';

export interface BirthDraft {
  name: string;
  gender: SajuInput['gender'] | Unset;
  calendar: SajuInput['calendar'];
  year: number | Unset;
  month: number | Unset;
  day: number | Unset;
  isLeapMonth: boolean;
  timeUnknown: boolean;
  hour: number | Unset;
  minute: number | Unset;
  city: string;
  solarTimeMode: NonNullable<SajuInput['solarTimeMode']>;
  lateZiHour: boolean;
}

export type BirthField = 'gender' | 'year' | 'month' | 'day' | 'hour' | 'minute';
export type BirthErrors = Partial<Record<BirthField, string>>;

/** 화면에 놓인 순서. 저장이 막히면 이 순서로 첫 오류 칸을 찾아 초점을 옮긴다. */
export const BIRTH_FIELD_ORDER: readonly BirthField[] = [
  'gender', 'year', 'month', 'day', 'hour', 'minute',
];

/** 새 카드는 빈 칸에서, 수정은 저장된 값에서 시작한다. */
export function toDraft(saved?: SajuInput): BirthDraft {
  return {
    name: saved?.name ?? '',
    gender: saved?.gender ?? '',
    calendar: saved?.calendar ?? 'solar',
    year: saved?.year ?? '',
    month: saved?.month ?? '',
    day: saved?.day ?? '',
    isLeapMonth: saved?.isLeapMonth ?? false,
    timeUnknown: saved?.timeUnknown ?? false,
    hour: saved?.hour ?? '',
    minute: saved?.minute ?? '',
    city: saved?.city ?? '서울',
    solarTimeMode: saved?.solarTimeMode ?? 'longitude',
    lateZiHour: saved?.lateZiHour ?? false,
  };
}

/** 고를 수 있는 마지막 날. 음력은 29~30일이라 30까지 두고 저장할 때 확인한다. */
export function lastDay({ calendar, year, month }: BirthDraft): number {
  if (calendar === 'lunar') return 30;
  if (month === '') return 31;
  // 연도를 아직 안 골랐으면 2월 29일을 막지 않는다.
  return new Date(Date.UTC(year === '' ? 2000 : year, month, 0)).getUTCDate();
}

/**
 * 지금 화면에 보이는 날.
 *
 * 31일을 고른 뒤 2월로 바꾸면 28일로 끌어내리지 않고 비운다. 고른 적 없는 날이 저장되면 안 된다.
 */
export function visibleDay(draft: BirthDraft): number | Unset {
  return draft.day !== '' && draft.day <= lastDay(draft) ? draft.day : '';
}

/** 고른 연·월에 윤달이 있는지. 연·월을 아직 안 골랐으면 null */
export function leapMonthExists({ calendar, year, month }: BirthDraft): boolean | null {
  if (calendar !== 'lunar' || year === '' || month === '') return null;
  return hasLeapMonth(year, month);
}

const MISSING_DATE = '태어난 연도, 월, 일을 모두 선택해 주세요.';
const MISSING_TIME = '태어난 시와 분을 선택해 주세요. 모르면 「시간 모름」을 선택해 주세요.';

/** 폼을 확인해 저장할 값이나 칸별 오류 중 하나를 돌려준다. */
export function checkDraft(
  draft: BirthDraft,
): { input: SajuInput; errors?: undefined } | { input?: undefined; errors: BirthErrors } {
  const { gender, year, month, hour, minute, calendar, timeUnknown } = draft;
  const day = visibleDay(draft);
  const isLeapMonth = draft.isLeapMonth && leapMonthExists(draft) === true;
  const errors: BirthErrors = {};

  if (gender === '') errors.gender = '성별을 선택해 주세요.';
  if (year === '') errors.year = MISSING_DATE;
  if (month === '') errors.month = MISSING_DATE;
  if (day === '') errors.day = MISSING_DATE;
  if (!timeUnknown && hour === '') errors.hour = MISSING_TIME;
  if (!timeUnknown && minute === '') errors.minute = MISSING_TIME;

  if (calendar === 'lunar' && year !== '' && month !== '' && day !== '') {
    try {
      lunarToSolar(year, month, day, isLeapMonth);
    } catch {
      errors.day = `음력 ${year}년 ${isLeapMonth ? '윤' : ''}${month}월에는 ${day}일이 없습니다. 날짜를 확인해 주세요.`;
    }
  }

  if (
    gender === '' || year === '' || month === '' || day === '' ||
    Object.keys(errors).length > 0
  ) {
    return { errors };
  }

  return {
    input: {
      name: draft.name,
      calendar,
      year,
      month,
      day,
      isLeapMonth,
      timeUnknown,
      hour: timeUnknown || hour === '' ? undefined : hour,
      minute: timeUnknown || minute === '' ? undefined : minute,
      gender,
      city: draft.city,
      solarTimeMode: draft.solarTimeMode,
      lateZiHour: draft.lateZiHour,
    },
  };
}
