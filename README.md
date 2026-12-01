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
