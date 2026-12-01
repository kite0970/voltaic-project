import type { CircuitDoc } from "./circuit/types";
import { SEED_POSTS } from "./community";
import { projectById } from "./projects";
import { SMART_LOCK_STEPS } from "./smartDoorLock";
import { doc, part, wires } from "./templates";

/**
 * 도면 자료실: 실무·자격시험에서 자주 쓰는 기본 회로를 도면 양식(테두리·구역·표제란)으로 본다.
 * 열면 그대로 편집할 수 있다.
 */

export interface Drawing {
  /** 도면 번호 */
  no: string;
  title: string;
  category: "시퀀스" | "직류회로" | "보호" | "계측";
  /** 공부·실무 참고 메모 */
  notes: string[];
  doc(): CircuitDoc;
}

const fromProject = (id: string) => () => projectById(id)!.drawing();
const fromPost = (id: string) => () => SEED_POSTS.find((p) => p.id === id)!.doc;

export const DRAWINGS: Drawing[] = [
  {
    no: "E-101",
    title: "자기유지 회로",
    category: "시퀀스",
    notes: [
      "PB2(b접점, 정지)는 직렬, PB1(a접점, 기동)과 K1 a접점은 병렬",
      "정전 후 복전 시 자동 재기동하지 않는 것이 자기유지 회로의 장점",
      "전기기능사 실기 모든 시퀀스 과제의 출발점",
    ],
    doc: fromProject("self-hold"),
  },
  {
    no: "E-102",
    title: "인터록 회로",
    category: "시퀀스",
    notes: [
      "K1 코일 앞에 K2의 b접점, K2 코일 앞에 K1의 b접점을 넣어 동시 동작을 막는다",
      "정·역 운전, Y-Δ 기동 등 두 회로가 동시에 켜지면 안 되는 곳에 쓴다",
      "PB1을 누르는 동안 PB2를 눌러도 K2는 붙지 않는다",
    ],
    doc: () =>
      doc(
        [
          part("battery", "BT1", 3, 21, { voltage: 12 }),
          part("pushButton", "PB1", 9, 3),
          part("pushButton", "PB2", 9, 12),
          part("relay", "K1", 33, 2),
          part("relay", "K2", 33, 11),
          part("pilotLamp", "PL1", 20, 18, { color: "green" }),
          part("pilotLamp", "PL2", 30, 21, { color: "red" }),
        ],
        wires(
          "BT1:+ PB1:1",
          "BT1:+ PB2:1",
          "PB1:2 K2:COM",
          "K2:NC K1:A1",
          "PB2:2 K1:COM",
          "K1:NC K2:A1",
          "K1:A2 BT1:-",
          "K2:A2 BT1:-",
          "PL1:1 K1:A1",
          "PL1:2 BT1:-",
          "PL2:1 K2:A1",
          "PL2:2 BT1:-",
        ),
      ),
  },
  {
    no: "E-103",
    title: "ON 딜레이 점등",
    category: "시퀀스",
    notes: ["타이머 한시 a접점: 여자 후 설정 시간 뒤 닫힘, 소자 시 즉시 열림", "도면 기호의 반원(낙하산)이 지연되는 방향"],
    doc: fromProject("on-delay"),
  },
  {
    no: "E-104",
    title: "운전/비상 전환",
    category: "시퀀스",
    notes: ["셀렉터 스위치는 전환 접점이라 두 부하가 동시에 켜지지 않는다", "표시등 색: 녹색 운전, 적색 정지, 황색 경고 (KS C IEC 60073)"],
    doc: fromProject("selector"),
  },
  {
    no: "E-105",
    title: "DC 24V 부하 기동반",
    category: "시퀀스",
    notes: [
      "제어회로: CB → 비상정지 → 정지(b) → 기동(a) ∥ MC 13-14(자기유지) → THR 95-96 → MC 코일",
      "주회로: MC 1-2 → THR 1-2 → 부하. 과부하 시 THR이 트립해 95-96이 열리고 MC가 떨어진다",
      "운전 표시 GL은 부하 측, 정지 표시 RL은 MC b접점(21-22)으로",
    ],
    doc: fromPost("seed-mc-start"),
  },
  {
    no: "E-201",
    title: "전압 분배기",
    category: "직류회로",
    notes: ["V₂ = V × R₂ ÷ (R₁ + R₂)", "출력에 부하를 달면 병렬 합성으로 전압이 내려간다 — 기준 전압용으로만"],
    doc: fromProject("divider"),
  },
  {
    no: "E-202",
    title: "직병렬 합성저항",
    category: "직류회로",
    notes: ["같은 값 n개 병렬 = R ÷ n", "1kΩ + 235Ω = 1,235Ω → 9V에서 약 7.3mA"],
    doc: fromProject("series-parallel"),
  },
  {
    no: "E-301",
    title: "9V 표시등 (퓨즈·역접 보호)",
    category: "보호",
    notes: ["퓨즈 → 역접 보호 다이오드 → 스위치 → 전류 제한 저항 → LED 순서", "다이오드 강하 0.7V를 빼고 저항을 계산한다"],
    doc: fromPost("seed-indicator"),
  },
  {
    no: "E-302",
    title: "모터 회로 퓨즈 선정",
    category: "보호",
    notes: ["부하 전류 × 1.25 이상의 가장 작은 표준 정격", "모터 기동 전류가 크면 지연형(T) 퓨즈를 쓴다"],
    doc: fromProject("fuse-select"),
  },
  {
    no: "E-303",
    title: "외부 기기 연결용 다목적 DC 컨트롤러",
    category: "보호",
    notes: [
      "입력 보호: F1(1A 유리관 퓨즈) 과전류 차단 + D1(1N4007) 배터리 역접 보호 + SW1 주 전원 토글 스위치",
      "출력 제어 및 단자대(TB1): SS1 셀렉터로 1단(정격 5.04V 고속) / 2단(R2 10Ω 5W 시멘트 저항 경유 3.42V 저속) 전환 후 스크류 단자대(TB1)로 외부 기기(M1)에 공급",
      "3D 부품 조립 고려: 좌측 전원부·상단 패널 조작부(SW1, RV1, LED1, SS1)·우측 외벽 출력 단자대(TB1)로 구역을 분리하여 3D 바운딩 박스 간섭 0건 확보",
    ],
    doc: fromPost("seed-ext-controller"),
  },
  {
    no: "E-401",
    title: "전류계·전압계 결선",
    category: "계측",
    notes: ["전류계는 직렬(내부 저항 ≈ 0), 전압계는 병렬(내부 저항 ≈ ∞)", "전류계를 병렬로 대면 단락 — 테스터 퓨즈가 끊어진다"],
    doc: fromPost("seed-meters"),
  },
  ...SMART_LOCK_STEPS.map((stage) => ({
    no: stage.drawingNo,
    title: stage.title,
    category: "시퀀스" as const,
    notes: [stage.goal, ...stage.pinSummary, `검수 기준: ${stage.checkpoint}`],
    doc: () => stage.build("locked"),
  })),
];
