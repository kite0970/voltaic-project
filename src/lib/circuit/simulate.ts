import {
  ALARM,
  BREAKER_R,
  CONTACTOR,
  THR_TRIP,
  AMMETER_R,
  BATTERY,
  PILOT,
  RELAY,
  DIODE,
  LAMP,
  LAMP_R,
  VOLTMETER_R,
  BUZZER,
  CATALOG,
  CDS_RATED_W,
  FUSE_R,
  LED_DIM_A,
  LED_MAX_A,
  LED_RECOMMENDED_A,
  LED_SERIES_R,
  LED_VF,
  MOTOR,
  POT_MIN_R,
  POT_RATED_W,
  RESISTOR_RATED_W,
  SERVO,
  SWITCH_ON_R,
  cdsResistance,
} from "./catalog";
import { type Element, type MnaSolution, SingularCircuitError, solveMna } from "./mna";
import { computeNets, terminalKey } from "./nets";
import type { AnyComponent, Wire } from "./types";

/** 열린 스위치·꺼진 LED·용단된 퓨즈의 등가 저항 */
const OPEN_R = 1e9;
/** 이보다 작은 배터리 전류는 "전류 없음"으로 본다 */
const NO_CURRENT_A = 1e-6;
const MAX_ITERATIONS = 30;
/** 이상적인 배터리의 내부 저항 (0이면 단락 시 행렬이 특이해진다) */
const IDEAL_R = 1e-6;
/** 고장 부품의 저항. 개방 고장은 꺼진 LED 등(OPEN_R)보다 훨씬 커서, 측정하면 전원 전압이 거의 다 걸린다 */
const FAULT_SHORT_R = 0.01;
const FAULT_OPEN_R = 1e12;

export type DiagnosticLevel = "error" | "warning" | "info";

export interface Diagnostic {
  level: DiagnosticLevel;
  code:
    | "no-power"
    | "unconnected"
    | "short-circuit"
    | "open-circuit"
    | "circuit-off"
    | "singular"
    | "no-convergence"
    | "led-overcurrent"
    | "led-burnout"
    | "led-reversed"
    | "led-dim"
    | "over-power"
    | "motor-overvoltage"
    | "servo-voltage"
    | "buzzer-reversed"
    | "buzzer-overvoltage"
    | "battery-overload"
    | "fuse-blown"
    | "lamp-overvoltage"
    | "diode-reversed"
    | "diode-overcurrent"
    | "relay-coil"
    | "lamp-overvoltage-12v"
    | "breaker-trip"
    | "capacitor-reversed"
    | "rfid-overvoltage";
  message: string;
  componentIds: string[];
}

export interface ComponentResult {
  /** 부품을 통과하는 전류 (A). 배터리는 공급 전류 */
  current: number;
  /** 주 단자 사이 전압 (V) */
  voltage: number;
  /** 소비 전력 (W). 배터리는 외부로 공급하는 전력 */
  power: number;
  /** 단자별로 부품 안으로 흘러 들어가는 전류 (A). 전류 흐름 애니메이션용 */
  inflow: Record<string, number>;
  /** LED 밝기 (권장 전류 대비 비율, 1 = 20mA). 꼬마전구는 정격 전력 대비 비율 */
  brightness?: number;
  /** 모터 회전 속도 (정격 최대 전압 대비 비율) */
  speed?: number;
  /** 부저가 소리를 내는지 */
  sounding?: boolean;
  /** 서보에 동작 가능한 전원이 들어왔는지 */
  powered?: boolean;
  /** 이번 계산 결과 퓨즈가 끊어진 상태인지 */
  blown?: boolean;
  /** 릴레이 코일이 붙었는지 */
  energized?: boolean;
}

export interface SimulationResult {
  status: "ok" | DiagnosticLevel;
  diagnostics: Diagnostic[];
  components: Record<string, ComponentResult>;
  /** 하단 진단 바 수치 */
  summary: { voltage: number; current: number; resistance: number; power: number };
  /** 이번 계산에서 새로 끊어진 퓨즈 (에디터가 properties.blown 에 반영) */
  newlyBlownFuses: string[];
  /** 저장된 상태와 달라진 릴레이 (에디터가 properties.energized 에 반영해 자기유지를 만든다) */
  relayChanges: { id: string; energized: boolean }[];
  /** 단자별 전위 ("BT1:+" → V, 첫 배터리 − 기준). 테스터기용 */
  nodeVoltages: Record<string, number>;
}

interface CircuitInput {
  components: AnyComponent[];
  wires: Wire[];
}

export interface SimulateOptions {
  /** 내부 저항 없는 이상적인 배터리 (왕초보용: 3V면 정확히 3V) */
  idealBattery?: boolean;
}

type Measurement = Omit<ComponentResult, "brightness" | "speed" | "sounding" | "powered" | "blown">;
type Probe = (sol: MnaSolution) => Measurement;

