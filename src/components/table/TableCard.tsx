'use client';

import { useRef } from 'react';
import type { PublicProfile } from '@/lib/profiles';
import { cardSize, useFanConfig } from './fanConfig';
import { ELEMENTS, type Element } from '@/lib/saju/constants';

/**
 * 앞면 위 오행 색. 배경이 짙은 적갈색이라 읽기 화면용 색(elementColor.ts)은 묻힌다.
 * 디자인 시스템의 밝은 오행색(--px-*)을 쓴다.
 */
const FACE_ELEMENT_COLOR: Record<Element, string> = {
  목: 'var(--px-wood)', 화: 'var(--px-fire)', 토: 'var(--px-earth)', 금: 'var(--px-metal)', 수: 'var(--px-water)',
};

/** 배경 이미지의 오행 다섯 칸 가운데 x (%) */
const ELEMENT_COLUMN_X = [21, 36.2, 50.7, 64.8, 79.2];

type Props =
  | { kind: 'add'; onAdd: () => void }
  | {
      kind: 'profile';
      profile: PublicProfile;
      flipped: boolean;
      /** 뒤집었을 때 카드를 세워 보여 줄 자리. 부채꼴 모양을 아는 CardFan 이 정한다 */
      flippedTransform: string;
      /** 궁합 칸에 올라가 있으면 흐리게 */
      placed: boolean;
      /** 궁합 칸이 둘 다 찼는지 */
      slotsFull: boolean;
      onFlip: () => void;
      onViewSaju: () => void;
      onEdit: () => void;
      /** 끌지 않고 궁합 칸에 올리거나 내린다. 키보드와 스크린리더는 끌기를 할 수 없다 */
      onTogglePlaced: () => void;
      onDragStart: (event: React.PointerEvent) => void;
    };

/** 누른 뒤 이만큼 움직이면 클릭이 아니라 드래그로 본다. */
const DRAG_THRESHOLD = 6;

export function TableCard(props: Props) {
  // 카드 크기는 설정에서 온다. 튜너로 돌리면 여기부터 바뀐다.
  // 부채꼴의 '생성된 카드'이므로 칸(slotScale)이 아니라 cardScale 을 쓴다.
  const { cardScale } = useFanConfig();
  const { w: cardW, h: cardH } = cardSize(cardScale);

  if (props.kind === 'add') {
    return (
      <button
        type="button"
        onClick={props.onAdd}
        className="flex flex-col items-center justify-center table-card-focus rounded-xl border-2 border-dashed transition hover:-translate-y-2"
        style={{
          width: cardW,
          height: cardH,
          // 붉은 들판 위에 놓이므로 짙은 바탕에 크림 점선 + 크림 글자
          borderColor: 'var(--px-cream)',
          background: 'color-mix(in srgb, var(--px-deep) 60%, transparent)',
          color: 'var(--px-cream-ink)',
        }}
        aria-label="카드 추가"
      >
        <span className="text-2xl leading-none">+</span>
        <span className="mt-1.5 text-meta">카드 추가</span>
      </button>
    );
  }

  const {
    profile, flipped, flippedTransform, placed, slotsFull, onFlip, onViewSaju, onEdit, onTogglePlaced, onDragStart,
  } = props;
  const down = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  function handlePointerDown(event: React.PointerEvent) {
    down.current = { x: event.clientX, y: event.clientY };
    dragged.current = false;
  }

  function handlePointerMove(event: React.PointerEvent) {
    if (!down.current || dragged.current) return;
    const dx = event.clientX - down.current.x;
    const dy = event.clientY - down.current.y;
    if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    // 문턱을 넘었으니 드래그로 바꾼다. 이후 클릭은 무시한다.
    dragged.current = true;
    onDragStart(event);
  }

  function handlePointerUp() {
    // 움직이지 않았으면 탭으로 보고 뒤집는다.
    if (down.current && !dragged.current) onFlip();
    down.current = null;
  }

  return (
    <div
      className="table-card-focus relative rounded-xl select-none transition-[transform,opacity] duration-300"
      style={{
        width: cardW,
        height: cardH,
        perspective: 800,
        opacity: placed && !flipped ? 0.35 : 1,
        transform: flipped ? flippedTransform : undefined,
        cursor: 'grab',
        touchAction: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { down.current = null; }}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`${profile.label} 카드`}
      onKeyDown={(e) => {
        // 뒷면 버튼에서 올라온 키는 그 버튼의 것이다.
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFlip();
        }
      }}
    >
      <div
        className="relative size-full transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : undefined,
        }}
      >
        {/* 앞면 — 배경 이미지 위에 만세력 요약 */}
        <div
          className="table-card-face absolute inset-0 overflow-hidden rounded-xl"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <CardFront profile={profile} />
        </div>

        {/* 뒷면 — 개인정보 없이 행동만. 앞면 그림처럼 짙은 적갈색 바탕에 크림 테두리 + 안쪽 선 */}
        <div
          // 앞면이 보이는 동안에는 뒤에 숨은 버튼에 초점이 가지 않게 한다.
          inert={!flipped}
          className="table-card-face absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-2.5"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            borderColor: 'var(--px-cream)',
            background: 'var(--px-deep)',
            boxShadow: '0 2px 10px var(--px-shadow), inset 0 0 0 4px var(--px-deep), inset 0 0 0 6px var(--px-line)',
          }}
        >
          <img
            src="/season/sheepRed.png"
            alt=""
            draggable={false}
            className="pixelated mb-1"
            style={{ width: 90, height: 72 }}
          />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onViewSaju(); }}
            onPointerDown={(e) => e.stopPropagation()}
            className="px-btn min-h-11 max-h-14 w-full flex-1 px-2 text-label"
          >
            사주보기
          </button>
          <BackButton onClick={onTogglePlaced} disabled={slotsFull && !placed}>
            {placed ? '궁합에서 빼기' : slotsFull ? '궁합 칸이 찼어요' : '궁합에 올리기'}
          </BackButton>
          <BackButton onClick={onEdit}>수정</BackButton>
        </div>
      </div>
    </div>
  );
}

