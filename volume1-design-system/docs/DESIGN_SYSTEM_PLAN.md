# Volume. 1 (`vol.1`) Design System 기획서
**“Conductive Blueprint — 전기 회로 기초를 여는 첫 번째 공학 도면 인터페이스”**

- **브랜드명 및 축약 로고**: **Volume. 1** / **`vol.1`** (전기 회로 기초를 시작하는 첫 번째 권, `Volt`의 중의적 결합)
- **기반 레퍼런스**: [VOLTAIC Design System Guide v1.0](../../design-system-guide/README.md), [voltaic-tokens.css](../../design-system-guide/voltaic-tokens.css), `kovalseo.com` (순수 모노톤 배경), `starforge.energy` (구조적 섹션 구분 프레임)
- **대상 스택**: Next.js 15, React 19, Tailwind CSS v4 (`@theme static`), Three.js (`@react-three/fiber`)
- **기본 테마 및 포인트 컬러**: **Light Monotone Default** (`#F4F4F2` / `#FFFFFF` / `#111110` 단일 잉크 알파 계층) + **Warm Lemon (`#F7F249`)** + 하단 `#111110` 다크 반전 클로저
- **문서 범위**: 디자인 시스템 기획서 v2.4 (전체화면 반응형, 전선 전용 섹션 구분, 모노톤 바탕 필수화, 섹션 거리 규정, 비대칭 그리드 실측 수치, 줄바꿈 2대 철칙 및 상태/전류색 토큰 동기화 완료)

---

## 1. 기획 개요 및 v1.0 → `Volume. 1` 전환 전략

기존 **VOLTAIC v1.0**은 전기 입문자를 위한 명확한 회로 시뮬레이션, KEC 121.2 전선 색상 규격, 3D 실물 부품 렌더링, 비차단형 진단 피드백 등 검증된 교육 도메인 구조를 갖추고 있습니다. 다만 전체 화면이 청회색(`#EDF2F9`)과 네이비(`#1E3A8A`) 계열로 구성되어 있어, KEC 중성선 청색(`#2563EB`)과 UI 강조색이 시각적으로 경합하며 범용 교육 플랫폼에 가까운 인상을 주었습니다.

신규 **`Volume. 1`** 디자인 시스템은 v1.0의 검증된 전기 교육 및 회로 규격을 100% 계승하면서, **`kovalseo.com`의 순수 무채색 모노톤 배경**, **텍스트와 겹치지 않는 상단 독립 여백 배경 전선 레이어(`BUS-00`~`08`)**, **Warm Lemon (`#F7F249`) 포인트 컬러**, **확정된 3종 서체(`KIMM`, `EliceDigitalBaeum`, `JetBrains Mono`)**, 그리고 **전역 격식체 통일 및 중간점 전면 금지** 표기 규칙을 통합합니다.

### v1.0 대비 핵심 변경 사항

| 항목 | VOLTAIC v1.0 (기존) | Volume. 1 v2.4 (확정 기획) | 전환 목적 |
| :--- | :--- | :--- | :--- |
| **브랜드명 및 로고** | VOLTAIC | **Volume. 1** (축약형 **`vol.1`** 반응형 로고) | 전기 회로 기초의 첫 장(卷)을 여는 정체성 확립 |
| **배경 및 분위기** | 쿨 블루 청사진 + 네이비 버튼 | **`kovalseo.com` 단일 잉크 알파 모노톤 (`#FFFFFF` / `#F4F4F2` / `#111110` 15%, 35%, 55%) + `4×4px` 미세 래스터 톤 필수 유지 + Warm Lemon** | 불투명 회색 난립 제거, 어떤 표면에서도 일관된 공학 대비 및 모노톤 질감 확보 |
| **레이아웃 및 섹션 구분** | 카드 나열 및 여백 구분 | **전체화면 풀와이드 반응형 + 비대칭 `content + rail` 그리드(좌측 주요 콘텐츠, 우측 페이지/스크롤 이동 버튼) + 실선 없는 전선 전용 섹션 구분(`BUS-00`~`08`) + 하단 다크 반전 클로저** | 공학 문서 밀도, 시선 흐름, 이동 편의성, 페이지 완결감 동시 확보 |
| **포인트 컬러** | Deep Navy (`#1E3A8A`) | **Warm Lemon (`#F7F249`)** + Carbon Ink (`#111110`, 15.92:1 AAA) | 통전 및 활성 상태를 직관적으로 각인 |
| **서체 체계** | Pretendard + JetBrains Mono | **KIMM (제목) + EliceDigitalBaeum (본문, WOFF2 최적화 완료) + JetBrains Mono (수치, 코드)** | 기계공학 직선미, 학습 가독성, 수치 정밀도 결합 |
| **말투 및 표기 규칙** | 쉬운 구어체 (`~요`), 중간점 다수 사용 | **전역 격식체 통일 (`~합니다`, `~입니다`, `~하십시오`) + 단어 사이 중간점 전면 금지** | 공학적 신뢰감 유지, 가독성 저해 기호 제거 |
| **도메인 보존** | KEC 121.2, 4종 상태 아이콘, RL/GL/YL, 3D 실물 부품 | **100% 보존** (UI 크롬과 회로 작업판 색상 역할 엄격 분리) | 전기기능사 실기 및 회로 학습 정확도 유지 |

---

## 2. 브랜드 아이덴티티, 로고(`Volume. 1` → `vol.1`) 및 전선 구분 아키텍처

### 2.1 `Volume. 1` / `vol.1` 반응형 로고 시스템

**네이밍 의미**: 전기 회로 공부를 처음 시작하는 입문자의 **“첫 번째 권(Volume 1, 전기 공학 제1권)”**이자, 전압의 단위인 **“Volt(`V`)의 첫걸음”**을 중의적으로 담았습니다.

