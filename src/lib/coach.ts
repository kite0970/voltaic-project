import { suggestLedResistor } from "./circuit/advice";
import { CATALOG } from "./circuit/catalog";
import { computeNets, terminalKey } from "./circuit/nets";
import type { SimulationResult } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, TerminalRef } from "./circuit/types";

/**
 * 자유 만들기 가이드. 현재 회로를 보고 "지금 해야 할 한 가지"를 단계로 알려준다.
 * 정답 회로를 강요하지 않고, 배터리 + → (보호·제어 부품) → 출력 부품 → 배터리 − 의 기본 고리를 기준으로 안내한다.
 */

export const COACH_STEPS = ["전원 놓기", "부품 고르기", "+ 쪽 연결", "− 쪽 연결", "확인하기"] as const;

export type CoachAction =
  | { kind: "add"; type: ComponentType; props?: Partial<PartProperties[ComponentType]>; label: string }
  | { kind: "setProps"; id: string; patch: Record<string, unknown>; label: string }
  | { kind: "protect"; ledId: string; ohms: number; label: string }
  | { kind: "insert"; id: string; wireId: string; label: string }
  | { kind: "flip"; id: string; label: string };

export interface CoachState {
  /** COACH_STEPS 인덱스 */
  step: number;
  title: string;
  body: string;
  tone: "todo" | "problem" | "success";
  /** 회로판에서 클릭 순서대로 강조할 단자 ("BT1:+") */
  terminals: string[];
  /** 부품 상자에서 강조할 부품 */
  palette: ComponentType[];
  action?: CoachAction;
  /** 회색 점선으로 미리 보여줄 "앞으로 이을 연결" (단자 키 쌍) */
  ghostWires?: [string, string][];
  /** 끊어야 할 전선 (끼워 넣기 안내) */
  cutWire?: string;
}

const LOADS: ComponentType[] = ["lamp", "led", "dcMotor", "buzzer", "servo", "pilotLamp", "alarm"];
/** 고리에 끼워 넣는 순서 */
const SERIES_ORDER: ComponentType[] = ["breaker", "fuse", "diode", "slideSwitch", "toggleSwitch", "pushButton", "ammeter", "resistor", "potentiometer", "cds"];
/** 전류가 들어가는 단자 / 나오는 단자 */
const IO: Record<ComponentType, [string, string]> = {
  battery: ["+", "-"],
  resistor: ["1", "2"],
  pushButton: ["1", "2"],
  slideSwitch: ["1", "2"],
  cds: ["1", "2"],
  potentiometer: ["1", "W"],
  fuse: ["1", "2"],
  led: ["A", "K"],
  dcMotor: ["+", "-"],
  buzzer: ["+", "-"],
  servo: ["V+", "GND"],
  lamp: ["1", "2"],
  diode: ["A", "K"],
  ammeter: ["+", "-"],
  voltmeter: ["+", "-"],
  toggleSwitch: ["1", "2"],
  selectorSwitch: ["COM", "1"],
  relay: ["COM", "NO"],
  timer: ["COM", "NO"],
  pilotLamp: ["1", "2"],
  alarm: ["+", "-"],
  emergencyStop: ["1", "2"],
  limitSwitch: ["COM", "NO"],
  breaker: ["1", "2"],
  capacitor: ["+", "-"],
  contactor: ["1", "2"],
  thermalRelay: ["1", "2"],
  terminalBlock: ["IN+", "OUT+"],
  arduinoUno: ["5V", "GND"],
  mfrc522: ["3.3V", "GND"],
  keypad4x4: ["R1", "C1"],
  lcd1602: ["VCC", "GND"],
};

const TERMINAL_NAMES: Record<string, string> = {
  "+": "+ 단자",
  "-": "− 단자",
  A: "A 단자(긴 다리, +쪽)",
  K: "K 단자(짧은 다리, −쪽)",
  W: "가운데 W 단자",
  "1": "1번 단자",
  "2": "2번 단자",
  "V+": "V+ 단자(빨간 선)",
  GND: "GND 단자(갈색 선)",
  "IN+": "입력 + 단자(IN+)",
  "IN-": "입력 − 단자(IN−)",
  "OUT+": "외부 출력 + 단자(OUT+)",
  "OUT-": "외부 출력 − 단자(OUT−)",
};

