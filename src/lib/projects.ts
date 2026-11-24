import { type SimulationResult, simulate } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType } from "./circuit/types";
import { SEED_POSTS } from "./community";
import { SMART_LOCK_STEPS } from "./smartDoorLock";
import { doc, part, wires } from "./templates";

/** 24V 기동반 도면 (회로 광장 실무 레퍼런스와 같은 회로) */
const SEED_MC = () => SEED_POSTS.find((p) => p.id === "seed-mc-start")!.doc;

/**
 * 메이커(중급) 실무 과제: 도면과 사양을 보고 직접 만든다. 정답 회로와 똑같을 필요는 없고,
 * 동작 시험(버튼 누름·시간 경과 등을 가상으로 해 본 결과)으로 판정한다.
 * 수준은 전기기능사·전기산업기사 필기/실기에서 다루는 기본 회로.
 */

export interface Project {
  id: string;
  title: string;
  /** 관련 자격 시험 범위 */
  exam: string;
  brief: string;
  spec: string[];
  /** 공부 포인트 (풀고 나서 보여준다) */
  point: string;
  drawing(): CircuitDoc;
  check(doc: CircuitDoc): boolean;
}

const ofType = (d: CircuitDoc, type: ComponentType) => d.components.filter((c) => c.type === type);

/** 특정 부품 속성을 바꾼 회로 */
function patch(d: CircuitDoc, fn: (c: AnyComponent) => object | null): CircuitDoc {
  return {
    ...d,
    components: d.components.map((c) => {
      const p = fn(c);
      return p ? ({ ...c, properties: { ...c.properties, ...p } } as AnyComponent) : c;
    }),
  };
}

/** 계산 결과의 릴레이 상태를 회로에 반영 (다음 동작의 시작 상태가 된다) */
function settle(d: CircuitDoc): { doc: CircuitDoc; result: SimulationResult } {
  let cur = d;
  for (let i = 0; i < 5; i++) {
    const result = simulate(cur);
    if (result.relayChanges.length === 0) return { doc: cur, result };
    const changes = new Map(result.relayChanges.map((r) => [r.id, r.energized]));
    cur = patch(cur, (c) => (changes.has(c.id) ? { energized: changes.get(c.id) } : null));
  }
  return { doc: cur, result: simulate(cur) };
}

const lit = (r: SimulationResult, d: CircuitDoc, type: ComponentType) => ofType(d, type).some((c) => (r.components[c.id]?.brightness ?? 0) > 0.3);
const buttons = (d: CircuitDoc, nc: boolean) => ofType(d, "pushButton").filter((c) => c.type === "pushButton" && !!c.properties.nc === nc);
const press = (d: CircuitDoc, ids: string[], pressed: boolean) => patch(d, (c) => (ids.includes(c.id) ? { pressed } : null));

