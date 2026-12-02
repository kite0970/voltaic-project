# voltaic-project

## ⚡ 교육용 전기 회로 시뮬레이션 소스

- **[Circuit Lab](https://github.com/circuitlab-app/circuitlab)** 
  부품 111개와 교육용 미션이 들어 있는 3D 회로 시뮬레이터. 전선에 전류 흐름이 점으로 보이고 회로 계산 코드있어 참고하기 좋음

- **[BreadBai](https://github.com/paliguid/BreadBoard)** 
  3D 브레드보드 위에서 회로를 연결해 보는 교육용 시뮬레이터. 잘못 연결했을 때(역결선·쇼트 등) 쉬운 말로 알려주는 피드백

- **[simple-circuit-engine](https://github.com/SimonThuillier/simple-circuit-engine)** 
  '전류가 통하는지/안 통하는지'만 가볍게 계산하는 엔진. 스위치·LED 동작만 빠르게 구현할 때 쓰기 좋다

- **[CircuitJS1](https://github.com/pfalstad/circuitjs1)** 
회로 시뮬레이터. 실제 전류·전압이 돌아가는 2D 회로도 표현 레퍼런스용

- **[https://github.com/Ronanski/aio-icms-tool]**
실제와 같은 전원 및 제어 회로를 배선하고 배선에서 직접 버튼을 누르는 시뮬레이션 코드

- **[https://github.com/harrissohail6/PLC-Ladder-Simulator]**
PLC 래더 로직 시뮬레이터. 시각적 래더 다이어그램 편집기, 실시간 실행 및 I/O 시뮬레이션 기능

## 🔌 2D 전선 직각 배선 · 교차 브리지 · 전선 색/굵기 규격

- **[draw2d](https://github.com/freegroup/draw2d)** 
  회로도 전용 직각 배선 라우터가 들어 있는 SVG 다이어그램 라이브러리. `CircuitConnectionRouter`가 **포트를 공유하면 점(junction), 안 하면 교차 호(bridge)** 로 갈라 그려서 "그냥 지나가는 선"과 "여기서 이어진 점"이 한눈에 구분됨. 정션 점 반지름 기본값도 선 굵기 × 2라 위계가 자동으로 맞음

- **[schematic-trace-solver](https://github.com/tscircuit/schematic-trace-solver)** 
  부품·텍스트 박스 같은 장애물을 피해 직각 배선을 뽑는 TypeScript 솔버. 최소신장트리로 어떤 핀끼리 이을지 먼저 정하고, 충돌하면 장애물 경계의 중간값으로 밀어낸 후보를 길이순으로 확장. 나란히 붙는 평행선은 직교 방향으로 밀어내고 교차는 허용하는 방식이 참고하기 좋음

- **[circuit-simulator](https://github.com/xiaoboost/circuit-simulator)** 
  격자 A* 배선 + 시뮬레이터. 격자 노드를 "실제로 접속된 교차(`LineCrossPoint`)"와 "겹쳐 보이기만 하는 통과(`LineCoverPoint`)"로 나눠 관리하는 게 핵심. 꺾임 1회당 비용 20을 더해 직선을 강하게 선호함

- **[netlistsvg](https://github.com/nturley/netlistsvg)** 
  넷리스트를 회로도 SVG로 그려 주는 도구. 버스(다중 비트) 선은 2px, 단선은 1px, 정션 점 반지름도 3/2로 **굵기에 맞춰 키우는** 식 — 선 굵기 위계와 점 크기 위계를 같이 맞추는 실물 예

- **KEC 121.2 전선 식별 색상** 
  L1 갈색 · L2 흑색 · L3 회색 · N(중성) 청색 · 보호도체(PE) 녹색-노란색. 나도체·단심 케이블처럼 전 구간 색 표시가 어려우면 종단부에 색 테이프·밴드로 표시. [KEC 121.2 해설](https://www.powercheck.co.kr/guide/wire-cable/kec-wire-color-code) · [조문 인용](https://www.24time.kr/bbs/board.php?bo_table=cus_6&wr_id=8) · [규정 원문](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000270772)

## 🩺 초보자용 원인-조치 피드백 · 상태 4색

- **[Digital](https://github.com/hneemann/Digital)** (GPL-3.0 — 코드는 참고만)
  논리회로 시뮬레이터인데 **오류 문구 카탈로그**가 실물로 정리돼 있음. "한 와이어에 출력 둘 이상 → 단락", "입력 {0}에 아무것도 연결 안 됨(열린 입력은 허용 안 됨)"처럼 (무엇이)+(왜 문제인지)+(가능하면 조치) 문장 패턴이 일관됨. 오류가 문제된 Net/소자를 직접 들고 다녀서 그 선만 빨갛게 칠할 수 있고, 미정의·대기(High-Z)·0·1 네 상태를 색으로 나눔

- **[checks](https://github.com/tscircuit/checks)** 
  회로 검사 결과를 전부 "타입이 있는 객체"로 돌려주는 체크 모음. `source_port_id`처럼 **문제된 단자를 정확히 지목**하고, `is_fatal`로 치명/경고를 나누고, 문장은 "필요 5V인데 3.3V가 공급됨"처럼 **숫자 비교**로 씀. 같은 종류 문제가 여러 개면 "부품 3개가 겹칩니다"처럼 묶어서 세어 목록에 압도되지 않게 함

- **[ladder-logic-editor](https://github.com/cdilga/ladder-logic-editor)** 
  React 19 + TypeScript로 만든 래더 로직 편집기. `error-metadata.ts`에 오류 코드별 `{category, suggestions[], documentationUrl}` 사전을 두고, ErrorPanel에서 오류를 클릭하면 **조치 목록이 펼쳐지고 문제 위치로 이동**. 원인-조치 UI를 웹에서 구현한 사례

- **[CircuitVerse](https://github.com/CircuitVerse/CircuitVerse)** 
  교육용 회로 시뮬레이터. 노드·전선 색을 상태값으로 고름 — 검정(그리는 중) · 초록(0, 연결됨) · 연초록(1, 통전) · 빨강(값 미정) · 파랑(선택) · 노랑 글로우(호버)

- **상태 4색 기준** 
  정상=역할색 실선 / 주의(과부하 임박)=앰버 글로우+느린 점멸 / 위험(단락·소손)=빨강+빠른 점멸 / 대기(미연결·High-Z)=회색 점선. 라우팅 실패(fallback)와 미연결을 같은 "대기" 시각 언어로 묶으면 초보자가 둘을 헷갈리지 않음

## 🧲 단자 자석 스냅 · 호환 하이라이트

- **[maxGraph](https://github.com/maxGraph/maxGraph)** (Apache-2.0)
  mxGraph의 TypeScript 포팅. 스냅이 4단계로 클래스에 나뉘어 있음 — 마우스 주변 tolerance 사각형 → 호환되는 연결점만 후보로 → 거리 제곱 최소값 선택 → 좌표 고정. 유효/비유효를 `#00FF00`/`#FF0000` 마커로 보여 주고, 이미 연결된 포트나 타입 불일치는 `intersects()` 훅을 오버라이드해 걸러냄

- **[xyflow](https://github.com/xyflow/xyflow)** (React Flow)
  스냅 반경 기본 20px. `getClosestHandle`이 후보 노드를 먼저 추린 뒤(주변 250px) 단자별 거리를 재고 반경 밖은 버림. 유효성은 **3상태**(반경 밖=null / 반경 안·비호환=false / 호환=true)로 나눠 빨강·초록 링을 주고, 좌표는 호환일 때만 단자로 고정. 하이라이트를 React state가 아니라 CSS 클래스로 처리해서 포인터가 움직여도 리렌더가 안 생김

- **[litegraph.js](https://github.com/jagenjo/litegraph.js)** 
  노드 에디터 라이브러리. 단자 히트 영역을 점이 아니라 **20×10px 사각형**으로 잡고(격자 20 기준이면 한 칸 × 반 칸), 드래그 중에는 타입이 호환되는 슬롯만 하이라이트함

- **[Excalidraw](https://github.com/excalidraw/excalidraw)** 
  `maxBindingDistance_simple`이 **줌 배율에 따라 스냅 반경을 반대로 보정**함 — 축소하면 반경을 키우고 최대 2배까지. 화면 픽셀 기준 감각을 유지하는 방법

- **[react-diagrams](https://github.com/projectstorm/react-diagrams)** 
  포트 호환 규칙을 `canLinkToPort()` 하나로 정의하고, 드래그 중 비호환이면 링크를 제거함. 단자 타입 규칙(전원 +끼리, 3상 L1/L2/L3 구분 등)을 한 곳에 모을 때 참고

## ⚖️ 라이선스 — 코드로 가져와도 되는 것 / 개념만 볼 것

- **MIT · Apache-2.0 · ISC** 
  draw2d, schematic-trace-solver, netlistsvg, circuit-simulator, checks, CircuitVerse, ladder-logic-editor, xyflow, litegraph.js, Excalidraw, react-diagrams, maxGraph. 복사·수정·상업 사용 가능하고 저작권 고지만 남기면 됨(Apache-2.0은 NOTICE 유지 + 수정 사실 명시, 특허 그랜트 포함이라 가장 안전)

- **EPL-2.0 · LGPL-2.1** 
  elkjs, libavoid-js. npm 의존성으로 쓰면 괜찮지만 소스를 복사해 붙이면 그 파일의 소스 공개 의무가 생김

- **GPL-2.0 · GPL-3.0** 
  CircuitJS1, Digital. **코드 복사 금지** — 알고리즘·상수·문구 패턴만 참고. 복사하면 앱 전체에 GPL이 전파될 위험이 있음

## 🔦 3D 모델 소스 — 손전등 · 전자부품 · 전기 들어가는 사물

조사 2026-12-02 · 후보 파일을 전부 내려받아 glTF를 파싱해 노드 수·삼각형 수·재질 이름·텍스처 해상도를 직접 센 값임. 손전등·멀티미터·무전기·PCB처럼 지금 `circuit-lab-vr/public/models/`의 GLB 60종(배터리·저항·LED·브레드보드·아두이노 등)에 없는 것만 골랐고, KiCad·Adafruit는 지금 절차적 부품을 실물 치수로 갈아 끼우는 용도라 중복이 아님. 전부 glTF/GLB라 Three.js `GLTFLoader`로 바로 읽힘.

### 손전등 (프로젝트에 아직 없는 카테고리)

- **[Fenix FD41](https://github.com/Mageh533/TriangulinPart2/tree/main/Assets/Models/Objects/flashlight_-_fenix_fd41)** (CC-BY-4.0)
  실물 제품 그대로 뜬 모델. 3,754 tris · 2048² PBR 4장(base/MR/normal/emissive) · 8.9MB. 헤드·바디·테일캡 원통 분할이 실제 제품 같고 **emissive 맵으로 렌즈 발광이 이미 분리**돼 있어 재질을 손볼 게 없음. Sketchfab 표준 내보내기라 단위가 m → 임포트 때 **×1000**. 메시가 1개라 배터리·스위치 파츠로는 못 쪼갬

- **[Flash Light — IUPUI University Library 스캔](https://github.com/max4779/CG_Horror_game/tree/main/assets/flashlight)** (CC-BY-4.0)
  13,652 tris · 몸통 4096² · 렌즈 2048² · 10MB. 메시가 `FlashLight_Body` / `FlashLight_OuterLense` / `FlashLight_InnerLense`로 **이름 붙어 3개 분리**돼 있어서 "렌즈 떼서 안 보기" 같은 상호작용에 그대로 씀. 스캔이라 손전등 안쪽(배터리·스위치)은 비어 있음 → Fenix를 외형용, 이걸 분해용으로 쓰는 조합이 나음

- **[Vintage Flashlight](https://github.com/jamesjsfouam/para-meli/tree/main/pbr/m/vintage_flashlight)** (CC0)
  10,562 tris · 2K PBR 3장 · 0.9MB. 포토그래메트리 스캔이고 유리가 별 재질(`vintage_flashlight_glass`)이라 발광·굴절 연출 넣기 쉬움. **CC0이라 표기 부담 없음.** 손잡이 달린 고전 랜턴형이라 "전지 넣는 손전등" 설명 그림으로 좋음

- **[Signal Flashlight](https://github.com/sumitsah250/Forest-Adventure/tree/master/public/assets/models/signal_flashlight)** (CC0 · 기본 브랜치가 `master`)
  9,730 tris · 1K 3장 · 1.8MB. 재질이 `signal_flashlight` / `_glass` / **`_light`** 로 나뉘어 있어 `_light`만 emissive로 바꾸면 발광 렌즈 완성. VRAM이 제일 가벼워 VR·모바일 기본값으로 적합. 1K라 책상 30cm 클로즈업에선 뭉갬

- **Plastic Torch 6V · Small Plastic Torch** (CC0)
  6V 사각 배터리 랜턴(전지실·전구 있음). 깃허브 미러 `KoundinyaG-7313/Dead_Reckoning`은 git LFS라 clone하면 130바이트 포인터만 받아지니 [Poly Haven 원본](https://polyhaven.com/a/pastic_torch_6v)에서 4K까지 받는 게 낫다

### 전자부품 실물 치수 라이브러리 (지금 절차적 부품을 대체하는 용도)

- **[KiCad/kicad-packages3D](https://github.com/KiCad/kicad-packages3D)** (CC-BY-SA 4.0 + 예외조항)
  부품 수천 종을 `.step` + `.wrl`로. `Battery.3dshapes`에 배터리홀더 27종(18650 홀더·9V 스냅·C 홀더), `LED_THT` 77종, `Resistor_THT` 105종, `Button_Switch_THT` 63종, `Connector_PinHeader_2.54mm` 278종. 치수가 실제 풋프린트와 맞아서(1 unit = 1 mm) **battery·toggleSwitch·terminalBlock을 실물 치수 모델로 바꿀 수 있는 유일한 소스**
  - `.wrl`은 Three.js `VRMLLoader`로 **변환 없이 바로** 읽힘. 재질은 단색에 가깝지만 작업대에 3~5cm로 놓이는 부품엔 충분하고 로딩도 가벼움
  - `.step`이 필요하면 FreeCAD 0.20+에서 `File > Export > glTF` — mm 단위가 그대로 유지돼서 지금 파이프라인 규칙과 맞음
  - 1.2GB 전체 clone 대신 sparse로: `git clone --depth 1 --filter=blob:none --sparse https://github.com/KiCad/kicad-packages3D.git` 후 `git sparse-checkout set Battery.3dshapes LED_THT.3dshapes Resistor_THT.3dshapes Button_Switch_THT.3dshapes`
  - 라이브러리를 **모아서 재배포**하면 CC-BY-SA가 걸림(개별 모델을 프로젝트에 쓰는 건 자유). 쓰는 파일만 출처·라이선스를 같이 두면 안전

- **[adafruit/Adafruit_CAD_Parts](https://github.com/adafruit/Adafruit_CAD_Parts)** (MIT)
  제품번호 폴더 수백 개에 `.step`(+`.f3d`). 9V 배터리(`1321`) · 택트 온오프 스위치(`1092`) · 마이크로 서보(`1143`) · 7세그먼트(`1264`) · 스피커(`1313`) · NeoPixel 스트립(`1376`) · 모터실드(`1438`) · 500mAh 배터리(`1578`) 등. 브레이크아웃 보드처럼 **"부품이 붙은 기판"을 실물 비율로** 놓을 수 있고 KiCad에 없는 Adafruit 제품 형상을 여기서 메움
  - 주의: 3D 프린팅·기구 설계용 CAD라 폴리곤이 무겁고 텍스처가 없음 → 화면용은 Blender Decimate 후 사용

### 전기부품이 들어간 사물

- **[Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BoomBox)**
  포맷 표준을 지키는 기준작. `BoomBox`는 CC0(Microsoft) 6,036 tris · 2048² PNG 4장 · GLB 10.6MB에 **프런트 패널 발광이 재질에 들어 있어** 그대로 놓으면 "전원 켜진 기기"가 됨. `LightsPunctualLamp`(전구+소켓, CC-BY-4.0/DGG) · `CommercialRefrigerator`(유리·도어 애니메이션, CC-BY-4.0)도 같은 저장소이고 `screenshot/`에 공식 렌더가 있어 받기 전에 눈으로 확인 가능
  - 모델마다 `metadata.json`에 라이선스·저자·스크린샷이 구조화돼 있어서 출처 적을 때 그 파일만 복사하면 됨

- **[zees-games/playlot-maps — Poly Haven 미러](https://github.com/zees-games/playlot-maps/tree/main/maps/world/.stores/model-library/polyhaven)** (에셋 전부 CC0 · 저장소 MIT)
  Poly Haven glTF를 텍스처까지 온전히 담은 미러. 재질이 아니라 **노드 이름이 파츠 단위**로 남아 있어서 VR에서 "다이얼만 돌리기", "리드만 집기"가 노드 단위로 가능:
  - `retro_multimeter` 8,948 tris · **7파츠**(본체·버튼·손잡이·다이얼·노브·**케이블**·바늘) — 아날로그 멀티미터 + 테스트 리드
  - `vintage_radio_transceiver` 42,350 tris · **9파츠**(본체·다이얼·케이블·안테나·플러그 2·마이크·마이크 플러그)
  - `circuit_board` 14,430 tris · 실제 PCB 스캔(기판·알파 2재질)
  - `pull_chain_light_socket` 10,902 tris · 당김줄 전등 소켓(소켓·체인)
  - `portable_searchlight` 18,802 tris, 빈티지 전자레인지(8,120 tris)·전기 레인지·천장 선풍기·벽시계 등도 같은 폴더
  - 미러는 **1K 텍스처**라 책상 30cm 클로즈업엔 부족 → 최종 빌드용만 [Poly Haven 원본](https://polyhaven.com/a/retro_multimeter)에서 2K/4K로 교체하는 방식이 실용적

- **[Edu-450 쿼드콥터](https://github.com/elodin-sys/elodin/blob/main/assets/edu-450-v2-drone.glb)** (Apache-2.0)
  모터·프로펠러·프레임·배터리 형상이 450급 실측 비율(CAD 어셈블리, 재질명이 RGB 값). 다만 **351,588 tris · 텍스처 0장 · 15.2MB · git LFS**라 웹 씬엔 무거움 → 형상 참고용으로만 보고, 쓰려면 Decimate 5만 이하 + 단색 재질

### 가져올 때 체크 (VOLTAIC 파이프라인 기준)

- **단위·축**: Poly Haven·Sketchfab glTF는 전부 **1 unit = 1 m, Y-up**. 지금 GLB 규격(1 unit = 1 mm, Y-up, accessors min.y = 0)에 맞추려면 임포트 스크립트에서 **×1000 + 바닥 정렬**
- **라이선스 표기**: CC-BY는 저자·원본 URL·라이선스를 같이 남겨야 함. `circuit-lab-vr/public/references/github-3d/CREDITS.txt` 형식 그대로 한 줄씩 추가하면 됨:
  ```
  Fenix FD41 by andrea.notarstefano, CC-BY-4.0: https://sketchfab.com/3d-models/flashlight-fenix-fd41-ea097c579aff4b428f5ff728bc751bf7
  Flash Light by IUPUI University Library, CC-BY-4.0: https://sketchfab.com/3d-models/flash-light-410f25b2f1774b63a4fd596b4f19dee2
  Vintage Flashlight / Signal Flashlight / Retro Multimeter / Circuit Board — Poly Haven, CC0
  ```
- **텍스처 예산**: 2K PNG 4장(Fenix 8.9MB)은 Quest급 VR에 부담 → 1K인 Signal Flashlight·playlot 세트를 기본으로, 2K/4K(Fenix·IUPUI)는 데스크톱 뷰 전용으로 분리
- **VRAM**: `circuit-lab-vr/scripts/audit-glb.py` 규칙(POT 2의 거듭제곱, 외부 URI 0건)에 맞춰 PNG → JPEG/WebP 재인코딩 후 투입
- **껍데기 걸러내기**: GitHub contents API의 `size`가 130~140바이트면 git LFS 포인터만 있는 파일(`EspressoMachine.glb` 132B, Dead_Reckoning props 전부 131B). 손에 든 FPS 뷰모델(캐릭터 손가락 본 57개)과 텍스처 없는 Kenney 저폴리 프롭도 제외

## 🧱 사물 내부 회로 · 받침판 — 케이스 안에 기판이 얹히는 구성

조사 2026-12-02 · 아래 다섯 저장소는 클론해서 코드를 직접 읽었고 별 수·라이선스는 같은 날 GitHub API 조회값. 그림은 [docs/device-assembly.svg](docs/device-assembly.svg) — 손전등 6V를 사물 → 받침판 → 기판 → 부품 순서로 자른 분해 단면이다.

![사물 → 받침판 → 기판 → 부품 분해 단면](docs/device-assembly.svg)

지금 3D는 **"책상 위 작업대"**다(격자 480×270mm 위에 부품을 놓고 배선). 그런데 사물은 **"닫힌 상자 안"**이라 좌표계가 하나 더 필요하다. 세어 보면 사물 층은 아예 없다 — `src/lib/circuit/types.ts`의 `/** 3D 케이스 뷰용 (후순위) */ position3d?: Vec3` 주석 한 줄이 전부이고, 케이스·받침판·분해를 다루는 계층 코드는 0건이다(도어락 장면에서 문·몸체를 `Box`로 직접 만드는 게 유일한 예외). 반대로 재료는 이미 다 있다 — `models3d.ts`에 부품 단자 mm 좌표, `pcb-module.js`에 기판 배치 계산, `breadboard.js`에 "구멍에 부품 꽂기" 규칙. 그래서 필요한 건 새 렌더러가 아니라 **한 겹 위의 계층(사물)과, 그 안에서 기판이 어디에 얹히는지 적는 데이터**다.

### 받침판은 코드에서 두 가지로 존재한다

- **① 이름 붙은 장착면 — `cad_reference_surface`** (tscircuit/circuit-json · ISC)
  `src/cad/cad_reference_surface.ts`: `center` + `normal`(단위벡터) + `x_axis` + `width/height` = 하우징 안의 장착면 프레임. 스키마 주석에 "재질을 더하지 않는 시각화용 참조"라고 못 박혀 있다. 받침판을 **형상이 아니라 좌표계**로 두는 방식이라, 부품이 `mountedTo=".HOUSING > .bearingSeat"` 한 줄로 그 면에 앉고 면을 옮기면 붙은 것이 따라 움직인다. 형상 없이 "여기가 앉는 자리"부터 잡을 때 이쪽이 맞다.

- **② 계산되는 바닥판과 보스 — `TRAY` + `boardstandoff`** (Yoosseph/pc-anatomy · MIT)
  `lib/machine.ts` 맨 위: `const TRAY = -2.95; // motherboard tray plane` / `const BOARD_Z = TRAY + 0.2; // board sits on standoffs`. 보스는 손으로 적지 않고 **기판 마운트홀 좌표에서** 만든다(아래 스니펫). 같은 계보의 `create-fdm-enclosure` 예시(`pd-power-supply/enclosure.tsx`)는 `mountingCenters` 4점 하나로 **보스(실린더 차감)·기판 홀(⌀3.2)·실크 원·키프아웃·케이스 컷아웃**을 전부 만들어 낸다 — 좌표를 두 번 적으면 반드시 어긋나기 때문이다.

받침판은 장식이 아니라 **치수 기준점**이다. 보스 높이가 틀리면 기판이 뚜껑에 닿고, 홀이 어긋나면 조립이 안 된다. 그래서 보스를 "데이터"가 아니라 "기판 홀에서 나오는 계산 결과"로 둔다.

### 사물 내부 회로 · 받침판 3D 구성 — 핵심 레퍼런스 5곳 (전부 MIT/ISC, 코드 복사 가능)

- **[tscircuit/core](https://github.com/tscircuit/core)** (MIT, 61★)
  사물·하우징·기판·장착면을 **한 트리**로 잡은 유일한 곳. `<assembly.device>` 아래 `<assembly.printedpart name="HOUSING">`(받침판을 품은 케이스, JSCAD 형상도 코드로)와 `<board>`를 같이 넣고, 부품은 `mountedTo=".HOUSING > .bearingSeat"`로 면에 앉힌다. 분해는 `assembly.explosion.stage` / `move`로 **단계 이름 + 이동벡터(mm)** 만 적고 `getAssemblyExplosion(circuit, { throughStageRef, stageProgress })`가 조립된 기하에서 매번 다시 계산한다 → 슬라이더를 되감아도 오차가 안 쌓인다(분해 슬라이더에 그대로 필요한 성질). 같은 데이터로 정투상도·등각도·숨은선 점선·단면 해칭을 뽑는 `assembly.drawing`도 있다. 문서: [assembly.device](https://docs.tscircuit.com/elements/assembly-device) · [assembly.printedpart](https://docs.tscircuit.com/elements/assembly-printedpart)

- **[tscircuit/circuit-json](https://github.com/tscircuit/circuit-json)** (ISC, 107★)
  그 구성의 **데이터 스키마**. `src/pcb/pcb_board.ts`(`center`·`width/height`·`thickness` 기본 1.4·`material: fr4|flex`·`carrier_pcb_board_id`) · `src/cad/cad_component.ts`(`position`·`rotation`·`layer`·GLB url 8종·**`show_as_translucent_model`** = X-Ray) · `cad_reference_surface.ts`(장착면) · `cad_cable.ts`(커넥터 사이 케이블 중심선 `path[]`) · `cad_cable_wire.ts`(심선 한 가닥 `from_pin_number→to_pin_number`·`color`·`wire_awg`) · `cad_explosion_stage.ts`/`cad_explosion_move.ts`(단계 + `translation` 벡터). **이 6개 레코드가 곧 "사물→받침판→부품→배선→분해" 그림의 최소 스키마**라, 기기 데이터를 이 이름·의미에 맞춰 두면 나중에 GLB 내보내기·도면·간섭 검사를 그대로 얹을 수 있다. 특히 `cad_cable_wire`(기기 내부 배선도)와 `cad_reference_surface`는 다른 데서 거의 못 본 개념.

- **[tscircuit/3d-viewer — 게임보이 어드밴스 13단계 분해](https://github.com/tscircuit/3d-viewer/tree/main/stories/fixtures/gameboy-advance-dual-assembly)** (MIT, 22★)
  실사례 하나에 규칙까지 문서로 남아 있다(`README.md`). 순서: 액세서리 빼서 옆에 두기 → 뒷판 → 앞 조립체 → 앞커버 180° 뒤집어 안쪽이 위로 → 스틱·스피커·버튼. 규칙 3개가 그대로 정답이다 — ① **"PCB에 실장된 전자부품은 고정"**(기판은 분해 대상이 아니라 기준면) ② 그룹마다 **먼저 뽑고(clear) 왼쪽 빈 자리로 옮긴다(park)**, 대각선 이동 금지(다른 부품 통과) ③ 끝까지 간섭 검사(python-fcl, 0.25mm 간격) 후 **남은 충돌 2건(배터리 도어/뒷판, 앞판/전원 스위치)을 `clearance-report.json`과 README에 남겨 둠**. 뚜껑 회전은 `docs/assembly-explosion-rotation.md`처럼 viewer 확장으로 `pivot` 좌표를 따로 준다.

- **[Yoosseph/pc-anatomy](https://github.com/Yoosseph/pc-anatomy)** (MIT, 114★)
  VOLTAIC 스택(Three.js)과 제일 가까운 사례 — "케이스는 안에 들어갈 것을 기준으로 만들어진다"를 코드로 보여준다. `lib/machine.ts`(TRAY·BOARD_Z·보스 생성·트레이 뒤 케이블 챔버 `BACK`) · `lib/mainboard.ts`(마운트홀 8점 실측 mm + `pcie16`/`m2`/`frontheaders` 슬롯 좌표표) · `lib/chassis.ts`(**개구부를 부품 치수에서 역산** — I/O 창 = 보드 포트 스택 위치, 슬롯 컷아웃 = 20.32mm 피치) · `lib/hardware.ts`(`add(concept, object, pos, delta /*분해벡터*/, reveal /*단계*/)` — 부품마다 분해 방향과 등장 시점을 같이 등록) · `lib/levels.ts`(`parent` 트리 + `[['Assembled',0],['Dissection',50],['Inventory',100]]`) · `lib/desktop-build.ts`(`caseRoom.boards = ['ATX','Micro-ATX']` = 호환성 검사). 같은 계보로 [BadCodesGG/interactive-pc](https://github.com/BadCodesGG/interactive-pc)(MIT)가 슬롯 개념(`slotId`, `after: []`, `phase: "bench"|"case"`)을 더한다.

- **[tscircuit/create-fdm-enclosure](https://github.com/tscircuit/create-fdm-enclosure)** (MIT, 실험적)
  보드 치수 + 개구부 요구사항 → `base`/`lid` JSCAD 껍데기 자동 생성(`lib/create-fdm-enclosure-solver.ts`, `lib/enclosure/faces.ts`, `lib/apertures/*`). README에 "mounting bosses … remain future work"라고 적혀 있지만 위 `pd-power-supply` 예시는 `mountingCenters` 배열에서 보스를 직접 JSCAD로 만들어 쓴다 — **보스 자동 생성은 아직 없고, 좌표를 한 곳에 모으는 방식만 가져오면 된다.** 부품 쪽은 [tscircuit/jscad-electronics](https://github.com/tscircuit/jscad-electronics)(MIT)의 `femalestandoff`/`malefemalestandoff`/`HexSocketBolt`/`MountedPcbModule`이 코드로 만들어져 있다.

### 계층 그림 — 케이스 → 받침판/보스 → 기판 → 부품/배선 → 분해

```
Device "손전등"                         ← 기기 원점 = 케이스 바닥 중심, Y-up, mm
├─ Case.panel  rear/front [120×78×3]  xrayOpacity .10   ← X-Ray면 이것만 투명
│              lid         [120×3×62] xrayOpacity .0    ← 1단계에서 위로 60mm
├─ Tray   윗면 y=6 (두께 3)            ← 받침판. 케이스 바닥에서 떠 있다
│  ├─ boss ×4   ← mountHoles 에서 계산 (⌀8.4 / M3 클리어런스 3.2)
│  └─ supports Board "main"
├─ Board "main" 70×40×1.6, 아래면 y=15
│  ├─ component bat/sw/r1/led   at[x,z] face top   ← models3d.ts 의 size·terminals
│  └─ port main:+/main:-                            ← 기판 밖으로 나가는 단자
├─ Harness   run "bat+→sw:1"  path[[0,16.6,0],…] color #ff5364   ← 기기 내부 배선
└─ Explosion  remove-lid [0,60,0] · lift-board [0,45,0] · park-lid [90,0,0]
```

읽는 순서가 곧 그림이다: **뚜껑이 위로 → 기판+부품+배선이 통째로 위로 → 뚜껑이 옆으로.** 기판을 빼기 전에 뚜껑이 먼저 빠져야 하고, 배선은 target에 같이 넣어 기판과 함께 올라온다.

지켜야 할 규칙 4개

1. **좌표는 한 벌만** — 기기 좌표(mm, Y-up, 바닥 y=0). 기판 로컬은 `board.at` 하나로 변환한다(지금 `models3d.ts`의 "1 unit = 1 mm, Y-up, min.y=0" 규격 그대로).
2. **보스는 적지 않고 계산한다** — `board.mountHoles` → `bossesFromBoard()`. 홀 좌표를 두 번 적으면 반드시 어긋난다.
3. **케이스는 안에 든 것에서 역산한다** — 렌즈 구멍 = LED 위치, 스위치 슬롯 = 스위치 위치, 기판 받침 = 마운트홀 (pc-anatomy `chassis.ts` 방식).
4. **분해는 케이스만 움직인다** — 기판·부품은 기준면 (위 게임보이 사례의 "PCB 실장 전자부품은 고정").

```ts
// pc-anatomy lib/machine.ts — 트레이 위 보스: 기판 장착홀에서 그대로 계산
const micro = boardOptions[build.board].formFactor === 'Micro-ATX';
const standoffs: Vec3[] = [];
for (const gx of [-mm(100), mm(6), mm(112)])
  for (const gy of [micro ? -mm(82) : -mm(130), mm(0), mm(132)])
    standoffs.push([BOARD_X + gx, BOARD_Y + gy, TRAY + 0.1]);
instances('boardstandoff', standoffs, [0.14, 0.14, 0.2], 0, '#9ba3a7');
```

```ts
// VOLTAIC 쪽은 이렇게 — 보스 높이는 "기판 아래면 − 트레이 윗면"으로만 구한다
export function bossesFromBoard(board: BoardMount, trayZ: number) {
  const height = board.at[1] - trayZ;      // 예: 15 − 6 = 9mm
  return board.mountHoles.map(([x, z]) => ({
    x: board.at[0] + x,
    z: board.at[2] + z,
    height,
  }));
}
```

### 지금 프로젝트 어디에 붙이면 되나

`circuit-lab-vr/…`·`src/lib/circuit/models3d.ts`·`public/smartlock-step*.svg`는 3D 씬이 들어 있는 `main` 기준이다(이 브랜치는 2D 회로 앱만 있어서).

| 할 일 | 이미 있는 파일 | 쓰는 것 |
|---|---|---|
| 부품 치수·단자 시작점 | `src/lib/circuit/models3d.ts` `Model3dSpec.size`·`.terminals` | 부품을 기판에 앉힐 때 `size`로 바닥 정렬, `terminals`(mm)로 하네스 첫·끝 점 |
| 기판 위 부품 좌표 | `circuit-lab-vr/src/pcb-module.js` `pcbLayout()` | 이미 `positions`·`pads`·`traces`를 계산한다 → `ComponentMount.at`의 원천 |
| 기판·트레이·보스 렌더 | `circuit-lab-vr/src/pcb-assembly.jsx` | `RoundedBox`+`Line`+링 조합 그대로. 받침판은 같은 문법, 보스는 `cylinderGeometry` |
| 배선 경로 | `src/lib/editor/wiring.ts` `routeWires()`·`src/lib/routing/orthogonal.ts` | 격자 A* → 기기 좌표 경유점 `path[]`로 확장(케이스 벽·부품을 장애물로) |
| 회로 스키마 | `src/lib/circuit/types.ts` `position3d?` (주석 "3D 케이스 뷰용 (후순위)") | `mount?: { board, x, z, face }`로 승격, `CircuitDoc.schemaVersion` 3→4 |
| X-Ray | `circuit-lab-vr/src/smart-door-lifesize.jsx`(`xray`·내부 `vr_power_supply_5v` 표시) | 케이스 패널 `opacity` 전환으로 일반화 = `show_as_translucent_model` |
| 받침판의 출발점 | `circuit-lab-vr/src/breadboard.js` `snapPartToBreadboard()`·`breadboardWires()` | 홀→`node`→넷 규칙이 이미 있다. 받침판은 홀→보스→기판 마운트로 한 단계 위 |
| GLB 등록 | `circuit-lab-vr/src/model-registry.json` | `case` 카테고리 추가(예: `flashlight6v_case`) |
| 분해 | 없음 | `ExplodeStage[]` + `explodedOffset()` 신규 |
| 검증 | `circuit-lab-vr/src/*.test.js`(node:test)·`circuit-lab-vr/scripts/audit-glb.py` | "보스 높이 = 기판 y − 트레이 z", "부품이 케이스 AABB 안에 들어가는가" |

- **무엇을 안 가져오나** — tscircuit은 STEP/JSCAD/Gerber까지 가는 제조 파이프라인이라 도구가 무겁다. VOLTAIC은 GLB + R3F이므로 **개념·이름·관계만** 가져오고(특히 `pcb_board`·`cad_component`·`cad_reference_surface`·`cad_explosion_*` 6개 레코드 이름) 구현은 자체 스키마로 한다.
- **붙이는 순서** — ① 손전등만, 배선 없이: `DeviceAssembly` + 케이스 반투명 + 분해 슬라이더(반나절 분량) ② 스마트 도어락 확장: 이미 X-Ray에 5V 전원이 보이는 장면이 있으니 그 자리에 `tray`/`board` 계층만 넣으면 "사물 안 회로"가 완성되고, 두 번째 사례에서 스키마가 굳는다 ③ 도면 한 장: 같은 데이터에서 정면·측면·등각 + 숨은선 점선 SVG(지금 `public/smartlock-step*.svg` 2D 단계도 옆에 "기구 분해도"가 붙는다).