export function simulate({ components, wires }: CircuitInput, options: SimulateOptions = {}): SimulationResult {
  const diagnostics: Diagnostic[] = [];
  const nets = computeNets(wires);

  for (const c of components) {
    const spec = CATALOG[c.type];
    const missing = spec.terminals.filter((t) => !spec.optionalTerminals?.includes(t) && !nets.has(terminalKey(c.id, t)));
    if (missing.length > 0) {
      diagnostics.push({
        level: "error",
        code: "unconnected",
        message: `❌ 오류: 회로 단선 또는 미연결 부위 존재 (${c.id} ${missing.join(", ")} 단자)`,
        componentIds: [c.id],
      });
    }
  }

  const batteries = components.filter((c) => c.type === "battery");
  const arduinos = components.filter((c) => c.type === "arduinoUno");
  if (batteries.length === 0 && arduinos.length === 0) {
    if (components.length > 0) {
      diagnostics.push({
        level: "error",
        code: "no-power",
        message: "❌ 오류: 전원이 없습니다 (배터리 또는 아두이노를 배치하세요)",
        componentIds: [],
      });
    }
    return finish(diagnostics, {}, emptySummary(), [], [], {});
  }

  // 넷 → 노드 번호. 첫 배터리 (-) 또는 첫 아두이노 GND가 접지(0)
  const nodeIds = new Map<string, number>();
  if (batteries.length > 0) {
    nodeIds.set(netOf(nets, batteries[0].id, "-"), 0);
  } else {
    nodeIds.set(netOf(nets, arduinos[0].id, "GND"), 0);
  }
  let nextNode = 1;
  const node = (componentId: string, terminal: string) => {
    const key = netOf(nets, componentId, terminal);
    let id = nodeIds.get(key);
    if (id === undefined) {
      id = nextNode++;
      nodeIds.set(key, id);
    }
    return id;
  };
  for (const c of components) for (const t of CATALOG[c.type].terminals) node(c.id, t);
  const baseNodeCount = nextNode;

  /** LED·부저처럼 한 방향으로만 전류가 흐르는 소자의 도통 상태 */
  const conducting = new Map<string, boolean>();
  const fuseBlown = new Map<string, boolean>();
  /** 릴레이·타이머 코일 여자 상태 (저장된 상태에서 시작) */
  const energized = new Map<string, boolean>();
  for (const c of components) {
    if (c.type === "led" || c.type === "buzzer" || c.type === "diode") conducting.set(c.id, false);
    if (c.type === "fuse") fuseBlown.set(c.id, c.properties.blown);
    if (c.type === "breaker" || c.type === "thermalRelay") fuseBlown.set(c.id, c.properties.tripped);
    if (c.type === "relay" || c.type === "contactor") energized.set(c.id, c.properties.energized);
    if (c.type === "timer") energized.set(c.id, false);
  }
  const ideal = !!options.idealBattery;

  let sol: MnaSolution | null = null;
  let probes = new Map<string, Probe>();
  let converged = false;

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const built = buildElements(components, node, baseNodeCount, conducting, fuseBlown, energized, ideal);
    probes = built.probes;
    try {
      sol = solveMna(built.nodeCount, built.elements);
    } catch (e) {
      if (!(e instanceof SingularCircuitError)) throw e;
      diagnostics.push({ level: "error", code: "singular", message: `❌ 오류: ${e.message}`, componentIds: [] });
      return finish(diagnostics, {}, emptySummary(), [], [], {});
    }

    let changed = false;
    for (const c of components) {
      if (c.type === "led" || c.type === "buzzer" || c.type === "diode") {
        const { current, voltage } = probes.get(c.id)!(sol);
        const threshold = c.type === "led" ? LED_VF[c.properties.color] : c.type === "diode" ? DIODE.vf : 0;
        const on = conducting.get(c.id)!;
        if (!on && voltage > threshold) {
          conducting.set(c.id, true);
          changed = true;
        } else if (on && current < 0) {
          conducting.set(c.id, false);
          changed = true;
        }
      } else if (c.type === "relay" || c.type === "timer" || c.type === "contactor") {
        const coilV = Math.abs(probes.get(`${c.id}:coil`)!(sol).voltage);
        const on = energized.get(c.id)!;
        const coil = c.type === "contactor" ? CONTACTOR : RELAY;
        if (!on && coilV >= coil.pickupV) {
          energized.set(c.id, true);
          changed = true;
        } else if (on && coilV < coil.dropoutV) {
          energized.set(c.id, false);
          changed = true;
        }
      } else if ((c.type === "breaker" || c.type === "thermalRelay") && !fuseBlown.get(c.id)) {
        const limit = c.type === "breaker" ? c.properties.rating : c.properties.setting * THR_TRIP;
        if (Math.abs(probes.get(c.id)!(sol).current) > limit) {
          fuseBlown.set(c.id, true);
          changed = true;
        }
      } else if (c.type === "fuse" && !fuseBlown.get(c.id)) {
        if (Math.abs(probes.get(c.id)!(sol).current) > c.properties.rating) {
          fuseBlown.set(c.id, true);
          changed = true;
        }
      }
    }
    if (!changed) {
      converged = true;
      break;
    }
  }

  if (!converged) {
    diagnostics.push({
      level: "warning",
      code: "no-convergence",
      message: "⚠️ 주의: 계산이 수렴하지 않았습니다 (LED 배치를 확인하세요)",
      componentIds: components.filter((c) => c.type === "led").map((c) => c.id),
    });
  }

  const results: Record<string, ComponentResult> = {};
  for (const c of components) {
    const r: ComponentResult = probes.get(c.id)!(sol!);
    switch (c.type) {
      case "led":
        r.brightness = conducting.get(c.id) ? Math.max(0, r.current) / LED_RECOMMENDED_A : 0;
        break;
      case "lamp":
        r.brightness = Math.abs(r.power) / (LAMP.ratedV * LAMP.ratedA);
        break;
      case "dcMotor":
        r.speed = Math.min(1, Math.max(0, Math.abs(r.voltage) / MOTOR.ratedMaxV));
        break;
      case "buzzer":
        r.sounding = conducting.get(c.id)! && r.voltage >= BUZZER.minV;
        break;
      case "servo":
        r.powered = r.voltage >= SERVO.minV * 0.8;
        break;
      case "fuse":
        r.blown = fuseBlown.get(c.id);
        break;
      case "pilotLamp":
        r.brightness = Math.abs(r.power) / ((c.properties.ratedV ?? PILOT.ratedV) * PILOT.ratedA);
        break;
      case "alarm":
        r.sounding = r.voltage >= ALARM.minV;
        break;
      case "relay":
      case "contactor":
        r.energized = energized.get(c.id);
        break;
      case "breaker":
      case "thermalRelay":
        r.blown = fuseBlown.get(c.id);
        break;
      case "timer":
        r.powered = energized.get(c.id);
        break;
      case "arduinoUno":
        r.powered = c.properties.powerOn;
        break;
      case "mfrc522":
        r.powered = r.voltage >= 2.8 && r.voltage <= 3.7;
        break;
      case "lcd1602":
        r.powered = r.voltage >= 4.2 && r.voltage <= 5.6;
        break;
      case "keypad4x4":
        r.powered = arduinos.some((a) => a.properties.powerOn);
        break;
    }
    results[c.id] = r;
  }

  const relayChanges = components
    .filter((c) => (c.type === "relay" || c.type === "contactor") && c.properties.energized !== energized.get(c.id))
    .map((c) => ({ id: c.id, energized: energized.get(c.id)! }));

  const nodeVoltages: Record<string, number> = {};
  for (const c of components) for (const t of CATALOG[c.type].terminals) nodeVoltages[terminalKey(c.id, t)] = sol!.v[node(c.id, t)];

  const newlyBlownFuses = components
    .filter(
      (c) =>
        fuseBlown.get(c.id) &&
        ((c.type === "fuse" && !c.properties.blown) || ((c.type === "breaker" || c.type === "thermalRelay") && !c.properties.tripped)),
    )
    .map((c) => c.id);

  diagnose(components, results, diagnostics);

  let voltage = 0;
  let current = 0;
  let power = 0;
  for (const b of batteries) {
    const r = results[b.id];
    voltage = Math.max(voltage, r.voltage);
    current += r.current;
    power += r.power;
  }
  for (const a of arduinos) {
    const r = results[a.id];
    voltage = Math.max(voltage, r.voltage);
    current += r.current;
    power += r.power;
  }
  const resistance = current > NO_CURRENT_A ? voltage / current : Infinity;

  return finish(diagnostics, results, { voltage, current, resistance, power }, newlyBlownFuses, relayChanges, nodeVoltages);
}

