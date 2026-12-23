'use client';

import type { ReactNode } from 'react';
import { Disclosure } from './Disclosure';
import { Segmented } from './Segmented';
import { lastDay, leapMonthExists, visibleDay, type BirthDraft, type BirthErrors } from '@/lib/birthDraft';
import { CITIES } from '@/lib/cities';

interface Props {
  draft: BirthDraft;
  onChange: (patch: Partial<BirthDraft>) => void;
  errors: BirthErrors;
}

/** validate.ts 가 받는 범위(1900~2050년) */
const FIRST_YEAR = 1900;
const LAST_YEAR = 2050;

const GENDERS = [
  { value: 'male', label: '남자' },
  { value: 'female', label: '여자' },
] as const;

const CALENDARS = [
  { value: 'solar', label: '양력' },
  { value: 'lunar', label: '음력' },
] as const;

const SOLAR_TIME_MODES = [
  ['longitude', '경도 보정', '출생지 경도로 평균태양시를 구합니다. 국내 만세력의 일반적 관행입니다.'],
  ['apparent', '경도 + 균시차', '균시차(최대 ±16분)까지 반영한 진태양시. 가장 엄밀합니다.'],
  ['none', '보정 없음', '입력한 표준시를 그대로 씁니다.'],
] as const;

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const toNumber = (value: string) => (value === '' ? '' : Number(value));