> [!IMPORTANT]
> **라이선스 준수 원칙**: `KIMM` 서체(공공누리 제1유형)는 BI/CI 및 로고 용도 사용이 제한되므로, **`Volume. 1` / `vol.1` 로고는 반드시 커스텀 기하학 SVG 패스**로 제작합니다.

| 변형 단계 | 형태 | 적용 위치 | 시각 규칙 |
| :--- | :--- | :--- | :--- |
| **Full Lockup** | **`Volume ● 1`** (`Volume. 1`) | 데스크톱 상단 헤더, 랜딩 히어로, 공식 문서 표지 | 직선형 기하학 영문 워드마크 + 마침표(`.`)를 **`#F7F249` 통전 단자(`●`, `#111214` 외곽선)**로 치환 |
| **Compact Mark** | **`vol●1`** (`vol.1`) | 모바일 헤더, 도면 타이틀 블록(`VOL1-001`), 네비게이션 스크롤 축소 시 | 카본(`#111214`) 플레이트 위에 순백 `vol` + **`#F7F249` 단자(`●`) + `1`** 조합 |
| **Micro / Favicon** | **`v●1`** 또는 **`●1`** | 브라우저 파비콘(16~32px), 앱 아이콘, 회로도 도장 | 정사각 카본 프레임 + `#F7F249` 90° L자 배선과 단자 점 1개 |

### 2.2 `kovalseo.com` 모노톤 × `starforge.energy` 전선 섹션 구분 시스템

1. **바탕 모노톤 및 `4×4px` 미세 래스터 톤 생략 금지 (`#FFFFFF` / `#F4F4F2` / `#111110`)**
   - 페이지, 섹션, 헤더, 다크 클로저 등 모든 바탕 영역에서 **모노톤 배경 계층과 `kovalseo.com` `4×4px` 1비트 미세 래스터 톤(`--raster-tone`)을 절대 생략하지 않습니다.**
   - 라이트 기본 바탕은 `--color-ground: #FFFFFF` 위에 **`4×4px` 미세 래스터 톤(`1×1px`, `#111110`, `fill-opacity: 0.10`, `shape-rendering: crispEdges`, `background-size: 4px 4px`)**을 적용하며, 보조 모노톤 면은 `#F4F4F2`, 함몰 면은 `#ECECE8`, 본문 텍스트는 `#3A3A38`, 보조 텍스트는 `#656561`, 모든 구조선과 보더는 **`#111110` 단일 잉크의 알파 단계(`15% #11111026`, `35% #11111059`, `55% #1111108C`)**를 사용합니다.
   - 다크 반전 클로저(`.dark-closer`) 바탕 역시 `#111110` 위에 반전 미세 래스터 톤(`--raster-tone-inverse`: `#F4F4F2`, `fill-opacity: 0.08`, `4×4px`)을 필수 유지합니다.
   - 질감 없는 순수 단색 흰 바탕(`#FFFFFF` 단독)으로 모노톤 시스템을 생략하는 것을 금지하며, 20px / 80px 제도 모눈은 오직 **실제 2D 회로 작업판과 로고 제도 캔버스 내부에만** 한정 적용합니다.
2. **비대칭 `content + rail` 그리드 (좌측 주요 콘텐츠, 우측 페이지/스크롤 이동 버튼) 및 제품 중심 히어로**
   - 히어로 첫 화면부터 추상적 슬로건 대신 **실제 작동하는 실시간 DC LED 회로 테스트판**을 배치합니다(Product-as-Hero).
   - 각 본문 섹션은 1:1 대칭 카드 나열을 피하고, 기존 디자인 스타일 가이드 페이지의 실측 비대칭 그리드인 **`좌측 주요 콘텐츠(content-start / content-end: minmax(0, 1fr))` + `간격(clamp(40px, 4.8vw, 88px))` + `우측 스티키 레일(rail-start / rail-end: clamp(220px, 18vw, 300px))`** 구조를 적용합니다.
   - **주요 콘텐츠는 항상 좌측에 배치**하고, **우측 스티키 레일에는 페이지 이동 버튼(이전/다음 단계, 섹션 점프 목차) 및 스크롤 이동 버튼(최상단 이동, 이전/다음 섹션 이동)**과 기술 요약 메타를 고정 배치합니다.
3. **섹션 간 실선 구분 금지 → 전선 전용 구분(`.wire-ambient`, `BUS-00`~`08`) + 섹션 거리 규정 준수 + 하단 다크 반전 클로저**
   - **섹션과 섹션 사이를 일반 실선(`border-top`, `border-bottom`, `<hr>`)으로 구분하지 않습니다.** 모든 섹션 전환은 반드시 **배경 전선 레이어(`.wire-ambient`, `BUS-00`~`08`)**와 규정된 수직 거리(`--gap-section-rhythm: clamp(88px, 10vw, 144px)`)로만 구분합니다.
   - 섹션 구분 전선은 **텍스트와 절대 겹치지 않는 독립 상단 여백 전용 영역(`.wire-ambient`, `height: var(--wire-zone-h)` = `clamp(84px, 8.5vw, 128px)`, 히어로 `clamp(48px, 4.5vw, 68px)`)**으로 배치합니다. SVG 높이 `76px`(히어로 `48px`), 주전선 `.wire-ambient-main`(`stroke-width: 1.5`, `opacity: 0.14`), 점선 귀환선 `.wire-ambient-return`(`stroke-width: 1`, `stroke-dasharray: 5 5`, `opacity: 0.077`), 회로 기호 및 배선 배지 `.wire-ambient-badge`(`opacity: 0.22`, 활성 시 `0.34`), 활성 시 Warm Lemon 통전 펄스 `.wire-ambient-pulse`(`#F7F249`, `stroke-width: 2.5`, `opacity: 0.55`, `stroke-dasharray: 42 360`, `5.5s linear infinite`)를 적용합니다. 모든 텍스트와 타이틀은 전선 여백 영역이 끝난 아래에서 시작하므로 어떤 해상도에서도 글자와 전선이 겹치지 않습니다.
   - 페이지 최하단 **다크 반전 클로저(`.dark-closer`)**는 별도 다크 클래스 없이 Layer 2 시맨틱 변수만 재할당(`--color-ground: #111110`, `--color-ink: #ffffff`, `--color-hairline: #f4f4f233`, `--color-accent: #f7f249`, `--raster-tone: var(--raster-tone-inverse)`)하여 강렬한 마무리를 제공합니다.
