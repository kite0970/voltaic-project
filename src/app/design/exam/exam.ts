/**
 * 전기기능사 실기 회로: 소켓 핀 번호, 01번 네트리스트, 배선 검증.
 * 출처: voltaic_exam_circuit_pack (pin_mapping_reference.json, wiringValidator.ts)
 */
import q01 from "./q01.json";

export type PinRole = "L1" | "L2" | "L3" | "coil" | "com" | "no" | "nc" | "electrode" | "spare";
export type Pin = { n: number; role: PinRole; label: string };
export type Device = { id: string; code: string; name: string; socket: 8 | 12; pins: Pin[]; rule: string };

/** 소켓 윗면에 찍힌 핀 순서 (Q-Net 9p) */
export const SOCKET_ROWS: Record<8 | 12, number[][]> = {
  8: [
    [6, 5, 4, 3],
    [7, 8, 1, 2],
  ],
  12: [
    [1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12],
  ],
};

export const DEVICES: Device[] = [
  {
    id: "EOCR",
    code: "EOCR",
    name: "전자식 과전류계전기",
    socket: 12,
    rule: "10-4(b접점)는 반드시 제어선에 직렬로. 트립되면 10-4가 열리고 10-5가 닫힙니다.",
    pins: [
      { n: 1, role: "L1", label: "주회로 입력 L1" },
      { n: 2, role: "L2", label: "주회로 입력 L2" },
      { n: 3, role: "L3", label: "주회로 입력 L3" },
      { n: 7, role: "L1", label: "주회로 출력 U" },
      { n: 8, role: "L2", label: "주회로 출력 V" },
      { n: 9, role: "L3", label: "주회로 출력 W" },
      { n: 6, role: "coil", label: "조작 전원 A1" },
      { n: 12, role: "coil", label: "조작 전원 A2" },
      { n: 10, role: "com", label: "보조 접점 공통" },
      { n: 4, role: "nc", label: "b접점 / 트립 시 열림" },
      { n: 5, role: "no", label: "a접점 / 트립 시 닫힘 (경보)" },
      { n: 11, role: "spare", label: "예비" },
    ],
  },
  {
    id: "MC",
    code: "MC",
    name: "전자접촉기",
    socket: 12,
    rule: "4-10(a접점)은 자기유지, 표시등, 5-11(b접점)은 정역 인터록에 씁니다.",
    pins: [
      { n: 1, role: "L1", label: "주접점 입력 L1" },
      { n: 2, role: "L2", label: "주접점 입력 L2" },
      { n: 3, role: "L3", label: "주접점 입력 L3" },
      { n: 7, role: "L1", label: "주접점 출력 U" },
      { n: 8, role: "L2", label: "주접점 출력 V" },
      { n: 9, role: "L3", label: "주접점 출력 W" },
      { n: 6, role: "coil", label: "코일 A1" },
      { n: 12, role: "coil", label: "코일 A2" },
      { n: 4, role: "no", label: "보조 a접점 (4-10)" },
      { n: 10, role: "no", label: "보조 a접점 (4-10)" },
      { n: 5, role: "nc", label: "보조 b접점 (5-11)" },
      { n: 11, role: "nc", label: "보조 b접점 (5-11)" },
    ],
  },
  {
    id: "T",
    code: "T",
    name: "타이머",
    socket: 8,
    rule: "1-3은 전원이 들어오자마자, 8-6은 설정한 시간이 지난 뒤 닫힙니다.",
    pins: [
      { n: 2, role: "coil", label: "전원 +" },
      { n: 7, role: "coil", label: "전원 −" },
      { n: 1, role: "com", label: "순시 공통" },
      { n: 3, role: "no", label: "순시 a접점" },
      { n: 4, role: "nc", label: "순시 b접점" },
      { n: 8, role: "com", label: "한시 공통" },
      { n: 6, role: "no", label: "한시 a접점 / t초 후 닫힘" },
      { n: 5, role: "nc", label: "한시 b접점 / t초 후 열림" },
    ],
  },
  {
    id: "FR",
    code: "FR",
    name: "플리커 릴레이",
    socket: 8,
    rule: "전원이 들어오면 8-5와 8-6이 번갈아 닫혀 YL과 BZ가 교대로 켜집니다.",
    pins: [
      { n: 2, role: "coil", label: "전원 +" },
      { n: 7, role: "coil", label: "전원 −" },
      { n: 8, role: "com", label: "공통" },
      { n: 5, role: "nc", label: "b접점 (YL 쪽)" },
      { n: 6, role: "no", label: "a접점 (BZ 쪽)" },
      { n: 1, role: "spare", label: "쓰지 않음" },
      { n: 3, role: "spare", label: "쓰지 않음" },
      { n: 4, role: "spare", label: "쓰지 않음" },
    ],
  },
  {
    id: "X",
    code: "X",
    name: "릴레이",
    socket: 8,
    rule: "코일 2-7. 접점 두 묶음: 1-3(a), 1-4(b), 8-6(a), 8-5(b).",
    pins: [
      { n: 2, role: "coil", label: "코일 +" },
      { n: 7, role: "coil", label: "코일 −" },
      { n: 1, role: "com", label: "1묶음 공통" },
      { n: 3, role: "no", label: "1묶음 a접점" },
      { n: 4, role: "nc", label: "1묶음 b접점" },
      { n: 8, role: "com", label: "2묶음 공통" },
      { n: 6, role: "no", label: "2묶음 a접점" },
      { n: 5, role: "nc", label: "2묶음 b접점" },
    ],
  },
  {
    id: "FLS",
    code: "FLS",
    name: "플로트레스 스위치",
    socket: 8,
    rule: "전극봉 E1 7번(위), E2 8번(가운데), E3 1번(접지). 물이 낮으면 4-3이 닫힙니다.",
    pins: [
      { n: 5, role: "coil", label: "전원" },
      { n: 6, role: "coil", label: "전원" },
      { n: 4, role: "com", label: "접점 공통" },
      { n: 3, role: "no", label: "a접점" },
      { n: 2, role: "nc", label: "b접점" },
      { n: 7, role: "electrode", label: "전극봉 E1 (높은 물)" },
      { n: 8, role: "electrode", label: "전극봉 E2 (낮은 물)" },
      { n: 1, role: "electrode", label: "전극봉 E3 (접지)" },
    ],
  },
];