export const PROJECTS: Project[] = [
  {
    id: "divider",
    title: "전압 분배기: 9V에서 3V 만들기",
    exam: "전기기능사 필기 · 직류회로",
    brief: "9V 배터리 하나로 3V가 필요한 센서 전원을 만들어야 해요. 저항 두 개로 전압을 나눠 보세요.",
    spec: ["9V 배터리, E12 저항 2개 직렬", "아래쪽 저항 양단 전압을 전압계로 측정", "측정값 2.85~3.15V (±5%)"],
    point: "V₂ = V × R₂ ÷ (R₁ + R₂). 680Ω·330Ω이면 9 × 330 ÷ 1010 ≈ 2.94V. 부하를 달면 전압이 떨어지는 점도 기억하세요.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 8, 18, { voltage: 9 }),
          part("resistor", "R1", 18, 6, { resistance: 680 }),
          part("resistor", "R2", 30, 6, { resistance: 330 }),
          part("voltmeter", "VM1", 30, 13),
        ],
        wires("BT1:+ R1:1", "R1:2 R2:1", "R2:2 BT1:-", "R2:1 VM1:+", "VM1:- R2:2"),
      ),
    check: (d) => {
      if (!ofType(d, "battery").some((b) => b.type === "battery" && b.properties.voltage === 9) || ofType(d, "resistor").length < 2) return false;
      const r = simulate(d);
      return ofType(d, "voltmeter").some((v) => {
        const volts = Math.abs(r.components[v.id]?.voltage ?? 0);
        return volts >= 2.85 && volts <= 3.15;
      });
    },
  },
  {
    id: "series-parallel",
    title: "직병렬 합성저항과 전류 측정",
    exam: "전기기능사 필기 · 합성저항",
    brief: "1kΩ 하나와, 470Ω 두 개를 병렬로 묶은 것을 직렬로 이어 9V에 연결하고 총 전류를 측정하세요.",
    spec: ["R1 1kΩ + (R2 470Ω ∥ R3 470Ω)", "전류계를 직렬로 연결", "측정 전류 7.0~7.5mA"],
    point: "병렬 470Ω 두 개 = 235Ω, 전체 1,235Ω. I = 9 ÷ 1,235 ≈ 7.3mA. 같은 값 n개 병렬은 R ÷ n.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 6, 18, { voltage: 9 }),
          part("ammeter", "AM1", 12, 4),
          part("resistor", "R1", 22, 6, { resistance: 1000 }),
          part("resistor", "R2", 32, 3, { resistance: 470 }),
          part("resistor", "R3", 32, 9, { resistance: 470 }),
        ],
        wires("BT1:+ AM1:+", "AM1:- R1:1", "R1:2 R2:1", "R1:2 R3:1", "R2:2 BT1:-", "R3:2 R2:2"),
      ),
    check: (d) => {
      if (ofType(d, "resistor").length < 3) return false;
      const r = simulate(d);
      return ofType(d, "ammeter").some((a) => {
        const amps = Math.abs(r.components[a.id]?.current ?? 0);
        return amps >= 0.007 && amps <= 0.0075;
      });
    },
  },
  {
    id: "self-hold",
    title: "자기유지 회로 (릴레이)",
    exam: "전기기능사 실기 · 시퀀스 기본",
    brief: "ON 버튼을 한 번 눌렀다 떼도 표시등이 계속 켜져 있고, OFF 버튼을 누르면 꺼지는 회로를 만드세요.",
    spec: ["12V 배터리, 릴레이 K1, 표시등 PL1", "PB1 a접점(ON), PB2 b접점(OFF)", "K1의 a접점(COM–NO)을 PB1과 병렬로 연결해 자기유지"],
    point: "자기유지 = 자기 접점으로 자기 코일을 붙잡는 것. 정지 버튼(b접점)은 직렬, 기동 버튼(a접점)과 자기유지 접점은 병렬. 모든 시퀀스의 기본이에요.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 4, 20, { voltage: 12 }),
          part("pushButton", "PB2", 9, 5, { nc: true }),
          part("pushButton", "PB1", 19, 5),
          part("relay", "K1", 31, 3),
          part("pilotLamp", "PL1", 31, 13, { color: "green" }),
        ],
        wires(
          "BT1:+ PB2:1",
          "PB2:2 PB1:1",
          "PB1:2 K1:A1",
          "PB2:2 K1:COM",
          "K1:NO K1:A1",
          "K1:A2 BT1:-",
          "PL1:1 K1:A1",
          "PL1:2 BT1:-",
        ),
      ),
    check: (d) => {
      const on = buttons(d, false).map((c) => c.id);
      const off = buttons(d, true).map((c) => c.id);
      if (on.length === 0 || off.length === 0 || ofType(d, "relay").length === 0) return false;
      const lamp = (x: { doc: CircuitDoc; result: SimulationResult }) => lit(x.result, x.doc, "pilotLamp");
      let s = settle(patch(press(press(d, on, false), off, false), (c) => (c.type === "relay" ? { energized: false } : null)));
      if (lamp(s)) return false; // 처음엔 꺼져 있다
      s = settle(press(s.doc, on, true));
      if (!lamp(s)) return false; // ON을 누르면 켜진다
      s = settle(press(s.doc, on, false));
      if (!lamp(s)) return false; // 떼어도 유지된다
      s = settle(press(s.doc, off, true));
      if (lamp(s)) return false; // OFF를 누르면 꺼진다
      s = settle(press(s.doc, off, false));
      return !lamp(s); // 떼도 꺼진 채로
    },
  },
  {
    id: "on-delay",
    title: "ON 딜레이 점등 (타이머)",
    exam: "전기기능사 실기 · 타이머 회로",
    brief: "스위치를 켜면 3초 뒤에 표시등이 켜지게 만드세요. 스위치를 끄면 바로 꺼져야 해요.",
    spec: ["12V 배터리, 토글 스위치, 타이머 T1(3초), 표시등", "스위치 → T1 코일, T1 한시 a접점 → 표시등"],
    point: "한시(限時) 동작 순시 복귀: 코일이 여자되고 설정 시간 뒤 접점이 닫히고, 전원이 끊기면 즉시 열려요. 도면 기호의 반원이 지연 방향이에요.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 4, 20, { voltage: 12 }),
          part("toggleSwitch", "SW1", 10, 5),
          part("timer", "T1", 21, 3, { delay: 3 }),
          part("pilotLamp", "PL1", 33, 10, { color: "yellow" }),
        ],
        wires("BT1:+ SW1:1", "SW1:2 T1:A1", "T1:A2 BT1:-", "SW1:2 T1:COM", "T1:NO PL1:1", "PL1:2 BT1:-"),
      ),
    check: (d) => {
      const sw = (on: boolean, elapsed: boolean) =>
        simulate(
          patch(d, (c) =>
            c.type === "toggleSwitch" || c.type === "slideSwitch" ? { on } : c.type === "timer" ? { elapsed } : null,
          ),
        );
      if (ofType(d, "timer").length === 0) return false;
      const waiting = sw(true, false);
      const done = sw(true, true);
      const off = sw(false, true);
      const timerPowered = (r: SimulationResult) => ofType(d, "timer").some((t) => r.components[t.id]?.powered);
      return timerPowered(waiting) && !lit(waiting, d, "pilotLamp") && lit(done, d, "pilotLamp") && !timerPowered(off) && !lit(off, d, "pilotLamp");
    },
  },
  {
    id: "selector",
    title: "운전/비상 전환 (셀렉터 스위치)",
    exam: "전기기능사 실기 · 전환 회로",
    brief: "셀렉터를 1번에 두면 녹색 표시등(정상 운전), 2번에 두면 경보기가 울리게 만드세요.",
    spec: ["12V 배터리, 셀렉터 SS1, 녹색 표시등, 경보기", "COM은 전원, 1번 → 표시등, 2번 → 경보기"],
    point: "셀렉터 스위치는 한쪽만 이어지는 전환 접점이라 두 부하가 동시에 켜지지 않아요 (간이 인터록).",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 6, 19, { voltage: 12 }),
          part("selectorSwitch", "SS1", 14, 5),
          part("pilotLamp", "PL1", 28, 4, { color: "green" }),
          part("alarm", "AL1", 28, 11),
        ],
        wires("BT1:+ SS1:COM", "SS1:1 PL1:1", "SS1:2 AL1:+", "PL1:2 BT1:-", "AL1:- BT1:-"),
      ),
    check: (d) => {
      if (ofType(d, "selectorSwitch").length === 0) return false;
      const at = (position: 1 | 2) => simulate(patch(d, (c) => (c.type === "selectorSwitch" ? { position } : null)));
      const one = at(1);
      const two = at(2);
      const sounding = (r: SimulationResult) => ofType(d, "alarm").some((a) => r.components[a.id]?.sounding);
      return lit(one, d, "pilotLamp") && !sounding(one) && sounding(two) && !lit(two, d, "pilotLamp");
    },
  },
  {
    id: "fuse-select",
    title: "모터 회로 퓨즈 선정",
    exam: "전기산업기사 · 보호 협조",
    brief: "6V로 DC 모터 두 대를 병렬 운전합니다. 정상 운전에는 끊어지지 않고, 단락에는 끊어지는 가장 작은 퓨즈를 고르세요.",
    spec: ["6V 배터리, 퓨즈 1개, DC 모터 2대 병렬", "부하 전류의 1.25배 이상인 가장 작은 정격"],
    point: "모터 1대 0.3A × 2 = 0.6A. 1.25배 = 0.75A → 표준 정격 중 1A. 0.5A는 정상 운전에도 끊어지고, 2A는 보호가 둔해요.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 6, 19, { voltage: 6 }),
          part("fuse", "F1", 14, 8, { rating: 1 }),
          part("dcMotor", "M1", 26, 3),
          part("dcMotor", "M2", 26, 12),
        ],
        wires("BT1:+ F1:1", "F1:2 M1:+", "F1:2 M2:+", "M1:- BT1:-", "M2:- BT1:-"),
      ),
    check: (d) => {
      const fuses = ofType(d, "fuse");
      if (fuses.length !== 1 || ofType(d, "dcMotor").length < 2) return false;
      const f = fuses[0];
      if (f.type !== "fuse" || f.properties.rating !== 1) return false;
      const r = simulate(patch(d, (c) => (c.type === "fuse" ? { blown: false } : null)));
      return !r.components[f.id]?.blown && ofType(d, "dcMotor").every((m) => (r.components[m.id]?.speed ?? 0) > 0.9);
    },
  },
];