4. **도메인 격리 원칙**
   - UI 배선 및 단자 모티브는 레이아웃 외곽(헤더, 섹션 구분 전선, 스텝퍼, 우측 레일)에 단색(카본 + Warm Lemon)으로만 절제하여 적용합니다.
   - 실제 2D 회로 작업판과 기능사 시험 화면 내부에서는 **오직 KEC 121.2 규격 전선색과 실제 부품 단자만** 노출하여 학습 혼동을 차단합니다.

---

## 3. 컬러 시스템 (Light Monotone Default + Warm Lemon `#F7F249`)

### 3.1 색상 차트 명세표 (Visual Color Chart)

![Volume. 1 색상 시스템 명세 차트](./volume1_color_chart.png)

> [!IMPORTANT]
> **Warm Lemon (`#F7F249`) 라이트 모드 운용 4대 철칙**
> 1. **흰 배경(`#FFFFFF`) 또는 모노톤 바탕(`#F4F4F5`) 위에 `#F7F249` 글자를 직접 배치하지 않습니다.** (명암비 1.18:1로 판독 불가)
> 2. **`#F7F249` 면 위 텍스트와 아이콘은 반드시 Carbon Ink(`#111214`)를 사용합니다.** (명암비 **15.84:1, WCAG AAA**)
> 3. **밝은 배경 위 레몬 면(버튼, 배지, 활성 버스)에는 반드시 `1px` 외곽선(`#111214` 또는 `#C9C10D`)을 적용**하여 경계 선명도를 확보합니다.
> 4. **밝은 배경에서 레몬 계열 글자색이 필요할 경우 `Lemon Ink (#5C5600)`** (**7.54:1 AAA** on White, **6.86:1 AA** on `#F4F4F5`)를 사용하거나, **`Lemon Soft (#FCF9C4)` 형광 마커 + `#111214` 텍스트**(**17.28:1 AAA**)를 적용합니다.

### 3.2 Light Monotone 전체 토큰 및 WCAG 2.1 명암비 검증표

#### A. 포인트 컬러 — Warm Lemon (`#F7F249FF`)

| 이름 | Semantic 토큰 | Hex | HSL | 용도 | 대비 텍스트 및 명암비 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Warm Lemon** | `--color-accent` | `#F7F249` | `58.3° 91.6% 62.7%` | **Primary CTA(화면당 1개)**, 활성 단자(`●`), 라이브 버스바 | `#111214` (**15.84:1 AAA**) |
| **Lemon Hover** | `--color-accent-hover` | `#EBE52D` | `58.1° 82.6% 54.9%` | Primary CTA Hover 상태 | `#111214` (**14.08:1 AAA**) |
| **Lemon Strong** | `--color-accent-strong` | `#DBD416` | `57.9° 81.7% 47.3%` | Primary CTA Active(눌림) 상태 | `#111214` (**12.00:1 AAA**) |
| **Lemon Soft** | `--color-accent-soft` | `#FCF9C4` | `56.8° 90.3% 87.8%` | 선택 셀 배경, 형광 마커 하이라이트, 호버 워시 | `#111214` (**17.38:1 AAA**) |
| **Lemon Border** | `--color-accent-border` | `#C9C10D` | `57.4° 87.9% 42.0%` | 밝은 배경 위 레몬 배지 및 강조 보조 경계선 | — |
| **Lemon Ink** | `--color-accent-ink` | `#5C5600` | `56.1° 100% 18.0%` | 흰 배경 및 모노톤 바탕 위 레몬 계열 강조 텍스트 | vs `#FFFFFF` **7.54:1 (AAA)** / vs `#F4F4F5` **6.86:1 (AA)** |

#### B. 단일 잉크 알파 모노톤 베이스 (`#111110` 15%, 35%, 55%)

| 그룹 | 이름 | Semantic 토큰 | Hex | 용도 | 명암비 (vs Mono / Surface) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Background | 라이트 모노톤 | `--color-paper` | `#F4F4F2` | 기본 페이지 배경 (`kovalseo.com` 기준) | — |
| Surface | 시트 패널 | `--color-surface` | `#FFFFFF` | 패널, 시트 카드, 히어로 작업판 | — |
| Surface | 함몰 칸 | `--color-surface-sunken` | `#ECECE8` | 입력창, 부품 썸네일 셀, 비활성 영역 | — |
| Line | 헤어라인 15% | `--color-hairline` | `#11111026` | 단일 잉크 15% 알파 (1px 구조선, 표, 우측 레일 경계) | — |
| Line | 보더 35% | `--color-border` | `#11111059` | 단일 잉크 35% 알파 (입력창, 보조 프레임, 비활성 배선) | — |
| Line | 소프트 잉크 55% | `--color-ink-soft` | `#1111108C` | 단일 잉크 55% 알파 (보조 기호, 주석선) | — |
| Text | Carbon Ink | `--color-ink` | `#111110` | 마스터 잉크 (제목, 본문, 핵심 수치, 순수 `#000000` 배제) | **17.16:1 / 18.82:1 (AAA)** |
| Text | Body Ink | `--color-ink-2` | `#3A3A38` | 본문 그라파이트, 개념 해설 | **10.35:1 / 11.35:1 (AAA)** |
| Text | Quiet Ink | `--color-ink-3` | `#656561` | 라벨, 단위(`V`, `mA`), 좌표, 캡션 | **5.30:1 / 5.81:1 (AA)** |
| Inverse | 다크 클로저 | `.dark-closer` | `#111110` / `#F4F4F233` | 최하단 반전 클로저 (Layer 2 시맨틱 변수 재할당) | `#FFFFFF` **18.82:1** / `#F7F249` **15.92:1** |

