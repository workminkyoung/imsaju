/**
 * 이름처럼 미리 알 수 없는 말 뒤에 붙는 조사.
 *
 * 받침에 따라 모양이 달라지므로 문장에 "은"이나 "가"를 박아 두면 이름에 따라 틀린다.
 * 영문처럼 읽는 법을 알 수 없는 말은 추측하지 않고 "은(는)"으로 함께 적는다.
 */

/** [받침 있을 때, 받침 없을 때] */
const PAIRS = {
  '은/는': ['은', '는'],
  '이/가': ['이', '가'],
  '을/를': ['을', '를'],
  '과/와': ['과', '와'],
  '으로/로': ['으로', '로'],
} as const;

export type Josa = keyof typeof PAIRS;

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const FINALS = 28;
/** 종성 번호 — ㄹ. "서울로"처럼 '으로/로'에서만 받침 없는 말과 같이 움직인다. */
const RIEUL = 8;

/** 숫자를 한자음으로 읽었을 때의 종성 번호. 영 일 이 삼 사 오 육 칠 팔 구 */
const DIGIT_FINALS = [21, RIEUL, 0, 16, 0, 0, 1, RIEUL, RIEUL, 0];

/** 마지막 글자의 종성 번호. 0 은 받침 없음, null 은 읽는 법을 모름. */
function finalOf(word: string): number | null {
  const last = word.trim().at(-1);
  if (!last) return null;
  if (last >= '0' && last <= '9') return DIGIT_FINALS[Number(last)];
  const code = last.charCodeAt(0);
  if (code < HANGUL_FIRST || code > HANGUL_LAST) return null;
  return (code - HANGUL_FIRST) % FINALS;
}

/** 말 뒤에 맞는 조사를 붙여 돌려준다. */
export function withJosa(word: string, josa: Josa): string {
  const [closed, open] = PAIRS[josa];
  const final = finalOf(word);
  if (final === null) return `${word}${josa === '으로/로' ? '(으)로' : `${closed}(${open})`}`;
  const isOpen = final === 0 || (josa === '으로/로' && final === RIEUL);
  return `${word}${isOpen ? open : closed}`;
}
