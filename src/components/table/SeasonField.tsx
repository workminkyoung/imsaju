import { SheepFlock } from './SheepFlock';

/**
 * 붉은 양의 해(2027 정미년) 배경.
 *
 * 카드 테이블 뒤에 픽셀 들판을 깔고 하늘에 해와 새해 문구를 얹는다. 카드와 칸이
 * 주인공이므로 뒤에 깔고, 칸과 겹치는 폭에서는 해와 문구를 숨긴다.
 * 좁은 화면은 로고 줄 가운데가 비어 있어 작은 해만 그 자리에 둔다.
 */
export function SeasonField() {
  return (
    <>
      <div className="season-field" aria-hidden>
        <SheepFlock />
      </div>

      <div
        className="season-sun ganji -top-[4.5rem] left-1/2 flex size-[72px] -translate-x-1/2 items-center justify-center text-2xl sm:hidden"
        aria-hidden
      >
        丁未
      </div>

      <div
        className="season-sun ganji top-32 left-[9%] hidden size-[216px] items-center justify-center text-[76px] min-[1100px]:flex"
        aria-hidden
      >
        丁未
      </div>

      <div className="pointer-events-none absolute top-46 right-[9%] hidden w-[250px] min-[1100px]:block">
        <p className="text-[34px] leading-[1.3] font-bold tracking-tight">
          2027 정미년
          <br />
          붉은 양의 해
        </p>
        <p className="mt-3 text-sm text-[var(--text-muted)]">새해에는 어떤 프로와 합이 맞을까요?</p>
      </div>
    </>
  );
}