export const describe = (k: string) => {
  const [id, t] = k.split(":");
  return `${id}의 ${TERMINAL_NAMES[t] ?? `${t} 단자`}`;
};

export function coach(doc: CircuitDoc, result: SimulationResult, pending: TerminalRef | null): CoachState {
  const { components, wires } = doc;
  const battery = components.find((c) => c.type === "battery");
  const load = components.find((c) => LOADS.includes(c.type));

  if (!battery) {
    return {
      step: 0,
      title: "전원을 놓아요",
      body: "왼쪽 부품 상자에서 DC 배터리를 클릭하거나 회로판으로 끌어오세요. 전기는 배터리 + 에서 나와 − 로 돌아와요.",
      tone: "todo",
      terminals: [],
      palette: ["battery"],
    };
  }

  if (!load) {
    return {
      step: 1,
      title: "움직일 부품을 골라요",
      body: "빛은 꼬마전구나 LED, 회전은 DC 모터, 소리는 피에조 부저, 각도는 서보 모터예요. 하나를 놓아 보세요.",
      tone: "todo",
      terminals: [],
      palette: LOADS,
    };
  }

  const nets = computeNets(wires);
  const netOf = (k: string) => nets.get(k);
  const connected = (c: AnyComponent) => CATALOG[c.type].terminals.some((t) => nets.has(terminalKey(c.id, t)));

  // 부품을 놓은 직후, 연결 전에 알려줘야 할 궁합 (이미 연결했다면 아래 진단 단계에서 '끼워 넣기'로 안내)
  const voltage = battery.properties.voltage as number;
  if (load.type === "led" && !connected(load) && !components.some((c) => c.type === "resistor" || c.type === "potentiometer" || c.type === "cds")) {
    const ohms = suggestLedResistor(voltage, load.properties.color) ?? 100;
    return {
      step: 1,
      title: "LED를 지켜 줄 저항이 필요해요",
      body: `LED를 배터리에 바로 연결하면 전류가 너무 많이 흘러 망가져요. ${voltage}V 배터리에는 ${ohms}Ω 저항이 알맞아요.`,
      tone: "todo",
      terminals: [],
      palette: ["resistor"],
      action: { kind: "add", type: "resistor", props: { resistance: ohms }, label: `${ohms}Ω 저항 놓기` },
    };
  }
  if (load.type === "servo" && voltage !== 6) {
    return {
      step: 1,
      title: "서보에 맞는 전원으로 바꿔요",
      body: `서보 모터는 4.8~6V에서 움직여요. 지금 배터리는 ${voltage}V예요.`,
      tone: "todo",
      terminals: [],
      palette: [],
      action: { kind: "setProps", id: battery.id, patch: { voltage: 6 }, label: "배터리를 6V로 바꾸기" },
    };
  }
  if (load.type === "dcMotor" && voltage > 6) {
    return {
      step: 1,
      title: "모터에 맞는 전원으로 바꿔요",
      body: `DC 모터는 3~6V가 알맞아요. ${voltage}V는 모터를 과열시킬 수 있어요.`,
      tone: "todo",
      terminals: [],
      palette: [],
      action: { kind: "setProps", id: battery.id, patch: { voltage: 6 }, label: "배터리를 6V로 바꾸기" },
    };
  }

  const reversed = result.diagnostics.find((d) => d.code === "led-reversed" || d.code === "buzzer-reversed" || d.code === "diode-reversed");
  if (reversed) {
    const id = reversed.componentIds[0];
    return {
      step: 4,
      title: "방향이 반대예요",
      body: `${id}은(는) 방향이 있는 부품이에요. + 쪽 단자가 배터리 + 쪽을 향해야 해요.`,
      tone: "problem",
      terminals: [],
      palette: [],
      action: { kind: "flip", id, label: "⇄ 방향 뒤집기" },
    };
  }

  const plusKey = terminalKey(battery.id, "+");

  // 이미 동작하는 회로에 새 부품을 추가했다면, 전선을 끊고 끼워 넣어야 한다
  const series = SERIES_ORDER.flatMap((type) => components.filter((c) => c.type === type));
  const loose = series.find((c) => !connected(c));
  const plusWire = wires.find(
    (w) => terminalKey(w.from.component, w.from.terminal) === plusKey || terminalKey(w.to.component, w.to.terminal) === plusKey,
  );
  if (loose && plusWire && connected(load)) {
    return {
      step: 2,
      title: `${loose.id}을(를) 회로에 끼워 넣어요`,
      body: `${CATALOG[loose.type].label}은(는) 전기가 지나가는 길 중간에 들어가야 해요. 버튼을 누르면 배터리 + 바로 다음에 끼워 드릴게요.`,
      tone: "todo",
      terminals: [],
      palette: [],
      action: { kind: "insert", id: loose.id, wireId: plusWire.id, label: `${loose.id} 끼워 넣기` },
      cutWire: plusWire.id,
      ghostWires: (() => {
        const [inT, outT] = IO[loose.type];
        const ends = [plusWire.from, plusWire.to].map((r) => terminalKey(r.component, r.terminal));
        const other = ends[0] === plusKey ? ends[1] : ends[0];
        return [
          [plusKey, terminalKey(loose.id, inT)],
          [terminalKey(loose.id, outT), other],
        ];
      })(),
    };
  }

  // 기본 고리: 배터리 + → 직렬 부품들 → 출력 부품 → 배터리 −
  const working = isWorking(load, result);
  if (!working) {
    const chain = [battery, ...series, load];
    const pairs: { a: string; b: string; step: number }[] = [];
    let prev = plusKey;
    for (const c of chain.slice(1)) {
      const [inT, outT] = IO[c.type];
      pairs.push({ a: prev, b: terminalKey(c.id, inT), step: 2 });
      prev = terminalKey(c.id, outT);
    }
    pairs.push({ a: prev, b: terminalKey(battery.id, "-"), step: 3 });

    const open = pairs.filter(({ a, b }) => !(netOf(a) && netOf(a) === netOf(b)) && !wouldShort(a, b, components, netOf));
    const ghostWires = open.map(({ a, b }) => [a, b] as [string, string]);
    const next = pairs.find(({ a, b }) => !(netOf(a) && netOf(a) === netOf(b)));
    if (next && !wouldShort(next.a, next.b, components, netOf)) {
      const pendingKey = pending ? terminalKey(pending.component, pending.terminal) : null;
      const first = next.step === 2 && next === pairs[0];
      let terminals = [next.a, next.b];
      let body = `${describe(next.a)} → ${describe(next.b)} 순서로 클릭하세요.`;
      if (pendingKey === next.a || pendingKey === next.b) {
        const other = pendingKey === next.a ? next.b : next.a;
        terminals = [other];
        body = `좋아요! 이제 ${describe(other)}를 클릭하면 전선이 이어져요.`;
      } else if (first) {
        body = `전기는 배터리 + 에서 출발해요. ${body}`;
      }
      return {
        step: next.step,
        title: next.step === 2 ? "+ 쪽부터 이어요" : "− 로 돌아오는 길을 이어요",
        body,
        tone: "todo",
        terminals,
        palette: [],
        ghostWires,
      };
    }
  }

  return checkStep(doc, result, load, working);
}

