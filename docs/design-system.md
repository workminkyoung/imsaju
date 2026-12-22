# 픽셀 디자인 시스템

현재 테마는 **붉은 양의 해(2027 정미년)** 다. 크림색 하늘과 붉은 들판 위에 짙은 적갈색 카드를 놓는다.

카드(`public/cards/cardBase.png`), 카드 칸(`cardPlace.png`), 궁합보기 버튼(`btn*.png`)
이미지에서 실제 픽셀 색을 뽑아 정한 규칙이다. 토큰은 `src/app/globals.css` 맨 위
`--px-*` 에 있다. 새 화면 요소는 이 토큰만 쓴다.

## 색

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `--px-bg` | `#eee3c4` | 페이지 배경 (사이트 전체, 라이트·다크 공통) |
| `--px-on-bg` | `#3a1014` | 배경 위 글자 |
| `--px-on-bg-muted` | `#6b3a34` | 배경 위 보조 글자 |
| `--px-on-bg-accent` | `#a32a26` | 배경 위 강조 — 링크 hover, 포커스 외곽선, 끌어온 칸 라벨 |
| `--px-cream` | `#e0d8b0` | 카드·칸 테두리 크림, 패널 안 강조·포커스 외곽선 |
| `--px-cream-ink` | `#f3ecd0` | 짙은 적갈색(카드·칸) 위 글자 |
| `--px-deep` | `#3a1014` | 카드 바탕 |
| `--px-panel` | `#561a1e` | 카드 안 패널 |
| `--px-line` | `#b5524a` | 카드 안 테두리선 |
| `--px-slot` | `#7a2e2e` | 빈 칸 바탕 |
| `--px-outline` | `#282020` | 픽셀 외곽선 |
| `--px-btn` | `#b8402f` | 버튼 기본 |
| `--px-btn-ink` | `#ffffff` | 버튼 글자 |
| `--px-btn-hover` | `#cf553d` | 버튼 hover |
| `--px-btn-pressed` | `#7a2622` | 버튼 누름 |
| `--px-btn-disabled` | `#87706c` | 버튼 비활성 |

### 오행색 (짙은 적갈색 위)

| 목 | 화 | 토 | 금 | 수 |
|---|---|---|---|---|
| `--px-wood` `#5fd18a` | `--px-fire` `#ff6b6b` | `--px-earth` `#e8b85a` | `--px-metal` `#cfd4dc` | `--px-water` `#5aa2ff` |

패널이 모두 짙은 적갈색이라 UI 공통 오행색(`--wood` 등)도 이 값을 가리킨다.

### 화면용 토큰 → 픽셀 토큰

컴포넌트는 예전부터 쓰던 화면용 토큰을 그대로 쓰고, 그 토큰이 픽셀 토큰을 가리킨다.
라이트·다크 구분 없이 한 벌이다(페이지는 `color-scheme: light`, 패널 안은 `dark`).

| 화면용 토큰 | 가리키는 값 | 쓰임 |
|---|---|---|
| `--surface` | `--px-panel` | `.card` · `.surface` 패널 바탕 |
| `--surface-sunken` | `--px-deep` | 패널 안 한 단계 낮은 칸, `.field` 바탕 |
| `--border` | `--px-line` | 패널·표 테두리 |
| `--panel-text` / `--panel-text-muted` | `--px-cream-ink` / 그 68% | 패널 안 글자 |
| `--accent` | `--px-cream` | 제목·강조 글자, 막대, 포커스 |
| `--accent-soft` | `--px-slot` | 선택된 칸, 안내 띠 바탕 |
| `--on-accent` | `--px-deep` | 크림(`--accent`) 바탕 위 글자 |

## 글자색 규칙

- **배경 위**: 짙은 적갈색. 크림(`--px-cream`)은 배경에 묻히므로 강조에는 `--px-on-bg-accent` 를 쓴다. 루트의 `--text` / `--text-muted` 가 `--px-on-bg` / `--px-on-bg-muted` 다.
- **패널 안**: `.card` · `.surface` · `.field` 가 `--text` / `--text-muted` 를 패널용(`--panel-text*`)으로
  되돌린다. `.card` 가 아닌 곳에 패널 바탕을 칠하면 그 요소에 `surface` 클래스를 붙인다.
- **짙은 적갈색(카드·칸) 위**: `--px-cream-ink`.

## 픽셀 이미지 규칙

- 늘려 쓸 때는 반드시 `image-rendering: pixelated` (`.pixelated` 클래스).
- 배율은 정수배가 가장 깔끔하다. 1.5배까지는 허용. 궁합보기 버튼은 원본(86×40) 그대로 쓴다.
- 글씨가 든 이미지 버튼은 상태별 그림(기본·hover·누름·비활성)만 바꾸고, 글자는 `sr-only` 로 남긴다.
  예: `.px-btn-compat`.
- 그림자는 흐린 그림자보다 딱딱한 오프셋 그림자가 어울린다. `.card` 는 `3px 3px 0 --px-outline`.

## 버튼

- 글씨가 고정인 대표 버튼(궁합보기)은 이미지 버튼 `.px-btn-compat`.
- 글씨가 바뀌는 버튼(로딩 문구, 다시 생성 등)은 `.px-btn` — 이미지 버튼의 4상태 색
  (`--px-btn` · `-hover` · `-pressed` · `-disabled`)을 CSS 로 옮긴 것. 글자는 흰색.
- 보조 버튼은 테두리만 있는 버튼(크림 테두리·글자)으로 둔다.

## 이미지 목록

| 파일 | 크기 | 쓰임 |
|---|---|---|
| `cardBase.png` | 1065×1476 | 카드 앞면 배경 |
| `cardSample.png` | 1065×1476 | 앞면 배치 참고용(화면에 안 씀, 예전 초록 테마 그대로) |
| `cardPlace.png` | 160×222 | 궁합 A/B 칸 |
| `btnDefault/Hover/Pressed/Disabled.png` | 86×40 | 궁합보기 버튼 4상태 |

### 계절 그림 (`public/season/`)

메인 화면 배경은 `SeasonField.tsx` 가, 돌아다니는 양은 `SheepFlock.tsx` 가 그린다. 양은 배경 그림의
언덕선 위를 걸으므로, 들판 그림을 바꾸면 `SheepFlock.tsx` 의 `hillY` 도 함께 고친다.

| 파일 | 크기 | 쓰임 |
|---|---|---|
| `field.png` | 360×225 | 메인 들판 배경(양 없음) |
| `fieldMobile.png` | 98×211 | 640px 미만 들판 배경 |
| `sun.png` | 54×54 | 검붉은 해(`#641a1e`). 글자 丁未 는 CSS 로 얹는다 |
| `sheepFace.png` | 26×26 | 카드 앞면 캐릭터 자리 |
| `walkRed.png` · `walkWhite.png` | 150×24 | 양 동작 5프레임(서기·걷기 2장·풀 뜯기·눈 감기) |
| `sheepRed.png` | 30×24 | 카드 뒷면 |