function netOf(nets: Map<string, string>, componentId: string, terminal: string) {
  const key = terminalKey(componentId, terminal);
  // 배선이 없는 단자는 자기 자신만의 넷
  return nets.get(key) ?? key;
}

function buildElements(
  components: AnyComponent[],
  node: (componentId: string, terminal: string) => number,
  baseNodeCount: number,
  conducting: Map<string, boolean>,
  fuseBlown: Map<string, boolean>,
  energized: Map<string, boolean>,
  ideal: boolean,
) {
  const elements: Element[] = [];
  const probes = new Map<string, Probe>();
  let nodeCount = baseNodeCount;
  const internalNode = () => nodeCount++;

  /** 부품의 두 단자 사이에 저항을 넣고, 그 저항을 측정하는 probe를 돌려준다 */
  const resistor = (id: string, ta: string, tb: string, ohms: number): Probe => {
    const a = node(id, ta);
    const b = node(id, tb);
    elements.push({ kind: "R", a, b, ohms });
    return (sol) => {
      const voltage = sol.v[a] - sol.v[b];
      const current = voltage / ohms;
      return { current, voltage, power: voltage * current, inflow: { [ta]: current, [tb]: -current } };
    };
  };

  for (const c of components) {
    const terms = CATALOG[c.type].terminals;
    if (c.fault && terms.length === 2 && c.type !== "battery") {
      // 숨은 고장: 끊어졌거나(개방) 붙어 버린(단락) 부품
      probes.set(c.id, resistor(c.id, terms[0], terms[1], c.fault === "open" ? FAULT_OPEN_R : FAULT_SHORT_R));
      continue;
    }
    switch (c.type) {
      case "battery": {
        const plus = node(c.id, "+");
        const minus = node(c.id, "-");
        const inner = internalNode();
        const internalR = ideal ? IDEAL_R : BATTERY[c.properties.voltage].internalR;
        elements.push({ kind: "V", pos: inner, neg: minus, volts: c.properties.voltage });
        elements.push({ kind: "R", a: inner, b: plus, ohms: internalR });
        probes.set(c.id, (sol) => {
          const current = (sol.v[inner] - sol.v[plus]) / internalR;
          const voltage = sol.v[plus] - sol.v[minus];
          return { current, voltage, power: voltage * current, inflow: { "+": -current, "-": current } };
        });
        break;
      }
      case "resistor":
        probes.set(c.id, resistor(c.id, "1", "2", c.properties.resistance));
        break;
      case "pushButton":
      case "slideSwitch":
      case "toggleSwitch": {
        const closed = c.type === "pushButton" ? c.properties.pressed !== !!c.properties.nc : c.properties.on;
        probes.set(c.id, resistor(c.id, "1", "2", closed ? SWITCH_ON_R : OPEN_R));
        break;
      }
      case "cds":
        probes.set(c.id, resistor(c.id, "1", "2", cdsResistance(c.properties.light)));
        break;
      case "potentiometer": {
        const { total, wiper } = c.properties;
        const upper = resistor(c.id, "1", "W", Math.max(POT_MIN_R, total * wiper));
        const lower = resistor(c.id, "W", "3", Math.max(POT_MIN_R, total * (1 - wiper)));
        probes.set(c.id, (sol) => {
          const u = upper(sol);
          const l = lower(sol);
          // 실제로 쓰이는 구간의 전류를 대표값으로 보여준다
          const current = Math.abs(u.current) >= Math.abs(l.current) ? u.current : l.current;
          return {
            current,
            voltage: u.voltage + l.voltage,
            power: u.power + l.power,
            inflow: { "1": u.current, W: l.current - u.current, "3": -l.current },
          };
        });
        break;
      }
      case "fuse":
        probes.set(c.id, resistor(c.id, "1", "2", fuseBlown.get(c.id) ? OPEN_R : FUSE_R));
        break;
      case "led":
      case "diode": {
        if (!conducting.get(c.id)) {
          probes.set(c.id, resistor(c.id, "A", "K", OPEN_R));
          break;
        }
        // 도통 중인 LED·다이오드 = 순방향 전압원 Vf + 직렬 저항
        const [vf, seriesR] = c.type === "led" ? [LED_VF[c.properties.color], LED_SERIES_R] : [DIODE.vf, DIODE.seriesR];
        const anode = node(c.id, "A");
        const cathode = node(c.id, "K");
        const inner = internalNode();
        elements.push({ kind: "R", a: anode, b: inner, ohms: seriesR });
        elements.push({ kind: "V", pos: inner, neg: cathode, volts: vf });
        probes.set(c.id, (sol) => {
          const current = (sol.v[anode] - sol.v[inner]) / seriesR;
          const voltage = sol.v[anode] - sol.v[cathode];
          return { current, voltage, power: voltage * current, inflow: { A: current, K: -current } };
        });
        break;
      }
      case "lamp":
        probes.set(c.id, resistor(c.id, "1", "2", LAMP_R));
        break;
      case "ammeter":
        probes.set(c.id, resistor(c.id, "+", "-", AMMETER_R));
        break;
      case "voltmeter":
        probes.set(c.id, resistor(c.id, "+", "-", VOLTMETER_R));
        break;
      case "selectorSwitch": {
        const p = c.properties.position;
        const one = resistor(c.id, "COM", "1", p === 1 ? SWITCH_ON_R : OPEN_R);
        const two = resistor(c.id, "COM", "2", p === 2 ? SWITCH_ON_R : OPEN_R);
        probes.set(c.id, (sol) => {
          const a = one(sol);
          const b = two(sol);
          const active = p === 1 ? a : b;
          return { ...active, inflow: { COM: a.current + b.current, "1": -a.current, "2": -b.current } };
        });
        break;
      }
      case "relay":
      case "timer": {
        const on = energized.get(c.id)!;
        const coil = resistor(c.id, "A1", "A2", RELAY.coilR);
        probes.set(`${c.id}:coil`, coil);
        // 타이머 접점은 코일에 전원이 있고 설정 시간이 지났을 때만 붙는다
        const closed = c.type === "relay" ? on : on && c.properties.elapsed;
        const no = resistor(c.id, "COM", "NO", closed ? RELAY.contactR : OPEN_R);
        const nc = c.type === "relay" ? resistor(c.id, "COM", "NC", on ? OPEN_R : RELAY.contactR) : null;
        probes.set(c.id, (sol) => {
          const k = coil(sol);
          const a = no(sol);
          const b = nc?.(sol);
          return {
            ...k,
            inflow: { A1: k.current, A2: -k.current, COM: a.current + (b?.current ?? 0), NO: -a.current, NC: -(b?.current ?? 0) },
          };
        });
        break;
      }
      case "pilotLamp":
        probes.set(c.id, resistor(c.id, "1", "2", (c.properties.ratedV ?? PILOT.ratedV) / PILOT.ratedA));
        break;
      case "emergencyStop":
        probes.set(c.id, resistor(c.id, "1", "2", c.properties.pressed ? OPEN_R : SWITCH_ON_R));
        break;
      case "limitSwitch": {
        const a = c.properties.actuated;
        const no = resistor(c.id, "COM", "NO", a ? SWITCH_ON_R : OPEN_R);
        const nc = resistor(c.id, "COM", "NC", a ? OPEN_R : SWITCH_ON_R);
        probes.set(c.id, (sol) => {
          const x = no(sol);
          const y = nc(sol);
          return { ...(a ? x : y), inflow: { COM: x.current + y.current, NO: -x.current, NC: -y.current } };
        });
        break;
      }
      case "breaker":
        probes.set(c.id, resistor(c.id, "1", "2", c.properties.on && !fuseBlown.get(c.id) ? BREAKER_R : OPEN_R));
        break;
      case "capacitor":
        probes.set(c.id, resistor(c.id, "+", "-", OPEN_R));
        break;
      case "thermalRelay": {
        const main = resistor(c.id, "1", "2", BREAKER_R);
        const aux = resistor(c.id, "95", "96", fuseBlown.get(c.id) ? OPEN_R : RELAY.contactR);
        probes.set(c.id, (sol) => {
          const m = main(sol);
          const a = aux(sol);
          return { ...m, inflow: { "1": m.current, "2": -m.current, "95": a.current, "96": -a.current } };
        });
        break;
      }
      case "contactor": {
        const on = energized.get(c.id)!;
        const coil = resistor(c.id, "A1", "A2", CONTACTOR.coilR);
        probes.set(`${c.id}:coil`, coil);
        const main = resistor(c.id, "1", "2", on ? RELAY.contactR : OPEN_R);
        const a = resistor(c.id, "13", "14", on ? RELAY.contactR : OPEN_R);
        const b = resistor(c.id, "21", "22", on ? OPEN_R : RELAY.contactR);
        probes.set(c.id, (sol) => {
          const k = coil(sol);
          const [m, x, y] = [main(sol), a(sol), b(sol)];
          return {
            ...k,
            inflow: {
              A1: k.current,
              A2: -k.current,
              "1": m.current,
              "2": -m.current,
              "13": x.current,
              "14": -x.current,
              "21": y.current,
              "22": -y.current,
            },
          };
        });
        break;
      }
      case "alarm":
        probes.set(c.id, resistor(c.id, "+", "-", ALARM.onR));
        break;
      case "buzzer":
        probes.set(c.id, resistor(c.id, "+", "-", conducting.get(c.id) ? BUZZER.onR : OPEN_R));
        break;
      case "dcMotor":
        probes.set(c.id, resistor(c.id, "+", "-", MOTOR.equivalentR));
        break;
      case "servo":
        // SIG 핀은 전기적으로 모델링하지 않는다 (각도는 인스펙터로 가상 조작, PRD 5장)
        probes.set(c.id, resistor(c.id, "V+", "GND", SERVO.idleR));
        break;
      case "terminalBlock": {
        const contactR = 0.01;
        const pos = resistor(c.id, "IN+", "OUT+", contactR);
        const neg = resistor(c.id, "IN-", "OUT-", contactR);
        const loadOhms = c.properties.loadOhms && c.properties.loadOhms > 0 ? c.properties.loadOhms : OPEN_R;
        const dummyLoad = resistor(c.id, "OUT+", "OUT-", loadOhms);
        const inPlus = node(c.id, "IN+");
        const inMinus = node(c.id, "IN-");
        probes.set(c.id, (sol) => {
          const p = pos(sol);
          const n = neg(sol);
          const l = dummyLoad(sol);
          const voltage = sol.v[inPlus] - sol.v[inMinus];
          const current = Math.abs(p.current) >= Math.abs(n.current) ? p.current : -n.current;
          return {
            current,
            voltage,
            power: Math.abs(voltage * current),
            inflow: {
              "IN+": p.current,
              "OUT+": l.current - p.current,
              "OUT-": -l.current - n.current,
              "IN-": n.current,
            },
          };
        });
        break;
      }
      case "arduinoUno": {
        const gnd = node(c.id, "GND");
        const on = c.properties.powerOn;
        const state = c.properties.lockState;

        const drivePin = (pin: string, volts: number, rOut: number) => {
          const pNode = node(c.id, pin);
          if (!on) {
            elements.push({ kind: "R", a: pNode, b: gnd, ohms: 1e6 });
            return (sol: MnaSolution) => (sol.v[pNode] - sol.v[gnd]) / 1e6;
          }
          const mid = internalNode();
          elements.push({ kind: "V", pos: mid, neg: gnd, volts });
          elements.push({ kind: "R", a: mid, b: pNode, ohms: rOut });
          return (sol: MnaSolution) => (sol.v[mid] - sol.v[pNode]) / rOut; // positive = current flowing OUT of pin
        };

        const out5v = drivePin("5V", 5.0, 0.2);
        const out3v3 = drivePin("3.3V", 3.3, 0.5);
        const outD7 = drivePin("D7", state === "unlocked" ? 5.0 : 0.0, 25); // Green LED
        const outD8 = drivePin("D8", state === "unlocked" ? 0.0 : 5.0, 25); // Red LED
        const outA0 = drivePin("A0", state === "locked" ? 0.0 : 5.0, 25); // Buzzer
        const outD6 = drivePin("D6", state === "unlocked" ? 2.5 : 0.5, 1000); // Servo PWM signal

        // High-impedance references for SPI / I2C / Keypad input pins so nets never float
        const passivePins = ["D13", "D12", "D11", "D10", "D9", "D5", "D4", "D3", "D2", "D0", "A1", "A2", "A3", "A4", "A5"];
        for (const p of passivePins) {
          elements.push({ kind: "R", a: node(c.id, p), b: gnd, ohms: 1e5 });
        }

        const n5v = node(c.id, "5V");
        probes.set(c.id, (sol) => {
          const i5 = out5v(sol);
          const i3 = out3v3(sol);
          const i7 = outD7(sol);
          const i8 = outD8(sol);
          const iA0 = outA0(sol);
          const i6 = outD6(sol);
          const totalOut = Math.max(0, i5) + Math.max(0, i3) + Math.max(0, i7) + Math.max(0, i8) + Math.max(0, iA0) + Math.max(0, i6);
          const v5 = on ? sol.v[n5v] - sol.v[gnd] : 0;
          return {
            current: totalOut,
            voltage: v5,
            power: Math.abs(v5 * totalOut),
            inflow: {
              "5V": -i5,
              "3.3V": -i3,
              D7: -i7,
              D8: -i8,
              A0: -iA0,
              D6: -i6,
              GND: i5 + i3 + i7 + i8 + iA0 + i6,
            },
          };
        });
        break;
      }
      case "mfrc522": {
        const pwr = resistor(c.id, "3.3V", "GND", 130); // ~25mA @ 3.3V
        const gnd = node(c.id, "GND");
        for (const pin of ["SDA", "SCK", "MOSI", "MISO", "IRQ", "RST"]) {
          elements.push({ kind: "R", a: node(c.id, pin), b: gnd, ohms: 1e5 });
        }
        probes.set(c.id, pwr);
        break;
      }
      case "lcd1602": {
        const pwr = resistor(c.id, "VCC", "GND", 250); // ~20mA @ 5V
        const gnd = node(c.id, "GND");
        elements.push({ kind: "R", a: node(c.id, "SDA"), b: gnd, ohms: 1e5 });
        elements.push({ kind: "R", a: node(c.id, "SCL"), b: gnd, ohms: 1e5 });
        probes.set(c.id, pwr);
        break;
      }
      case "keypad4x4": {
        const rows = ["R1", "R2", "R3", "R4"];
        const cols = ["C1", "C2", "C3", "C4"];
        for (let i = 0; i < 4; i++) {
          elements.push({ kind: "R", a: node(c.id, rows[i]), b: node(c.id, cols[i]), ohms: 1e5 });
        }
        probes.set(c.id, () => ({ current: 0, voltage: 0, power: 0, inflow: {} }));
        break;
      }
    }
  }

  return { elements, probes, nodeCount };
}

