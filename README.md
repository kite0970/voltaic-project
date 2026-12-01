# voltaic-project## ⚡ 교육용 전기 회로 시뮬레이션 소스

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