#### C. 상태색, 전류색, KEC 121.2 전선색 분리 규칙

| 역할 | 토큰 | Hex | Hue 및 형태 차별화 | 용도 |
| :--- | :--- | :--- | :--- | :--- |
| **UI 포인트** | `--color-accent` | `#F7F249` | **58.3° (Warm Lemon)** + `#111110` 프레임 | 버튼, 선택, UI 단자 및 버스바 |
| **회로 전류** | `--color-flow` / `flow-ink` | `#FFCC33` / `#6B4400` | **45.0° (Amber Gold, 13.3° 분리)** + 이동 번개 | 전선 위 흐르는 전류 입자 |
| **성공** | `--color-ok` / `ok-soft` / `ok-ink` | `#66CC66` / `#E2F5E9` / `#0B6B35` | 원 + 체크 (**9.28:1 AAA** vs `#111214`) | 회로 완성, 점검 통과 |
| **경고** | `--color-warn` / `warn-soft` / `warn-ink` | `#FF9933` / `#FFEEDD` / `#8A3B00` | 삼각형 + 느낌표 (**8.80:1 AAA** vs `#111214`) | 개방 회로, 과밝기, 역방향 |
| **위험** | `--color-danger` / `danger-soft` / `danger-ink` | `#FF3333` / `#FDE8E8` / `#A11F1F` | 팔각형 + 엑스 (**5.15:1 AA** vs `#111214`) | 합선, 부품 소손, 과열 |
| **정보 및 대기** | `--color-info` / `info-soft` / `info-ink` | `#111110` / `#ECECE8` / `#111110` | 원 + i (**17.05:1 AAA**) | 전원 차단, 대기 상태 |
| **합선 전선** | `--color-wire-fault` | `#FF33CC` | 형광 핑크 + 글로우 + 빠른 점멸 (**5.89:1 AA**) | 합선, 과전류, 역결선 전선 |
| **KEC 10종** | `--color-kec-*` | v1.0 100% 동일 | L1 `#8B4513`, L2 `#1E293B`, L3 `#94A3B8`, N `#2563EB`, DC+ `#EF4444`, DC- `#1E293B`, PE 녹+황 줄무늬, FE `#EC4899`, 제어 `#EAB308`, 보조 `#10B981` | 2D 회로도 및 기능사 시험 배선 |

---

## 4. 타이포그래피 시스템 (`Pont` 서체 + `JetBrains Mono` 확정)

### 4.1 서체 구성 및 WOFF2 최적화 완료 결과

`Pont` 폴더의 `EliceDigitalBaeum` TTF 2종을 WOFF2로 무손실 최적화 완료하였으며(총 **9,062.4 KB → 703.2 KB, 92.2% 절감**, 전체 12,262 글리프 보존), 테스트 페이지용 `KIMM` 2종 WOFF2 변환도 함께 완료했습니다.

| 역할 | 서체명 | 원본 파일 | 최적화 파일 | 용량 변화 | 라이선스 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / 제목** | **KIMM Bold / Light** | `KIMM_bold.ttf` (902.2 KB)<br>`KIMM_Light.ttf` (915.3 KB) | [KIMM_bold.woff2](../fonts/KIMM_bold.woff2)<br>[KIMM_Light.woff2](../fonts/KIMM_Light.woff2) | **205.0 KB (-77.3%)**<br>**184.3 KB (-79.9%)** | 공공누리 제1유형 (출처 표기, **BI/CI 제외**) |
| **Body / UI 본문** | **EliceDigitalBaeum Regular** | `EliceDigitalBaeum_Regular.ttf` (4,519.4 KB) | **[EliceDigitalBaeum_Regular.woff2](../fonts/EliceDigitalBaeum_Regular.woff2)** | **348.4 KB (-92.3%)**<br>12,262 글리프 무손실 | SIL OFL 1.1 |
| **Body Bold / 버튼** | **EliceDigitalBaeum Bold** | `EliceDigitalBaeum_Bold.ttf` (4,543.0 KB) | **[EliceDigitalBaeum_Bold.woff2](../fonts/EliceDigitalBaeum_Bold.woff2)** | **354.8 KB (-92.2%)**<br>12,262 글리프 무손실 | SIL OFL 1.1 |
| **Mono / 수치 및 코드** | **JetBrains Mono** (확정) | Google Fonts (`400`, `500`, `600`, `700`) | 자동 서브셋 WOFF2 로딩 | v1.0 100% 호환 | SIL OFL 1.1 |

### 4.2 타입 스케일 및 계측 수치 표기 규격