function checkStep(doc: CircuitDoc, result: SimulationResult, load: AnyComponent, working: boolean): CoachState {
  const base = { step: 4, terminals: [] as string[], palette: [] as ComponentType[] };
  const problem = result.diagnostics.find((d) => d.level !== "info");

  if (problem) {
    const id = problem.componentIds[0];
    const target = doc.components.find((c) => c.id === id);
    if (problem.code === "unconnected" && target) {
      const nets = computeNets(doc.wires);
      const spec = CATALOG[target.type];
      const open = spec.terminals.filter((t) => !spec.optionalTerminals?.includes(t) && !nets.has(terminalKey(id, t)));
      return {
        ...base,
        title: `${id}의 단자가 비어 있어요`,
        body: "빛나는 단자를 회로의 알맞은 곳과 이어 주세요. 쓰지 않을 부품이면 선택한 뒤 Delete로 지워도 돼요.",
        tone: "problem",
        terminals: open.map((t) => terminalKey(id, t)),
      };
    }
    let action: CoachAction | undefined;
    if ((problem.code === "led-burnout" || problem.code === "led-overcurrent") && target?.type === "led") {
      const battery = doc.components.find((c) => c.type === "battery");
      const ohms = battery ? suggestLedResistor(battery.properties.voltage as number, target.properties.color) : null;
      if (ohms) action = { kind: "protect", ledId: id, ohms, label: `🛡 ${ohms}Ω 보호 저항 추가` };
    } else if (problem.code === "fuse-blown") {
      action = { kind: "setProps", id, patch: { blown: false }, label: "🔧 퓨즈 교체" };
    }
    return { ...base, title: "확인이 필요해요", body: stripPrefix(problem.message), tone: "problem", action };
  }

  if (!working) {
    const off = doc.components.find((c) => c.type === "slideSwitch" && !c.properties.on);
    if (off) {
      return {
        ...base,
        title: "스위치를 켜 보세요",
        body: "회로는 다 이어졌어요. 스위치가 OFF라 전기가 멈춰 있어요.",
        tone: "todo",
        action: { kind: "setProps", id: off.id, patch: { on: true }, label: `${off.id} 켜기` },
      };
    }
    if (doc.components.some((c) => c.type === "pushButton")) {
      return { ...base, title: "버튼을 눌러 보세요", body: "회로판의 빨간 버튼을 누르고 있는 동안 전기가 흘러요.", tone: "todo" };
    }
    const info = result.diagnostics[0];
    return {
      ...base,
      title: "거의 다 왔어요",
      body: info ? stripPrefix(info.message) : "전기가 흐르지 않아요. 연결을 다시 확인해 보세요.",
      tone: "todo",
    };
  }

  const done: Record<string, string> = {
    lamp: "꼬마전구가 켜졌어요! 배터리 전압을 바꾸면 밝기가 달라져요.",
    pilotLamp: "표시등이 켜졌어요!",
    alarm: "경보기가 울려요!",
    led: "LED가 켜졌어요! 저항값을 바꾸면 밝기가 달라져요.",
    dcMotor: "모터가 돌아가요! 전압을 바꾸면 속도가 달라져요.",
    buzzer: "부저가 울려요!",
    servo: "서보에 전원이 들어왔어요! 오른쪽 카드에서 각도를 바꿔 보세요.",
  };
  const hasSwitch = doc.components.some((c) => c.type === "slideSwitch" || c.type === "toggleSwitch" || c.type === "pushButton");
  const hasPot = doc.components.some((c) => c.type === "potentiometer");
  const next: Pick<CoachState, "body" | "palette"> = !hasSwitch
    ? { body: "다음 도전: 슬라이드 스위치를 놓아 켜고 끄는 회로로 바꿔 보세요.", palette: ["slideSwitch"] }
    : load.type === "led" && !hasPot
      ? { body: "다음 도전: 가변저항을 놓아 밝기를 조절해 보세요.", palette: ["potentiometer"] }
      : { body: "다른 부품을 더해 회로를 키워 보세요.", palette: [] };
  return { ...base, title: "🎉 완성! 회로가 동작해요", body: `${done[load.type]} ${next.body}`, tone: "success", palette: next.palette };
}

function isWorking(load: AnyComponent, result: SimulationResult) {
  const r = result.components[load.id];
  if (!r) return false;
  switch (load.type) {
    case "led":
    case "lamp":
    case "pilotLamp":
      return (r.brightness ?? 0) > 0.05;
    case "alarm":
      return !!r.sounding;
    case "dcMotor":
      return (r.speed ?? 0) > 0.05;
    case "buzzer":
      return !!r.sounding;
    case "servo":
      return !!r.powered;
    default:
      return false;
  }
}

/** a와 b를 이으면 한 부품의 두 단자가 같은 넷이 되어 그 부품을 건너뛰게 되는지 */
function wouldShort(a: string, b: string, components: AnyComponent[], netOf: (k: string) => string | undefined) {
  const na = netOf(a) ?? a;
  const nb = netOf(b) ?? b;
  return components.some((c) => {
    const keys = CATALOG[c.type].terminals.map((t) => terminalKey(c.id, t));
    const nets = keys.map((k) => netOf(k) ?? k);
    return nets.includes(na) && nets.includes(nb) && keys.length === 2;
  });
}

function stripPrefix(message: string) {
  return message.replace(/^(⚠️ 주의|❌ 오류): /, "");
}