function diagnose(components: AnyComponent[], results: Record<string, ComponentResult>, out: Diagnostic[]) {
  const push = (level: DiagnosticLevel, code: Diagnostic["code"], message: string, id: string) =>
    out.push({ level, code, message, componentIds: [id] });

  let anyBatteryCurrent = false;
  let anyOpenSwitch = false;

  for (const c of components) {
    const r = results[c.id];
    switch (c.type) {
      case "battery": {
        const { internalR, maxContinuousA } = BATTERY[c.properties.voltage];
        const shortCircuitA = c.properties.voltage / internalR;
        if (r.current > NO_CURRENT_A) anyBatteryCurrent = true;
        if (r.current > shortCircuitA * 0.8) {
          push("error", "short-circuit", "❌ 오류: 단락(쇼트) 감지 — 배터리 과열 위험", c.id);
        } else if (r.current > maxContinuousA) {
          push("warning", "battery-overload", `⚠️ 주의: 배터리 과부하 (${fmtA(r.current)} > ${fmtA(maxContinuousA)})`, c.id);
        }
        break;
      }
      case "pushButton":
        if (c.properties.pressed === !!c.properties.nc) anyOpenSwitch = true;
        break;
      case "slideSwitch":
      case "toggleSwitch":
        if (!c.properties.on) anyOpenSwitch = true;
        break;
      case "selectorSwitch":
        anyOpenSwitch = true;
        break;
      case "relay":
      case "timer":
        // 접점이 회로를 여닫으므로 전류가 없어도 단선으로 보지 않는다
        anyOpenSwitch = true;
        if (Math.abs(r.voltage) > RELAY.maxV) {
          push("warning", "relay-coil", `⚠️ 주의: ${c.id} 코일 과전압 (${Math.abs(r.voltage).toFixed(1)}V, 정격 12V)`, c.id);
        } else if (Math.abs(r.voltage) > 1 && Math.abs(r.voltage) < RELAY.pickupV) {
          push("warning", "relay-coil", `⚠️ 주의: ${c.id} 코일 전압 부족 (${Math.abs(r.voltage).toFixed(1)}V, 7V 이상 필요)`, c.id);
        }
        break;
      case "pilotLamp": {
        const rated = c.properties.ratedV ?? PILOT.ratedV;
        if (Math.abs(r.voltage) > rated * PILOT.maxFactor) {
          push("warning", "lamp-overvoltage-12v", `⚠️ 주의: 표시등 과전압 (${Math.abs(r.voltage).toFixed(1)}V, 정격 ${rated}V)`, c.id);
        }
        break;
      }
      case "emergencyStop":
        if (c.properties.pressed) anyOpenSwitch = true;
        break;
      case "limitSwitch":
        anyOpenSwitch = true;
        break;
      case "breaker":
        if (!c.properties.on) anyOpenSwitch = true;
        if (r.blown) {
          anyOpenSwitch = true;
          push("warning", "breaker-trip", `⚠️ 주의: ${c.id} 트립 — 과전류 원인 제거 후 레버를 올리세요`, c.id);
        }
        break;
      case "thermalRelay":
        if (r.blown) {
          anyOpenSwitch = true;
          push("warning", "breaker-trip", `⚠️ 주의: ${c.id} 과부하 트립 — 리셋하세요`, c.id);
        }
        break;
      case "capacitor":
        if (r.voltage < -0.5) push("warning", "capacitor-reversed", `⚠️ 주의: ${c.id} 극성 반대 — 전해 콘덴서가 터질 수 있어요`, c.id);
        break;
      case "contactor":
        anyOpenSwitch = true;
        if (Math.abs(r.voltage) > CONTACTOR.maxV) {
          push("warning", "relay-coil", `⚠️ 주의: ${c.id} 코일 과전압 (${Math.abs(r.voltage).toFixed(1)}V, 정격 24V)`, c.id);
        } else if (Math.abs(r.voltage) > 1 && Math.abs(r.voltage) < CONTACTOR.pickupV) {
          push("warning", "relay-coil", `⚠️ 주의: ${c.id} 코일 전압 부족 (${Math.abs(r.voltage).toFixed(1)}V, DC 24V 코일)`, c.id);
        }
        break;
      case "alarm":
        if (r.voltage > ALARM.maxV) {
          push("warning", "lamp-overvoltage-12v", `⚠️ 주의: 경보기 과전압 (${r.voltage.toFixed(1)}V, 정격 12V)`, c.id);
        }
        break;
      case "fuse":
        if (r.blown) {
          anyOpenSwitch = true;
          push("warning", "fuse-blown", "⚠️ 주의: 퓨즈 용단 — 원인 해결 후 리셋하세요", c.id);
        }
        break;
      case "led":
        if (r.current > LED_MAX_A) {
          push("warning", "led-burnout", `⚠️ 주의: LED 파손 위험 (${fmtA(r.current)}, 최대 30mA) — 저항을 추가하세요`, c.id);
        } else if (r.current > LED_RECOMMENDED_A) {
          push("warning", "led-overcurrent", `⚠️ 주의: 과전류 위험 (LED ${fmtA(r.current)}, 권장 20mA 이하)`, c.id);
        } else if (r.voltage < -0.5) {
          push("warning", "led-reversed", "⚠️ 주의: LED 방향이 반대입니다 (A가 + 쪽을 향해야 해요)", c.id);
        } else if (r.brightness! > 0 && r.current < LED_DIM_A) {
          push("info", "led-dim", `LED가 아주 어두워요 (${fmtA(r.current)}, 2mA 미만) — 저항을 낮춰 보세요`, c.id);
        }
        break;
      case "resistor": {
        const rated = c.properties.ratedW ?? RESISTOR_RATED_W;
        if (r.power > rated) {
          push("warning", "over-power", `⚠️ 주의: 저항 발열 위험 (${r.power.toFixed(2)}W > ${rated}W)`, c.id);
        }
        break;
      }
      case "potentiometer":
        if (r.power > POT_RATED_W) {
          push("warning", "over-power", `⚠️ 주의: 가변저항 발열 위험 (${r.power.toFixed(2)}W > 0.25W)`, c.id);
        }
        break;
      case "cds":
        if (r.power > CDS_RATED_W) {
          push("warning", "over-power", `⚠️ 주의: CDS 발열 위험 (${r.power.toFixed(2)}W > 0.1W)`, c.id);
        }
        break;
      case "dcMotor":
        if (Math.abs(r.voltage) > MOTOR.ratedMaxV * MOTOR.overVoltageFactor) {
          push("warning", "motor-overvoltage", `⚠️ 주의: 모터 과전압 (${Math.abs(r.voltage).toFixed(1)}V, 정격 3~6V)`, c.id);
        }
        break;
      case "buzzer":
        if (r.voltage < -0.5) {
          push("warning", "buzzer-reversed", "⚠️ 주의: 부저 방향이 반대입니다 (+ 를 + 쪽으로)", c.id);
        } else if (r.voltage > BUZZER.maxV) {
          push("warning", "buzzer-overvoltage", `⚠️ 주의: 부저 과전압 (${r.voltage.toFixed(1)}V)`, c.id);
        }
        break;
      case "lamp":
        if (Math.abs(r.voltage) > LAMP.ratedV * LAMP.burnFactor) {
          push(
            "warning",
            "lamp-overvoltage",
            `⚠️ 주의: 꼬마전구 과전압 (${Math.abs(r.voltage).toFixed(1)}V, 정격 2.5V) — 필라멘트가 끊어질 수 있어요`,
            c.id,
          );
        }
        break;
      case "diode":
        if (r.current > DIODE.maxA) {
          push("warning", "diode-overcurrent", `⚠️ 주의: 다이오드 과전류 (${fmtA(r.current)}, 최대 1A)`, c.id);
        } else if (r.voltage < -0.5) {
          // 역방향으로 막힌 다이오드는 스위치가 꺼진 것과 같다
          anyOpenSwitch = true;
          push("warning", "diode-reversed", "⚠️ 주의: 다이오드가 전기를 막고 있어요 (A → K 방향으로만 흘러요)", c.id);
        }
        break;
      case "servo":
        if (r.voltage > 0.5 && (r.voltage < SERVO.minV || r.voltage > SERVO.maxV)) {
          push("warning", "servo-voltage", `⚠️ 주의: 서보 전압 범위 이탈 (${r.voltage.toFixed(1)}V, 정격 4.8~6V)`, c.id);
        }
        break;
      case "arduinoUno":
        if (c.properties.powerOn && r.current > NO_CURRENT_A) anyBatteryCurrent = true;
        if (!c.properties.powerOn) anyOpenSwitch = true;
        break;
      case "mfrc522":
        if (r.voltage > 3.7) {
          push("warning", "rfid-overvoltage", `⚠️ 주의: ${c.id} 과전압 (${r.voltage.toFixed(1)}V, 정격 3.3V) — 반드시 3.3V 핀에 연결하세요`, c.id);
        }
        break;
    }
  }

  const hasStructuralError = out.some((d) => d.code === "unconnected");
  if (!anyBatteryCurrent && !hasStructuralError) {
    if (anyOpenSwitch) {
      out.push({ level: "info", code: "circuit-off", message: "회로가 열려 있어요 (스위치 OFF 또는 퓨즈 용단)", componentIds: [] });
    } else {
      out.push({ level: "error", code: "open-circuit", message: "❌ 오류: 회로 단선 또는 미연결 부위 존재", componentIds: [] });
    }
  }
}

const LEVEL_RANK: Record<DiagnosticLevel, number> = { info: 1, warning: 2, error: 3 };

function finish(
  diagnostics: Diagnostic[],
  components: Record<string, ComponentResult>,
  summary: SimulationResult["summary"],
  newlyBlownFuses: string[],
  relayChanges: SimulationResult["relayChanges"],
  nodeVoltages: Record<string, number>,
): SimulationResult {
  // 같은 등급이면 배터리 과부하처럼 "결과"인 진단보다 원인 부품의 진단을 먼저 보여준다
  const rank = (d: Diagnostic) => LEVEL_RANK[d.level] * 10 - (d.code === "battery-overload" ? 1 : 0);
  diagnostics.sort((a, b) => rank(b) - rank(a));
  const status = diagnostics[0]?.level ?? "ok";
  return { status, diagnostics, components, summary, newlyBlownFuses, relayChanges, nodeVoltages };
}

function emptySummary() {
  return { voltage: 0, current: 0, resistance: Infinity, power: 0 };
}

export function fmtA(a: number) {
  const abs = Math.abs(a);
  if (abs >= 1) return `${a.toFixed(2)}A`;
  return `${(a * 1000).toFixed(1)}mA`;
}
