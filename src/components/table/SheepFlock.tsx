'use client';

import { useEffect, useRef, useState } from 'react';

/*
 * 들판의 양 떼.
 *
 * 배경 그림(field.png)과 같은 픽셀 좌표계에서 움직인다. 바깥 틀(.season-world)이 배경을
 * 화면에 맞춰 늘리므로, 여기서는 그림 기준 픽셀로만 생각하고 화면에는 % 로 놓는다.
 * 양은 저마다 정해진 구간(range) 안에서만 돌아다녀 서로 겹치거나 카드 뒤로 사라지지 않는다.
 */

/** 양 한 칸의 크기(그림 픽셀). 시트에는 다섯 프레임이 가로로 붙어 있다. */
const SHEEP_W = 30;
const SHEEP_H = 24;
/** 양의 발이 언덕선에 닿도록 끌어올리는 높이 */
const FOOT = 20;

const FRAME = { stand: 0, walkA: 1, walkB: 2, graze: 3, blink: 4 } as const;
type Frame = (typeof FRAME)[keyof typeof FRAME];

/** 한 번 움직이는 간격(ms). 픽셀 그림이라 매 프레임 부드럽게 미는 것보다 끊어 움직이는 편이 어울린다. */
const TICK = 100;
const WALK_SPEED = 0.35;
const RUN_SPEED = 1;

const BLEATS = ['메에~', '음메?', '메헤헤', '간지러워!'];
const RED_BLEATS = ['새해 복 많이 받아요!', '올해는 내가 주인공!', '메에~ 좋은 합이에요'];

interface SheepSpec {
  id: string;
  red?: boolean;
  /** 돌아다니는 구간. 양의 왼쪽 끝 x (그림 픽셀) */
  range: readonly [number, number];
  start: number;
  /** 서 있는 언덕. 0 이 가장 멀다 */
  hill: 0 | 1 | 2;
  /** 처음 보는 방향. 1 은 오른쪽 */
  facing: 1 | -1;
}

interface World {
  width: number;
  height: number;
  /** 배경 그림을 그릴 때 쓴 언덕 기준선 */
  base: number;
  sheep: readonly SheepSpec[];
}

const DESKTOP: World = {
  width: 360,
  height: 225,
  base: 128,
  sheep: [
    { id: 'd1', range: [272, 312], start: 292, hill: 0, facing: -1 },
    { id: 'd2', range: [1, 16], start: 14, hill: 1, facing: 1 },
    { id: 'd3', range: [46, 56], start: 50, hill: 1, facing: -1 },
    { id: 'd4', red: true, range: [306, 329], start: 322, hill: 1, facing: -1 },
    { id: 'd5', range: [0, 14], start: 4, hill: 2, facing: 1 },
    { id: 'd6', range: [318, 330], start: 328, hill: 2, facing: -1 },
  ],
};

const MOBILE: World = {
  width: 98,
  height: 211,
  base: 124,
  sheep: [
    { id: 'm1', range: [1, 18], start: 2, hill: 0, facing: 1 },
    { id: 'm2', red: true, range: [50, 67], start: 66, hill: 0, facing: -1 },
  ],
};

/** 배경 그림의 언덕선. 그림을 만든 식과 같아야 양의 발이 땅에 붙는다. */
function hillY(base: number, hill: 0 | 1 | 2, x: number): number {
  if (hill === 0) return base + 6 * Math.sin(x / 38 + 1) + 4 * Math.sin(x / 17);
  if (hill === 1) return base + 26 + 9 * Math.sin(x / 55 + 3.4) + 2 * Math.sin(x / 13);
  return base + 58 + 8 * Math.sin(x / 70 + 0.6);
}