/** MC 코일이 붙었는지 (자기유지 판정용) */
const mcOn = (x: { doc: CircuitDoc; result: SimulationResult }, id?: string) =>
  ofType(x.doc, "contactor").some((c) => (!id || c.id === id) && x.result.components[c.id]?.energized);

PROJECTS.push(
  {
    id: "mc-start",
    title: "DC 24V 부하 기동반 (MC·THR)",
    exam: "전기기능사 실기 · 전동기 기동 회로 축소판",
    brief: "기동 버튼으로 MC를 붙여 부하를 운전하고, 정지 버튼·비상정지·THR 트립 중 어느 것으로도 멈추게 만드세요.",
    spec: [
      "24V SMPS, 차단기 CB 2A, 비상정지 EMS, 정지 PB(b), 기동 PB(a)",
      "MC 보조 a접점(13-14)으로 자기유지, THR 95-96을 코일 회로에 직렬",
      "주회로: MC 1-2 → THR 1-2 → 부하(48Ω 25W), 운전 표시 GL",
    ],
    point: "제어회로는 '직렬 b접점(정지류) → 병렬 a접점(기동+자기유지) → 코일'. 보호 접점(THR 95-96)은 코일 바로 앞에 직렬로.",
    drawing: () => structuredClone(SEED_MC()),
    check: (d) => {
      if (ofType(d, "contactor").length === 0 || ofType(d, "thermalRelay").length === 0 || ofType(d, "emergencyStop").length === 0) return false;
      const on = buttons(d, false).map((c) => c.id);
      const off = buttons(d, true).map((c) => c.id);
      if (on.length === 0 || off.length === 0) return false;
      let s = settle(patch(press(press(d, on, false), off, false), (c) => (c.type === "contactor" ? { energized: false } : null)));
      if (mcOn(s)) return false;
      s = settle(press(s.doc, on, true));
      if (!mcOn(s)) return false;
      s = settle(press(s.doc, on, false));
      if (!mcOn(s) || !lit(s.result, s.doc, "pilotLamp")) return false; // 자기유지 + 운전 표시
      const stopped = settle(press(s.doc, off, true));
      if (mcOn(stopped)) return false;
      const ems = settle(patch(s.doc, (c) => (c.type === "emergencyStop" ? { pressed: true } : null)));
      return !mcOn(ems);
    },
  },
  {
    id: "interlock",
    title: "인터록: 두 MC 동시 투입 금지",
    exam: "전기기능사 실기 · 인터록(정역 운전 기본)",
    brief: "MC1과 MC2를 각각 기동 버튼으로 자기유지시키되, 한쪽이 붙어 있으면 다른 쪽은 절대 붙지 않게 만드세요.",
    spec: [
      "24V, 공통 정지 PB0(b), 기동 PB1·PB2(a), MC1·MC2",
      "각 MC 13-14로 자기유지, 코일 앞에 상대 MC의 21-22(b접점) 직렬",
      "운전 표시등 2개 (24V형)",
    ],
    point: "인터록 = 상대 접촉기의 b접점을 내 코일 회로에 직렬로. 정·역 운전에서 두 MC가 동시에 붙으면 전원 단락이 되기 때문이에요.",
    drawing: () =>
      doc(
        [
          part("battery", "BT1", 2, 21, { voltage: 24 }),
          part("pushButton", "PB0", 6, 3, { nc: true }),
          part("pushButton", "PB1", 14, 3),
          part("pushButton", "PB2", 14, 14),
          part("contactor", "MC1", 24, 1),
          part("contactor", "MC2", 24, 12),
          part("pilotLamp", "PL1", 38, 4, { color: "green", ratedV: 24 }),
          part("pilotLamp", "PL2", 38, 15, { color: "yellow", ratedV: 24 }),
        ],
        wires(
          "BT1:+ PB0:1",
          "PB0:2 PB1:1",
          "PB0:2 PB2:1",
          "PB1:2 MC2:21",
          "MC2:22 MC1:A1",
          "MC1:A2 BT1:-",
          "PB0:2 MC1:13",
          "MC1:14 PB1:2",
          "PB2:2 MC1:21",
          "MC1:22 MC2:A1",
          "MC2:A2 BT1:-",
          "PB0:2 MC2:13",
          "MC2:14 PB2:2",
          "PL1:1 MC1:A1",
          "PL1:2 BT1:-",
          "PL2:1 MC2:A1",
          "PL2:2 BT1:-",
        ),
      ),
    check: (d) => {
      const mcs = ofType(d, "contactor");
      const startButtons = buttons(d, false);
      const off = buttons(d, true).map((c) => c.id);
      if (mcs.length < 2 || startButtons.length < 2 || off.length === 0) return false;
      // 각 기동 버튼이 어느 MC를 붙이는지 찾는다
      const reset = settle(patch(press(press(d, startButtons.map((b) => b.id), false), off, false), (c) => (c.type === "contactor" ? { energized: false } : null)));
      if (mcOn(reset)) return false;
      const target = (pb: string) => {
        const s = settle(press(reset.doc, [pb], true));
        const on = mcs.filter((m) => s.result.components[m.id]?.energized);
        return on.length === 1 ? on[0].id : null;
      };
      const [a, b] = startButtons;
      const mcA = target(a.id);
      const mcB = target(b.id);
      if (!mcA || !mcB || mcA === mcB) return false;
      // A를 기동해 자기유지한 뒤 B를 눌러도 B 쪽 MC는 붙지 않아야 한다
      let s = settle(press(reset.doc, [a.id], true));
      s = settle(press(s.doc, [a.id], false));
      if (!mcOn(s, mcA)) return false;
      s = settle(press(s.doc, [b.id], true));
      if (mcOn(s, mcB) || !mcOn(s, mcA)) return false;
      s = settle(press(press(s.doc, [b.id], false), off, true));
      return !mcOn(s);
    },
  },
  ...SMART_LOCK_STEPS.map((stage): Project => ({
    id: stage.id,
    title: stage.title,
    exam: `아두이노 실습 · 스마트 도어락 (${stage.step}/5단계)`,
    brief: stage.goal,
    spec: [...stage.pinSummary, `추가 부품: ${stage.addedParts.join(", ")}`],
    point: stage.checkpoint,
    drawing: () => stage.build("locked"),
    check: (d) => {
      if (ofType(d, "arduinoUno").length === 0) return false;
      const lockedRes = simulate(patch(d, (c) => (c.type === "arduinoUno" ? { powerOn: true, lockState: "locked" } : null)));
      const unlockedRes = simulate(patch(d, (c) => (c.type === "arduinoUno" ? { powerOn: true, lockState: "unlocked" } : null)));
      const noErrors = (r: SimulationResult) => !r.diagnostics.some((x) => x.level === "error");
      if (!noErrors(lockedRes) || !noErrors(unlockedRes)) return false;
      if (stage.step >= 1) {
        const leds = ofType(d, "led");
        const hasRedLocked = leds.some((l) => l.type === "led" && l.properties.color === "red" && (lockedRes.components[l.id]?.brightness ?? 0) > 0.2);
        const hasGreenUnlocked = leds.some((l) => l.type === "led" && l.properties.color === "green" && (unlockedRes.components[l.id]?.brightness ?? 0) > 0.2);
        const hasBuzzer = ofType(d, "buzzer").some((b) => unlockedRes.components[b.id]?.sounding);
        if (!hasRedLocked || !hasGreenUnlocked || !hasBuzzer) return false;
      }
      if (stage.step >= 2 && !ofType(d, "servo").some((s) => unlockedRes.components[s.id]?.powered)) return false;
      if (stage.step >= 3 && !ofType(d, "lcd1602").some((l) => unlockedRes.components[l.id]?.powered)) return false;
      if (stage.step >= 4 && !ofType(d, "mfrc522").some((r) => unlockedRes.components[r.id]?.powered)) return false;
      if (stage.step >= 5 && ofType(d, "keypad4x4").length === 0) return false;
      return true;
    },
  })),
);

export const projectById = (id: string) => PROJECTS.find((p) => p.id === id);