- **기본 규칙**: `Inter` 및 범용 세리프 금지. 본문 줄 길이 최대 `65ch`. 모든 계측값, 좌표, 핀번호는 `JetBrains Mono` + `font-variant-numeric: tabular-nums` 강제.
- **줄바꿈 2대 철칙 (필수 준수)**:
  1. **단어 중간 끊김 금지 (`word-break: keep-all`)**: 한글 및 영문 단어가 중간 음절에서 잘려 줄바꿈되지 않도록 전역 텍스트(`html, body, h1~h4, p, li, td, th, span`)에 `word-break: keep-all; overflow-wrap: break-word;`를 적용합니다. 긴 CSS 토큰명, URL, 코드 블록(`code, pre, .swatch-token`)만 예외적으로 `word-break: normal; overflow-wrap: anywhere;`를 허용합니다.
  2. **가용 공간 내 불필요한 줄바꿈 금지**: **한 문장이 끝까지 이어질 수 있는 가로 공간이 컨테이너에 충분히 있다면 줄바꿈하지 않습니다.** 문장 중간에 임의의 `<br>` 태그를 넣어 강제 개행하거나, 충분한 폭이 남아 있음에도 과도하게 좁은 `max-width`로 문장을 인위적으로 끊어 내리는 것을 금지합니다. 텍스트는 실제로 컨테이너 가용 폭을 초과하는 지점에서만 어절 단위(`word-break: keep-all`)로 자연스럽게 다음 줄로 넘깁니다.

| 역할 | 토큰 | 서체 | 크기 / 행간 | 굵기 | 자간 | 용도 |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **Hero Display** | `--text-hero` | `KIMM` | `clamp(2rem, 3.6vw, 3rem)` / `1.18` | 700 (Bold) | `-0.03em` | 랜딩 및 히어로 핵심 헤드라인 |
| **Page Display** | `--text-display` | `KIMM` | `28px / 36px` | 700 (Bold) | `-0.025em` | 페이지 타이틀, 단원 제목 |
| **Section Title** | `--text-title` | `KIMM` | `20px / 28px` | 700 (Bold) | `-0.02em` | 섹션 제목, 진단 카드 타이틀 |
| **Lead / Subhead** | `--text-lead` | `KIMM Light` / `Elice Bold` | `16px / 24px` | 300 / 700 | `-0.01em` | 히어로 부제(`KIMM Light`), 카드 타이틀(`Elice Bold`) |
| **Body** | `--text-body` | `EliceDigitalBaeum` | `15px / 24px` (작업판 `14px / 20px`) | 400 (강조 700) | `0` | 안내문, 개념 설명, 버튼 레이블 |
| **Caption / Label** | `--text-caption` | `EliceDigitalBaeum` | `12px / 16px` | 400 / 700 | `0` | 라벨, 도움말, 부품 부가설명 |
| **Tech Spec / Index** | `--text-mono` | `JetBrains Mono` | `12px / 16px` | 500 | `0` | 인덱스(`01`), 도면번호(`VOL1-001`), 핀번호(`6, 5, 4, 3`) |
| **Meter Reading** | `--text-reading` | `JetBrains Mono` | `28px / 1.0` | 600 | `-0.03em` | 전압, 전류, 저항, 전력 실시간 수치 |

### 4.3 개체간 그룹핑 및 텍스트 여백 규칙 (`L0 < L1 < L2 < L3 < L4`)

- **근접성 불등식 원칙**: `[L0 내부 결합 6~8px] < [L1 형제 묶음 12~16px] < [L2 연관 페어 20~24px] < [L3 이질 그룹 분리 48~56px] < [L4 상단 타이틀 분리 및 섹션 전환 56~144px]` 순서를 전 구간에서 엄격히 준수합니다. (상세 9개 섹션 해부표는 [GROUPING_RULES.md](./GROUPING_RULES.md) 참조)
- **타이틀 상단 고정 원칙**: 히어로, 각 본문 섹션, 다크 클로저의 타이틀은 항상 영역 최상단에 맞추어 배치하며(`align-items: flex-start` / `start`), 본문과의 거리를 `L3`보다 항상 크게 유지합니다.

| 단계 | CSS 토큰 | 여백 값 | 적용 대상 및 설계 의도 |
| :--- | :--- | :--- | :--- |
| **L0 내부 결합 (붙임)** | `--group-atom`, `--gap-label-value` | `6px~8px` | 계측 라벨과 수치, 레일 제목과 설명, 스텝퍼 번호와 제목 결합 |
| **L1 형제 묶음 (붙임)** | `--group-sibling`, `--group-sibling-lg` | `12px~16px` | 태그와 제목, 스와치 카드, KEC 전선, Warm Lemon 카드와 사용 규칙 바, 컨트롤과 설명 결합 |
| **L2 연관 페어 (결합)** | `--group-pair-tight`, `--group-pair` | `20px~24px` | 바디카피와 CTA 버튼, 대조 2열 시트, 진단 카드 3종, 레일 요약과 키값 표 결합 |
| **L3 이질 그룹 분리 (띄움)** | `--group-block`, `--group-block-lg` | `48px~56px` | 섹션 설명문과 첫 콘텐츠, 팔레트 시트 간, 기본 컨트롤과 진단 카드 분리 |
| **L4 상단 타이틀 분리 (띄움)** | `--gap-head-body`, `--gap-head-body-hero` | `clamp(56px~112px)` | 상단 고정 타이틀과 바디카피 사이 최상위 시각 위계 확립 |
| **L4 섹션 간 호흡 (띄움)** | `--gap-section-rhythm` | `clamp(88px, 10vw, 144px)` | 물리적 경계선 없이 전선 전용 상단 여백과 호흡만으로 섹션 전환 인지 |

---

## 5. UX 라이팅, 말투 및 표기 규칙 (전역 격식체 통일 + 중간점 금지)

`Volume. 1`은 v1.0의 구어체(`~요`)를 전면 폐지하고, **제목, 상태 경고, 버튼, 제어반 지침은 물론 개념 해설과 원인 진단 본문까지 서비스 전역에 일관된 격식체(`~합니다`, `~입니다`, `~하십시오`, 간결한 명사형)**를 적용합니다.