function place(world: World, spec: SheepSpec, x: number) {
  const y = Math.trunc(hillY(world.base, spec.hill, x + SHEEP_W / 2)) - FOOT;
  return { left: `${(x / world.width) * 100}%`, top: `${(y / world.height) * 100}%` };
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

export function SheepFlock() {
  return (
    <>
      <Flock world={DESKTOP} className="season-world season-world-desktop" />
      <Flock world={MOBILE} className="season-world season-world-mobile" />
    </>
  );
}

function Flock({ world, className }: { world: World; className: string }) {
  return (
    <div className={className} aria-hidden>
      {world.sheep.map((spec) => (
        <Sheep key={spec.id} world={world} spec={spec} />
      ))}
    </div>
  );
}

function Sheep({ world, spec }: { world: World; spec: SheepSpec }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const [cheer, setCheer] = useState<{ key: number; text: string; alignRight: boolean } | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const flip = flipRef.current;
    const sprite = spriteRef.current;
    if (!root || !flip || !sprite) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let x = spec.start;
    let facing: number = spec.facing;
    let mode: 'idle' | 'graze' | 'walk' = 'idle';
    let target = x;
    let speed = WALK_SPEED;
    let until = performance.now() + between(500, 3500);
    let blinkAt = performance.now() + between(1500, 5000);
    let step = 0;
    let last = 0;
    let raf = 0;
    let clearCheer: ReturnType<typeof setTimeout> | undefined;

    const show = (frame: Frame) => {
      sprite.style.backgroundPositionX = `${frame * 25}%`;
    };
    const walkTo = (next: number, pace: number) => {
      target = next;
      speed = pace;
      mode = 'walk';
      facing = target < x ? -1 : 1;
      flip.style.transform = `scaleX(${facing})`;
    };
    /** 지금 자리에서 어느 정도 떨어진 곳. 구간이 좁으면 먼 쪽 끝을 고른다. */
    const nextSpot = () => {
      const [min, max] = spec.range;
      const spot = between(min, max);
      if (Math.abs(spot - x) >= 4) return spot;
      return x - min > max - x ? min : max;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < TICK) return;
      last = now;
      // 다른 화면 폭용 양 떼는 display: none 이다. 보이지 않으면 쉰다.
      if (root.offsetWidth === 0) return;
      if (reduceMotion.matches) {
        show(FRAME.stand);
        return;
      }

      if (mode === 'walk') {
        const left = target - x;
        if (Math.abs(left) <= speed) {
          x = target;
          mode = 'idle';
          until = now + between(1200, 4000);
          show(FRAME.stand);
        } else {
          x += Math.sign(left) * speed;
          step += 1;
          const pace = speed > WALK_SPEED ? 1 : 2;
          show(Math.floor(step / pace) % 2 === 0 ? FRAME.walkA : FRAME.walkB);
        }
        const at = place(world, spec, x);
        root.style.left = at.left;
        root.style.top = at.top;
        return;
      }

      if (now >= until) {
        const dice = Math.random();
        if (dice < 0.55) {
          walkTo(nextSpot(), WALK_SPEED);
          return;
        }
        mode = dice < 0.85 ? 'graze' : 'idle';
        until = now + between(1500, 3500);
      }

      if (mode === 'graze') {
        // 가끔 고개를 들어 풀을 씹는다
        show(Math.floor(now / 700) % 4 === 3 ? FRAME.stand : FRAME.graze);
        return;
      }
      if (now >= blinkAt + 180) blinkAt = now + between(1500, 5000);
      show(now >= blinkAt ? FRAME.blink : FRAME.stand);
    };
    raf = requestAnimationFrame(tick);

    /*
     * 들판은 카드 뒤(z-index 음수)에 깔려 있어 클릭이 위쪽 칸에 먼저 닿는다. 층을 올리면
     * 양이 카드를 가리므로, 창에서 클릭을 듣고 누른 자리에 양이 있는지 따로 찾는다.
     * 카드·버튼·도움말이 그 위에 있으면 양은 모른 척한다.
     */
    const isOnMe = (event: MouseEvent) => {
      const first = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((el) => el.closest('button, a, [role="button"], [role="dialog"], [data-sheep]'));
      return first?.closest('[data-sheep]') === root;
    };

    let pressed = false;
    const onDown = (event: PointerEvent) => {
      pressed = isOnMe(event);
    };
    const onClick = (event: MouseEvent) => {
      // 카드를 끌다가 양 위에서 놓은 것은 클릭으로 치지 않는다
      if (!pressed || !isOnMe(event)) return;
      pressed = false;
      setCheer((prev) => ({
        key: (prev?.key ?? 0) + 1,
        text: pick(spec.red ? RED_BLEATS : BLEATS),
        // 말풍선이 화면 밖으로 나가지 않게 안쪽으로 펼친다
        alignRight: x + SHEEP_W / 2 > world.width / 2,
      }));
      clearTimeout(clearCheer);
      clearCheer = setTimeout(() => setCheer(null), 1600);
      if (reduceMotion.matches) return;

      flip.getAnimations().forEach((animation) => animation.cancel());
      const turn = `scaleX(${facing})`;
      flip.animate(
        [
          { transform: `${turn} scale(1.12, 0.82)`, offset: 0.12 },
          { transform: `translateY(-55%) ${turn} scale(0.94, 1.08)`, offset: 0.42 },
          { transform: `${turn} scale(1.1, 0.86)`, offset: 0.74 },
          { transform: `translateY(-14%) ${turn}`, offset: 0.87 },
          { transform: turn },
        ],
        { duration: 620, easing: 'ease-out' },
      );
      // 뛰고 나서 총총 자리를 옮긴다
      mode = 'idle';
      show(FRAME.stand);
      until = Infinity;
      clearTimeout(runTimer);
      runTimer = setTimeout(() => walkTo(nextSpot(), RUN_SPEED), 700);
    };
    let runTimer: ReturnType<typeof setTimeout> | undefined;

    window.addEventListener('pointerdown', onDown);
    window.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(clearCheer);
      clearTimeout(runTimer);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('click', onClick);
    };
  }, [world, spec]);

  return (
    <div
      ref={rootRef}
      data-sheep={spec.red ? 'red' : 'white'}
      className="season-sheep"
      style={{
        ...place(world, spec, spec.start),
        width: `${(SHEEP_W / world.width) * 100}%`,
        height: `${(SHEEP_H / world.height) * 100}%`,
        zIndex: cheer ? 3 : spec.hill,
      }}
    >
      <div
        ref={flipRef}
        className="size-full origin-[50%_85%]"
        style={{ transform: `scaleX(${spec.facing})` }}
      >
        <div
          ref={spriteRef}
          className="season-sheep-sprite"
          style={{ backgroundImage: `url(/season/walk${spec.red ? 'Red' : 'White'}.png)` }}
        />
      </div>

      {cheer && (
        <div key={cheer.key}>
          <span className={`season-bubble ${cheer.alignRight ? 'right-0' : 'left-0'}`}>
            {cheer.text}
          </span>
          {[-1, 0, 1].map((side) => (
            <span
              key={side}
              className="season-spark"
              style={
                {
                  '--drift': `${side * 34}px`,
                  '--spark': spec.red ? 'var(--px-earth)' : 'var(--px-spark)',
                  animationDelay: `${Math.abs(side) * 70}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