/** 이름·성별과 출생 정보. 값은 폼(ProfileEditor)이 쥐고 있다. */
export function BirthFields({ draft, onChange, errors }: Props) {
  const thisYear = new Date().getFullYear();
  const dateError = errors.year ?? errors.month ?? errors.day;
  const timeError = errors.hour ?? errors.minute;
  const leap = leapMonthExists(draft);

  return (
    <>
      <FormSection title="기본 정보">
        <div>
          <label className="label" htmlFor="name">이름 (선택)</label>
          <input
            id="name"
            className="field"
            value={draft.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="홍길동"
            maxLength={40}
            autoComplete="off"
            aria-describedby="name-help"
          />
          <p id="name-help" className="mt-2 text-meta text-muted">
            카드에 표시됩니다. 비워 두면{' '}
            <span className="whitespace-nowrap">「이름 없음」으로</span> 저장됩니다.
          </p>
        </div>

        <div>
          <span id="gender-label" className="label">성별</span>
          <Segmented
            name="gender"
            labelledBy="gender-label"
            options={GENDERS}
            value={draft.gender}
            onChange={(gender) => onChange({ gender })}
            errorId={errors.gender && 'gender-error'}
          />
          <FieldError id="gender-error" message={errors.gender} />
        </div>
      </FormSection>

      <FormSection title="출생 정보">
        <div role="group" aria-labelledby="date-label">
          <div className="mb-3 flex items-center justify-between gap-4">
            <span id="date-label" className="label mb-0">생년월일</span>
            <Segmented
              name="calendar"
              labelledBy="date-label"
              options={CALENDARS}
              value={draft.calendar}
              onChange={(calendar) => onChange({ calendar })}
              className="w-44"
            />
          </div>

          <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-2 sm:gap-3">
            <Select
              id="year"
              label="태어난 연도"
              placeholder="연도"
              value={draft.year}
              onChange={(year) => onChange({ year })}
              errorId={errors.year && 'date-error'}
            >
              {/* 위쪽부터 고르기 쉽게 올해부터 거꾸로 둔다. 미래 연도도 계산할 수 있어 끝에 남긴다 */}
              {range(FIRST_YEAR, thisYear).reverse().map((y) => <option key={y} value={y}>{y}년</option>)}
              <optgroup label="앞으로의 연도">
                {range(thisYear + 1, LAST_YEAR).map((y) => <option key={y} value={y}>{y}년</option>)}
              </optgroup>
            </Select>
            <Select
              id="month"
              label="태어난 월"
              placeholder="월"
              value={draft.month}
              onChange={(month) => onChange({ month })}
              errorId={errors.month && 'date-error'}
            >
              {range(1, 12).map((m) => <option key={m} value={m}>{m}월</option>)}
            </Select>
            <Select
              id="day"
              label="태어난 일"
              placeholder="일"
              value={visibleDay(draft)}
              onChange={(day) => onChange({ day })}
              errorId={errors.day && 'date-error'}
            >
              {range(1, lastDay(draft)).map((d) => <option key={d} value={d}>{d}일</option>)}
            </Select>
          </div>
          <FieldError id="date-error" message={dateError} />

          {draft.calendar === 'lunar' && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3">
              <label className="check-row text-body">
                <input
                  type="checkbox"
                  checked={draft.isLeapMonth && leap === true}
                  disabled={leap !== true}
                  onChange={(e) => onChange({ isLeapMonth: e.target.checked })}
                  aria-describedby="leap-help"
                />
                윤달
              </label>
              <span id="leap-help" className="text-help text-muted">
                {leap === null && '연도와 월을 고르면 선택할 수 있습니다.'}
                {leap === false && '이 달에는 윤달이 없습니다.'}
                {leap === true && `윤${draft.month}월에 태어났다면 선택해 주세요.`}
              </span>
            </div>
          )}
        </div>

        <div role="group" aria-labelledby="time-label">
          <div className="mb-1 flex items-center justify-between gap-4">
            <span id="time-label" className="label mb-0">출생 시간</span>
            <label className="check-row text-label">
              <input
                type="checkbox"
                checked={draft.timeUnknown}
                onChange={(e) => onChange({ timeUnknown: e.target.checked })}
              />
              시간 모름
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {/* 모름을 켜면 칸을 비워 보여 준다. 고른 값은 남겨 두어 다시 끄면 돌아온다 */}
            <Select
              id="hour"
              label="태어난 시"
              placeholder={draft.timeUnknown ? '모름' : '시'}
              value={draft.timeUnknown ? '' : draft.hour}
              disabled={draft.timeUnknown}
              onChange={(hour) => onChange({ hour })}
              errorId={errors.hour && 'time-error'}
            >
              {range(0, 23).map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}시</option>)}
            </Select>
            <Select
              id="minute"
              label="태어난 분"
              placeholder={draft.timeUnknown ? '모름' : '분'}
              value={draft.timeUnknown ? '' : draft.minute}
              disabled={draft.timeUnknown}
              onChange={(minute) => onChange({ minute })}
              errorId={errors.minute && 'time-error'}
            >
              {range(0, 59).map((m) => <option key={m} value={m}>{String(m).padStart(2, '0')}분</option>)}
            </Select>
          </div>
          <FieldError id="time-error" message={timeError} />
          {draft.timeUnknown && (
            <p className="mt-2 text-help text-muted">
              시간을 추정하지 않고 연·월·일 세 기둥만으로 봅니다.
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="city">출생지</label>
          <select
            id="city"
            className="field"
            value={draft.city}
            onChange={(e) => onChange({ city: e.target.value })}
            aria-describedby="city-help"
          >
            {(['국내', '해외'] as const).map((group) => (
              <optgroup key={group} label={group}>
                {CITIES.filter((c) => c.group === group).map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <p id="city-help" className="mt-2 text-help text-muted">
            {draft.solarTimeMode === 'none'
              ? '전문 설정에서 지역에 따른 시간 보정을 꺼 두었습니다.'
              : '출생 지역에 맞춰 시간을 자동으로 보정해요.'}{' '}
            목록에 없으면 가까운 도시를 골라 주세요.
          </p>
        </div>

        <Disclosure
          openLabel="설정 보기"
          summary={
            <>
              <span className="block text-label">전문 설정 (선택)</span>
              <span className="block text-meta text-muted">
                {SOLAR_TIME_MODES.find(([value]) => value === draft.solarTimeMode)![1]}
                {draft.lateZiHour && ' · 야자시 적용'}
              </span>
            </>
          }
        >
          <fieldset>
            <legend className="label">시간 보정 방식</legend>
            {SOLAR_TIME_MODES.map(([value, label, description]) => (
              <label key={value} className="check-row check-row-top py-2 text-body">
                <input
                  type="radio"
                  name="solarTimeMode"
                  checked={draft.solarTimeMode === value}
                  onChange={() => onChange({ solarTimeMode: value })}
                />
                <span>
                  <span className="font-medium">{label}</span>
                  <span className="block text-help text-muted">{description}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="mt-2 text-help text-muted">
            어느 방식이든 태어난 때의 표준시와 서머타임은 자동으로 반영합니다.
          </p>

          <label className="check-row check-row-top mt-4 py-2 text-body">
            <input
              type="checkbox"
              checked={draft.lateZiHour}
              onChange={(e) => onChange({ lateZiHour: e.target.checked })}
            />
            <span>
              <span className="font-medium">야자시 관법 적용</span>
              <span className="block text-help text-muted">
                23시 이후 출생의 일주를 다음 날로 넘기지 않습니다. 시주만 다음 날 자시로 봅니다.
              </span>
            </span>
          </label>
        </Disclosure>
      </FormSection>
    </>
  );
}

/** 폼 안의 한 묶음. 상자를 겹치지 않고 가로선과 제목으로 나눈다. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="form-section">
      <h3 className="text-title text-brand">{title}</h3>
      <div className="mt-4 space-y-6">{children}</div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} className="error-text mt-2 text-help">{message}</p>;
}

function Select({
  id, label, placeholder, value, onChange, errorId, disabled, children,
}: {
  id: string;
  label: string;
  /** 아직 고르지 않았을 때 보이는 말. 고를 수 있는 값이 아니다 */
  placeholder: string;
  value: number | '';
  onChange: (value: number | '') => void;
  errorId?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <select
      id={id}
      aria-label={label}
      aria-required={!disabled}
      aria-invalid={Boolean(errorId)}
      aria-describedby={errorId}
      disabled={disabled}
      className="field"
      value={value}
      onChange={(e) => onChange(toNumber(e.target.value))}
    >
      <option value="" disabled hidden>{placeholder}</option>
      {children}
    </select>
  );
}