> [!IMPORTANT]
> **필수 표기 규칙 — 전역 격식체 통일 및 단어 사이 중간점(`·`) 사용 금지**
> - 모든 UI 문구와 설명 문단에서 `~해요`, `~이에요`, `~보세요` 등의 구어체 종결 어미를 사용하지 않고 **격식체(`~합니다`, `~입니다`, `~하십시오`)**로 통일합니다.
> - UI 레이블, 제목, 설명문, 배지, 메타데이터 어디에서도 단어와 단어 사이에 **중간점(`·`)을 넣지 않습니다.**
> - 권장 대체: **쉼표(`, `)**, **조사(`와/과`, `및`)**, **슬래시(`/`, 영문 규격 표기)**, **괄호**, **줄바꿈 또는 표 열 분리**를 사용합니다.
> - 예외: 브랜드 로고 `Volume. 1` / `vol.1`의 마침표(`.`)와 소수점(`8.97 V`)은 중간점이 아니므로 그대로 유지합니다.

### 5.1 실제 UI 카피 변환 가이드 (v1.0 → `Volume. 1` 전역 격식체)

| 상황 | 구분 | v1.0 (기존 구어체) | `Volume. 1` (전역 격식체 적용안) |
| :--- | :--- | :--- | :--- |
| **합선 발생** | 상태 제목 | 합선이에요! 건전지가 뜨거워져요. | **합선이 발생했습니다. 전원부 과열 위험이 있습니다.** |
| | 원인 설명 | + 와 - 가 부품 없이 전선으로 바로 이어졌어요. 4.9A가 한꺼번에 흘러요. | +극과 -극이 부하 없이 직접 연결되어 4.92 A의 과전류가 한꺼번에 흐르고 있습니다. |
| | 조치 버튼 | 빨간 전선 빼기 | **합선 전선 제거** |
| **저항 없는 LED** | 상태 제목 | LED가 타고 있어요! | **과전류로 인해 LED가 손상되었습니다.** |
| | 원인 설명 | LED는 20mA 정도를 원하는데 556mA가 흘러요. | LED의 권장 전류는 약 20 mA이나, 보호 저항이 없어 556 mA가 흐르고 있습니다. |
| | 조치 버튼 | 저항 넣기 | **보호 저항 추가** |
| **역방향 LED** | 상태 제목 | LED가 거꾸로 꽂혔어요. | **LED 극성이 반대로 연결되었습니다.** |
| | 원인 설명 | LED는 긴 다리(+) 쪽으로만 전기가 흘러요. | LED는 긴 다리(+)에서 짧은 다리(-) 방향으로만 전류가 통하는 부품입니다. |
| | 조치 버튼 | LED 돌리기 | **LED 극성 반전** |
| **회로 완성** | 상태 제목 | 완성! 불이 켜졌어요. | **회로가 정상 동작합니다.** |
| | 결과 설명 | 14.8mA가 흘러요. LED에 딱 맞는 세기예요. | 현재 14.8 mA가 안정적으로 흐르며, LED가 적정 밝기로 점등되었습니다. |
| | 다음 버튼 | 다음 수업으로 | **다음 단계로 이동** |
| **전원 차단** | 상태 안내 | 전원이 꺼져 있어요. | **전원이 차단된 상태입니다. PB1을 눌러 투입하십시오.** |

---

## 6. 그리드, 스페이싱, 코너 및 레이아웃 아키텍처

| 항목 | 규격 값 | 적용 기준 |
| :--- | :--- | :--- |
| **Spacing Scale** | `4, 8, 12, 16, 24, 32, 48, 64px` | 4px 배수 준수. 셀 내부 `12~16px`, 패널 간 `16~24px`, 섹션 패딩 `32~48px` |
| **Corner Radius** | `--radius-xs: 2px`, `--radius-sm: 4px`, `--radius-md: 6px` | 배지 및 칩 `2px`, 버튼 및 패널 `4px`, 도면 프레임 `6px` (단자 및 파일럿 램프만 `9999px`) |
| **Border & Shadow** | 기본 `1px solid var(--color-line)`, 프레임 `2px solid var(--color-line-ink)` | 일반 카드 그림자 금지. Primary 버튼(`2px 2px 0 #111110`)과 플로팅 진단 태그에만 제한 적용 |
| **Full-Screen Canvas** | **전체화면 기준 풀와이드 (`width: 100%`, `overflow-x: clip`, `min-height: calc(100dvh - 64px)`)** | 고정된 좁은 박스 중앙 정렬을 금지하고 뷰포트 전체 폭을 기준으로 반응형 제작 (`--page-edge: clamp(16px, 3vw, 48px)`, `--section-pad-x: clamp(16px, 3.5vw, 56px)`, `--section-pad-y: clamp(48px, 6vw, 88px)`) |
| **Monotone Ground** | **`#FFFFFF` + `--raster-tone` (`4×4px`, 1px `#111110` 10%) + `#F4F4F2` 계층** | **바탕 모노톤 및 미세 래스터 톤 생략 절대 금지** (다크 클로저는 `#111110` + `--raster-tone-inverse` 8% 적용) |
| **Section Divider** | **전선 전용 구분 (`.wire-ambient`, `BUS-00`~`08`, `height: clamp(84px, 8.5vw, 128px)`)** | **섹션 사이 일반 실선(`border-top`, `border-bottom`, `<hr>`) 구분 전면 금지** |
| **Blueprint Grid** | 20px 미세 모눈(`#11111014`) + 80px 굵은 모눈(`#11111026`) | **2D 회로 작업판과 로고 제도판 내부에만 적용** (페이지 전체 바탕은 순수 모노톤 + 미세 래스터 톤) |

