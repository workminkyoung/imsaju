import type { Element } from '@/lib/saju/constants';

/** 오행별 글자·막대 색. 값은 globals.css 가 놓인 면(밝은 면, 버건디 면)에 맞춰 바꾼다. */
export const ELEMENT_COLOR: Record<Element, string> = {
  목: 'var(--wood)',
  화: 'var(--fire)',
  토: 'var(--earth)',
  금: 'var(--metal)',
  수: 'var(--water)',
};