/** 뒷면의 글자 버튼. 카드 자체의 누르기·끌기와 겹치지 않게 이벤트를 여기서 끊는다. */
function BackButton({ onClick, disabled, children }: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerDown={(e) => e.stopPropagation()}
      className="max-h-14 min-h-10 w-full flex-1 cursor-pointer text-label underline-offset-2 transition hover:underline focus-visible:outline-(--px-cream) disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
      style={{ color: 'var(--px-cream-ink)' }}
    >
      {children}
    </button>
  );
}

/**
 * 앞면. 배경 이미지(cardSample.png 참고)의 빈칸에 맞춰 이미지 대비 % 좌표로 배치하고,
 * 글자는 카드 폭 기준(cqw)으로 잡아 카드 크기가 바뀌어도 자리가 유지되게 한다.
 * 가운데 괄호 틀(캐릭터 자리)에는 올해의 붉은 양 얼굴을 넣는다.
 */
export function CardFront({ profile }: { profile: PublicProfile }) {
  const { face } = profile;
  const max = face ? Math.max(...ELEMENTS.map((e) => face.elements[e]), 1) : 1;

  return (
    <div
      className="relative size-full select-none"
      style={{
        containerType: 'inline-size',
        background: 'url(/cards/cardBase.png) center / 100% 100% no-repeat',
        imageRendering: 'pixelated',
        color: 'var(--px-cream-ink)',
      }}
    >
      {/* 이름 — 위쪽 ✦ 사이 */}
      <span
        className="absolute truncate text-center font-bold leading-none"
        style={{ left: '31%', right: '31%', top: '12%', fontSize: '7cqw' }}
      >
        {/*
          호칭은 화면에만 붙인다. 저장된 이름은 그대로다.
          ✦ 사이 칸이 좁아 "김민경 프로"까지 한 줄에 들어가도록 글자를 조금 줄였다.
        */}
        {profile.label} 프로
      </span>

      {/* 붉은 양 얼굴 — 가운데 괄호 틀 안 */}
      <img
        src="/season/sheepFace.png"
        alt=""
        draggable={false}
        className="pixelated absolute"
        style={{ left: '40.2%', width: '19.6%', top: '19.7%' }}
      />

      {face && (
        <>
          {/* 띠·일주 — ─✦ 사이 */}
          <span
            className="absolute truncate text-center leading-none"
            style={{ left: '23%', right: '23%', top: '36.4%', fontSize: '4.6cqw', letterSpacing: '-0.02em' }}
          >
            {face.identity}
          </span>

          {/* 오행 막대 — 가장 강한 오행을 꽉 찬 막대로 */}
          {ELEMENTS.map((e, i) => (
            <span
              key={e}
              className="absolute overflow-hidden rounded-full"
              style={{
                left: `${ELEMENT_COLUMN_X[i] - 5.5}%`,
                width: '11%',
                top: '58.4%',
                height: '1.3%',
                background: 'var(--px-track)',
              }}
              title={`${e} ${face.elements[e]}%`}
            >
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${(face.elements[e] / max) * 100}%`,
                  background: FACE_ELEMENT_COLOR[e],
                }}
              />
            </span>
          ))}

          {/* 주요 키워드 */}
          <div
            className="absolute flex flex-wrap items-center justify-center"
            style={{ left: '14%', right: '14%', top: '72.6%', bottom: '20.4%', gap: '2cqw' }}
          >
            {face.keywords.map((k) => (
              <span
                key={k.text}
                className="whitespace-nowrap leading-none"
                style={{
                  fontSize: '3.8cqw',
                  padding: '1.4cqw 2cqw',
                  border: `0.5cqw solid ${FACE_ELEMENT_COLOR[k.element]}`,
                  borderRadius: '1.5cqw',
                  color: FACE_ELEMENT_COLOR[k.element],
                }}
              >
                {k.text}
              </span>
            ))}
          </div>

          {/* 한 줄 소개 */}
          <span
            className="absolute truncate text-center leading-none"
            style={{ left: '16%', right: '16%', top: '86.2%', fontSize: '4.3cqw' }}
          >
            ✦ {face.tagline} ✦
          </span>
        </>
      )}
    </div>
  );
}