### 6.1 전체화면 기준 반응형 브레이크포인트 규격

웹페이지는 반드시 **전체화면(`100%` 뷰포트 폭, `100dvh`)**을 기준으로 설계하고, 아래 4단계 반응형 브레이크포인트(`styles.css` 실측 기준)를 준수합니다.

| 브레이크포인트 | 대상 뷰포트 | 레이아웃 전환 규칙 |
| :--- | :--- | :--- |
| **`> 1200px`** | 데스크톱 (기준) | 풀와이드 캔버스 + 비대칭 `content + rail` 그리드 유지, 상단 내비게이션 표시 |
| **`<= 1200px`** | 태블릿 및 좁은 데스크톱 | 상단 메뉴 → 모바일 목차 드로어 전환, `.section-grid` / `.closer-body` / `.hero-grid` / `.logo-showcase-grid` / `.color-hero-row` → `1fr` 전환, 우측 레일은 하단 2열(`minmax(0, 1fr) minmax(0, 1fr)`) 배치, 5~6열 스와치 및 KEC 그리드 → 3열 |
| **`<= 900px`** | 소형 태블릿 | 진단 카드 3열 및 사용 규칙 바 → `1fr`, 배선 스텝퍼 → 2열 |
| **`<= 768px`** | 모바일 | 로고 Full Lockup(`Volume ● 1`) → Compact Mark(`vol●1`) 전환, 레일 / 컴포넌트 / 푸터 `1fr`, 스와치 및 리드아웃 2열, 전선 배지 및 좌측 스크롤 프로그레스 숨김 |
| **`<= 480px`** | 소형 모바일 | 스텝퍼, 리드아웃, 모바일 드로어 모두 `1fr` 단일 열 |

### 6.2 비대칭 그리드 규격 및 좌우 배치 역할 (기존 스타일 가이드 실측 수치)

모든 페이지와 섹션은 1:1 대칭 분할을 지양하고, 기존 디자인 스타일 가이드 페이지([styles.css](../styles.css), [tokens.css](../tokens.css))에서 검증된 아래 비대칭 그리드 수치를 표준으로 사용합니다.

```css
/* 마스터 섹션 비대칭 그리드 (.section-grid, .closer-body) */
.section-grid,
.closer-body {
  display: grid;
  grid-template-columns:
    [content-start] minmax(0, 1fr) [content-end]
    var(--rail-gap)
    [rail-start] var(--rail-width) [rail-end];
  align-items: start;
}
```

| 구분 / 그리드 | CSS 실측 규격 값 | 1440px 기준 실측 | 역할 및 배치 규정 |
| :--- | :--- | :--- | :--- |
| **좌측 주요 콘텐츠** (`content-start / content-end`) | `minmax(0, 1fr)` (`min-width: 0`) | 약 `1,000px` (가변 주 영역) | **모든 주요 콘텐츠 배치** (섹션 타이틀, 본문, 회로 작업판, 스펙 표, 인터랙티브 시트) |
| **좌우 트랙 간격** (`--rail-gap`) | `clamp(40px, 4.8vw, 88px)` | 약 `69px` (`40px` ~ `88px`) | 좌측 주요 콘텐츠와 우측 이동 레일 간 L3 이상 명확한 시각 분리 |
| **우측 이동 레일** (`rail-start / rail-end`, `--rail-width`) | `clamp(220px, 18vw, 300px)` | 약 `259px` (`220px` ~ `300px`) | `position: sticky; top: calc(var(--header-h) + 24px);` (`88px`), 좌측 `1px solid var(--color-hairline)`, `padding-left: 24px`. **페이지 이동 버튼(이전/다음 단계, 섹션 앵커 목차) 및 스크롤 이동 버튼(최상단 이동, 이전/다음 섹션 스크롤)**과 기술 요약 메타 고정 배치 |
| **히어로 2열 비대칭** (`.hero-grid`) | `minmax(0, 5fr) minmax(0, 7fr)` | `5 : 7` 비율 (`gap: clamp(32px, 4vw, 64px)`) | 좌측 핵심 카피 및 CTA (`5fr`), 우측 실시간 인터랙티브 작업판 (`7fr`) |
| **로고 쇼케이스 비대칭** (`.logo-showcase-grid`) | `minmax(0, 7fr) minmax(0, 5fr)` | `7 : 5` 비율 (`gap: 24px`) | 좌측 인터랙티브 프리뷰 시트 (`7fr`), 우측 설계 규칙 표 (`5fr`) |
| **포인트 컬러 히어로 비대칭** (`.color-hero-row`) | `minmax(0, 5fr) minmax(0, 7fr)` | `5 : 7` 비율 (`gap: 16px`) | 좌측 포인트 컬러 카드 (`5fr`), 우측 파생 스와치 그리드 (`7fr`) |

### 6.3 섹션 간 거리 규정 준수 (Section Spacing Mandate)

- **섹션 전환 거리 (`L4`)**: 각 섹션 사이에는 반드시 `--gap-section-rhythm: clamp(88px, 10vw, 144px)` 호흡과 전선 전용 상단 여백 `--wire-zone-h: clamp(84px, 8.5vw, 128px)`를 확보합니다(`.spec-section { padding-top: 32px }`, `.section-body { padding: 16px var(--section-pad-x) 48px }`).
- **근접성 불등식 필수 준수**: 전 구간에서 **`L0(6~8px) < L1(12~16px) < L2(20~24px) < L3(48~56px) < L4(상단 타이틀→본문 clamp(56~112px), 섹션 전환 clamp(88~144px))`** 순서가 역전되지 않아야 합니다. 임의로 섹션 간 거리를 축소하거나 인접 섹션을 밀착 배치하는 것을 금지합니다.

---