/* ── 배선 검증 ── */

export type Net = { net: string; connections: string[]; desc?: string };
export type Netlist = { circuit_id: string; circuit_name: string; nets: Net[] };
export type Rule = { id: string; title: string; target: string; pass: boolean; msg: string };

export const Q01 = q01 as unknown as Netlist;

const joined = (nl: Netlist, a: string, b: string | ((c: string) => boolean)) =>
  nl.nets.some((n) => n.connections.includes(a) && (typeof b === "string" ? n.connections.includes(b) : n.connections.some(b)));

/**
 * 원본 wiringValidator와 같은 6규칙.
 * 원본 RULE-01은 startsWith("EOCR1.1")라서 10·11·12번 핀도 통과로 잘못 셌다. 여기서는 1번 핀만 정확히 본다.
 */
export function validateExam(nl: Netlist): { isValid: boolean; score: string; passed: number; rules: Rule[] } {
  const r1 = nl.nets.some((n) => n.connections.includes("EOCR1.1"));
  const r2 = joined(nl, "EOCR1.4", "SS1.COM") || joined(nl, "EOCR1.4", "PB0.1");
  const r3 = joined(nl, "EOCR1.5", "FR1.2");
  const r4 = joined(nl, "SS1.A", (c) => c.startsWith("FLS1")) && joined(nl, "SS1.M", (c) => c.startsWith("PB0"));
  const r5 = joined(nl, "T1.6", "MC2.6");
  const r6 = joined(nl, "FLS1.3", "X1.2");
  const rules: Rule[] = [
    { id: "RULE-01", title: "EOCR 주회로 핀 배치", target: "EOCR 1, 2, 3 → 7, 8, 9", pass: r1, msg: r1 ? "L1, L2, L3가 1, 2, 3번으로 들어가 7, 8, 9번으로 나갑니다." : "EOCR 1번에 주전원이 이어지지 않았습니다." },
    { id: "RULE-02", title: "EOCR b접점 직렬 보호", target: "EOCR 10 → 4", pass: r2, msg: r2 ? "10-4 b접점이 제어선 맨 앞에 직렬로 있어서, 과전류면 회로 전체가 끊깁니다." : "EOCR 4번(b접점)이 제어선에 직렬로 없습니다. 과전류 보호가 안 돼서 시험에서 바로 실격입니다." },
    { id: "RULE-03", title: "트립 경보 (플리커)", target: "EOCR 5 → FR 2", pass: r3, msg: r3 ? "트립되면 FR 코일에 전기가 들어가 YL과 BZ가 번갈아 켜집니다." : "EOCR 5번(a접점)과 FR 2번이 이어지지 않았습니다." },
    { id: "RULE-04", title: "셀렉터 자동, 수동 분기", target: "SS A → FLS / M → PB0", pass: r4, msg: r4 ? "자동(FLS)과 수동(PB0) 길이 서로 섞이지 않게 갈라져 있습니다." : "셀렉터 스위치의 자동(A) 또는 수동(M) 길이 빠졌습니다." },
    { id: "RULE-05", title: "타이머 순차 기동", target: "T 8-6 → MC2 6", pass: r5, msg: r5 ? "PB1을 누르면 MC1이 바로, t초 뒤 MC2가 차례로 켜집니다." : "타이머 한시 a접점(6번)과 MC2 코일이 이어지지 않았습니다." },
    { id: "RULE-06", title: "FLS 전극봉 연동", target: "FLS 4-3 → X 2", pass: r6, msg: r6 ? "물 높이를 감지하면 4-3이 닫혀 릴레이 X가 켜집니다." : "FLS a접점(3번)과 릴레이 X 코일(2번)이 이어지지 않았습니다." },
  ];
  const passed = rules.filter((r) => r.pass).length;
  return { isValid: passed === rules.length, score: `${passed}/${rules.length}`, passed, rules };
}

/** 검증을 시험해 보려고 일부러 틀리게 만드는 배선 (규칙마다 한 군데) */
export const MISTAKES: { rule: string; label: string; drop: string }[] = [
  { rule: "RULE-01", label: "EOCR 1번 주전원 빼기", drop: "EOCR1.1" },
  { rule: "RULE-02", label: "EOCR 4번 b접점 건너뛰기", drop: "EOCR1.4" },
  { rule: "RULE-03", label: "FR 2번 경보선 빼기", drop: "FR1.2" },
  { rule: "RULE-04", label: "셀렉터 자동(A) 빼기", drop: "SS1.A" },
  { rule: "RULE-05", label: "MC2 6번 코일선 빼기", drop: "MC2.6" },
  { rule: "RULE-06", label: "릴레이 X 2번 빼기", drop: "X1.2" },
];

export function withMistakes(nl: Netlist, drops: string[]): Netlist {
  return { ...nl, nets: nl.nets.map((n) => ({ ...n, connections: n.connections.filter((c) => !drops.includes(c)) })) };
}