## 7. 핵심 컴포넌트 명세, 모션 및 안티패턴 가드레일

### 7.1 버튼 시스템 (화면당 Warm Lemon Primary 1개 원칙)

| 종류 | 기본 상태 | Hover | Active (Press) | Disabled |
| :--- | :--- | :--- | :--- | :--- |
| **Primary (Breaker CTA)** | `bg: #F7F249`, `ink: #111214`, `border: 1px #111214`, `shadow: 2px 2px 0 #111214` | `bg: #EBE52D`, 좌측 단자 `●` 점등 | `bg: #DBD416`, `translate(2px, 2px)`, `shadow: none` (`80ms`) | `bg: #EBEBEE`, `ink: #9C9CA6`, `border: 1px dashed #D4D4D9` |
| **Secondary (Sheet)** | `bg: #FFFFFF`, `ink: #111214`, `border: 1px #111214` | `bg: #FCF9C4` (Warm Lemon Wash) | `bg: #EBEBEE`, `translateY(1px)` | `bg: #F4F4F5`, `ink: #9C9CA6`, `border: 1px #D4D4D9` |
| **Danger** | `bg: #FFFFFF`, `ink: #A11F1F`, `border: 1px #FF3333` | `bg: #FDE8E8` | `bg: #FCD5D5`, `translateY(1px)` | 공통 비활성 |

- **포커스 링 (`:focus-visible`)**: 트랜지션 없이 즉각(`0ms`) 표시 (`outline: 3px solid var(--color-ink); outline-offset: 2px`).

### 7.2 모션, 사운드 및 절대 금지 사항 (Anti-Slop Guardrails)

- **모션 성능**: `transition: all` 금지. `transform`, `opacity`, SVG `stroke-dashoffset`만 애니메이션하며, `@media (prefers-reduced-motion: no-preference)` 옵트인 패턴으로 정적 상태를 기본 보장합니다.
- **절대 금지 사항 (NEVER DO)**:
  1. **단어와 단어 사이 중간점(`·`) 사용 금지** (쉼표, 조사, 슬래시, 줄바꿈으로 대체)
  2. **이모지 전면 금지** (4종 커스텀 SVG 상태 아이콘 및 3D 실물 렌더링 이미지만 사용)
  3. **흰 배경 및 모노톤 바탕 위 `#F7F249` 직접 텍스트 금지**
  4. **순수 `#000000`, `Inter`, 범용 세리프, AI 네온/보라 그라데이션 금지**
  5. **카드 안의 카드, 3열 동일 마케팅 카드, 가짜 통계 및 지표 금지**
  6. **색상 단독 의미 전달 금지** (흑백 토글 통과 필수) 및 **컴포넌트 내 raw hex 하드코딩 금지**
  7. **섹션 사이 일반 실선(`border-top`, `border-bottom`, `<hr>`) 구분 금지** (전선 레이어 `.wire-ambient`으로만 구분)
  8. **바탕 모노톤 계층 및 `4×4px` 미세 래스터 톤(`--raster-tone`) 생략 금지**
  9. **섹션 간 거리 규정(`--gap-section-rhythm`, `L4 > L3` 불등식) 임의 축소 및 위반 금지**
  10. **비대칭 그리드 위반 금지** (주요 콘텐츠는 좌측 `minmax(0, 1fr)`, 페이지/스크롤 이동 버튼은 우측 레일 `clamp(220px, 18vw, 300px)` 배치)
  11. **줄바꿈 규칙 위반 금지** (단어 중간 끊김 금지, 한 문장이 끝까지 이어질 공간이 충분할 때 강제 줄바꿈 금지)

---

## 8. 3-Layer 토큰 아키텍처 (`tokens.css` 반영 완료)

실제 동작하는 토큰 및 테스트 페이지는 [tokens.css](../tokens.css)와 [index.html](../index.html)에 구축되어 있습니다.

```css
:root {
  /* Layer 1: Koval Single-Ink Monotone Primitives */
  --raw-ground-white: #ffffff;
  --raw-ground-light: #f4f4f2;
  --raw-ground-sunken: #ecece8;
  --raw-ink-primary: #111110;
  --raw-ink-body: #3a3a38;
  --raw-ink-quiet: #656561;

  /* Single-Ink Alpha Hierarchy (15% / 35% / 55%) */
  --raw-ink-alpha-15: #11111026;
  --raw-ink-alpha-35: #11111059;
  --raw-ink-alpha-55: #1111108c;

  /* Warm Lemon (#F7F249FF) */
  --raw-lemon-100: #fcf9c4;
  --raw-lemon-400: #f7f249;
  --raw-lemon-500: #ebe52d;
  --raw-lemon-600: #dbd416;
  --raw-lemon-700: #c9c10d;
  --raw-lemon-900: #5c5600;

  /* Electricity & Semantic Status Primitives */
  --raw-amber-500: #ffcc33;
  --raw-green-600: #66cc66;
  --raw-orange-600: #ff9933;
  --raw-red-600: #ff3333;
  --raw-pink-500: #ff33cc;

  /* Asymmetric Layout & Section Rhythm Tokens */
  --page-edge: clamp(16px, 3vw, 48px);
  --section-pad-x: clamp(16px, 3.5vw, 56px);
  --section-pad-y: clamp(48px, 6vw, 88px);
  --rail-width: clamp(220px, 18vw, 300px);
  --rail-gap: clamp(40px, 4.8vw, 88px);
  --wire-zone-h: clamp(84px, 8.5vw, 128px);
  --gap-section-rhythm: clamp(88px, 10vw, 144px);
}

.dark-closer {
  --color-paper: #111110;
  --color-ink: #ffffff;
  --color-hairline: #f4f4f233;
  --color-border: #ffffff59;
}
```
