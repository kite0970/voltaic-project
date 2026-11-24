import { suggestLedResistor } from "./circuit/advice";
import {
  ALARM,
  BATTERY,
  PILOT,
  RELAY,
  BUZZER,
  CATALOG,
  CDS_RATED_W,
  DIODE,
  LAMP,
  LED_RECOMMENDED_A,
  LED_VF,
  MOTOR,
  POT_RATED_W,
  RESISTOR_RATED_W,
  SERVO,
} from "./circuit/catalog";
import { computeNets, terminalKey } from "./circuit/nets";
import type { ComponentResult, SimulationResult } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc } from "./circuit/types";
import { fmtOhm } from "./format";

/** 실무용 부품 규격 (구매 목록·부품 상자 설명에 쓴다) */
export function partSpec(c: AnyComponent): string {
  switch (c.type) {
    case "battery":
      return BATTERY[c.properties.voltage].capacityMah === 0
        ? BATTERY[c.properties.voltage].pack
        : `${c.properties.voltage}V · ${BATTERY[c.properties.voltage].pack} · ${BATTERY[c.properties.voltage].capacityMah}mAh`;
    case "resistor": {
      if ((c.properties.ratedW ?? 0.25) >= 1) {
        return `시멘트 저항 ${fmtOhm(c.properties.resistance)} ${c.properties.ratedW}W`;
      }
      const bands = c.properties.bands ?? 4;
      const tol = c.properties.tolerance ?? (bands === 5 ? 1 : 5);
      const film = bands === 5 ? "금속피막" : "탄소피막";
      return `${film} ${fmtOhm(c.properties.resistance)} ±${tol}% (${bands}색띠) 1/4W`;
    }
    case "potentiometer":
      return `B${fmtOhm(c.properties.total).replace("Ω", "")} 선형 가변저항`;
    case "led":
      return `5mm LED ${LED_LABEL[c.properties.color]} · Vf ${LED_VF[c.properties.color]}V · 20mA`;
    case "lamp":
      return `꼬마전구 ${LAMP.ratedV}V ${LAMP.ratedA}A (E10)`;
    case "diode":
      return "1N4007 · 1A 1000V";
    case "fuse":
      return `유리관 퓨즈 ${c.properties.rating}A 5×20mm + 홀더`;
    case "slideSwitch":
      return "SS12D00 슬라이드 스위치";
    case "pushButton":
      return c.properties.nc ? "Ø22 푸시버튼 b접점 (NC, 적색)" : "Ø22 푸시버튼 a접점 (NO, 녹색)";
    case "toggleSwitch":
      return "MTS-102 토글 스위치";
    case "selectorSwitch":
      return "Ø22 2단 셀렉터 스위치";
    case "relay":
      return "DC 12V 릴레이 SPDT (코일 400Ω)";
    case "timer":
      return "ON 딜레이 타이머 12V 0.1~10s";
    case "pilotLamp":
      return `Ø22 LED 표시등 ${c.properties.ratedV ?? 12}V ${{ red: "적색", green: "녹색", yellow: "황색" }[c.properties.color]}`;
    case "alarm":
      return "경광 사이렌 DC 12~24V 100mA";
    case "emergencyStop":
      return "Ø22 비상정지 버튼 (머시룸, 래치, b접점)";
    case "limitSwitch":
      return "롤러 레버형 리미트 스위치 (1a1b)";
    case "breaker":
      return `DC 배선용 차단기 1P ${c.properties.rating}A`;
    case "capacitor":
      return `전해 콘덴서 ${c.properties.capacitance}µF 50V`;
    case "contactor":
      return "전자접촉기 DC 24V 코일 (주접점 1a, 보조 1a1b)";
    case "thermalRelay":
      return `열동형 과부하 계전기 (설정 ${c.properties.setting}A, 95-96 b접점)`;
    case "cds":
      return "GL5528 CDS 5mm";
    case "dcMotor":
      return "130형 DC 모터 3~6V";
    case "buzzer":
      return "능동 부저 12mm 5V";
    case "servo":
      return "SG90 서보 4.8~6V";
    case "ammeter":
      return "멀티미터 전류 측정 (DC A)";
    case "voltmeter":
      return "멀티미터 전압 측정 (DC V)";
    case "terminalBlock":
      return "2P 스크류 터미널 블록 (5.08mm 피치, 300V 10A)";
    case "arduinoUno":
      return "Arduino Uno R3 (ATmega328P, 5V/3.3V, USB)";
    case "mfrc522":
      return "MFRC522 13.56MHz RFID 리더 모듈 (3.3V SPI + 카드)";
    case "keypad4x4":
      return "4×4 멤브레인 매트릭스 키패드 (8핀)";
    case "lcd1602":
      return "16×2 캐릭터 LCD + PCF8574 I2C 백팩 (5V)";
  }
}

const LED_LABEL = { red: "적색", yellow: "황색", green: "녹색", blue: "청색", white: "백색" } as const;

export interface BomRow {
  key: string;
  item: string;
  spec: string;
  refs: string[];
  qty: number;
  /** 참고 단가 (원, 국내 소매 기준 추정) */
  unitPrice: number;
  note?: string;
}

/** 부품별 참고 단가 (원). 국내 부품 쇼핑몰 소매가 기준 대략값이라 견적 전 확인이 필요하다 */
const UNIT_PRICE: Record<string, number> = {
  battery: 1500,
  resistor: 50,
  potentiometer: 800,
  led: 100,
  lamp: 500,
  diode: 100,
  fuse: 600,
  slideSwitch: 300,
  pushButton: 3000,
  toggleSwitch: 1200,
  selectorSwitch: 4500,
  cds: 200,
  dcMotor: 1500,
  buzzer: 700,
  servo: 3500,
  relay: 1500,
  timer: 18000,
  pilotLamp: 3500,
  alarm: 15000,
  emergencyStop: 6500,
  limitSwitch: 5500,
  breaker: 9000,
  capacitor: 150,
  contactor: 22000,
  thermalRelay: 18000,
  terminalBlock: 500,
  arduinoUno: 12000,
  mfrc522: 3500,
  keypad4x4: 2000,
  lcd1602: 4500,
  wire: 100,
};

const priceOf = (c: AnyComponent) => {
  if (c.type === "battery" && c.properties.voltage === 24) return 25000;
  if (c.type === "pushButton" && !c.properties.nc) return 3000;
  if (c.type === "resistor" && (c.properties.ratedW ?? 0.25) >= 1) return 600;
  return UNIT_PRICE[c.type] ?? 0;
};

/** 같은 규격끼리 묶은 구매 목록. 계측기는 제외하고 점퍼선 수를 더한다 */
export function buildBom(doc: CircuitDoc, result: SimulationResult): BomRow[] {
  const rows = new Map<string, BomRow>();
  for (const c of doc.components) {
    if (c.type === "ammeter" || c.type === "voltmeter") continue;
    const spec = partSpec(c);
    const key = `${c.type}|${spec}`;
    const item = c.type === "battery" && BATTERY[c.properties.voltage].capacityMah === 0 ? "DC 전원 장치" : CATALOG[c.type].label;
    const row = rows.get(key) ?? { key, item, spec, refs: [], qty: 0, unitPrice: priceOf(c) };
    row.refs.push(c.id);
    row.qty++;
    const note = partNote(c, result.components[c.id]);
    if (note) row.note = row.note ? `${row.note} / ${note}` : note;
    rows.set(key, row);
  }
  const list = [...rows.values()].sort((a, b) => a.refs[0].localeCompare(b.refs[0], "en", { numeric: true }));
  if (doc.wires.length > 0) {
    list.push({ key: "wire", item: "점퍼 와이어", spec: "22AWG 단선", refs: [], qty: doc.wires.length, unitPrice: UNIT_PRICE.wire });
  }
  return list;
}

/** 실제 동작값으로 본 주의 사항 */
function partNote(c: AnyComponent, r?: ComponentResult): string | undefined {
  if (!r) return;
  if (c.type === "resistor" && Math.abs(r.power) > (c.properties.ratedW ?? RESISTOR_RATED_W) / 2) {
    return `${c.id} 손실 ${(Math.abs(r.power) * 1000).toFixed(0)}mW → 1/2W 이상 권장`;
  }
  if (c.type === "fuse" && Math.abs(r.current) > c.properties.rating * 0.75) return `${c.id} 정격의 75% 초과`;
  return;
}

export const bomTotal = (rows: BomRow[]) => rows.reduce((sum, r) => sum + r.unitPrice * r.qty, 0);

export function bomCsv(rows: BomRow[]): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [
    "품목,규격,수량,부품 번호,참고 단가(원),금액(원),비고",
    ...rows.map((r) =>
      [r.item, r.spec, String(r.qty), r.refs.join(" "), String(r.unitPrice), String(r.unitPrice * r.qty), r.note ?? ""].map(esc).join(","),
    ),
    `합계,,,,,${bomTotal(rows)},참고 단가는 국내 소매 기준 추정치`,
  ].join("\n");
}

export interface RatingUse {
  /** 정격 대비 사용률 (1 = 100%) */
  ratio: number;
  limit: string;
}

/** 부품별 정격 사용률. 계측 패널의 막대에 쓴다 */
export function ratingUse(c: AnyComponent, r: ComponentResult | undefined): RatingUse | null {
  if (!r) return null;
  const I = Math.abs(r.current);
  const V = Math.abs(r.voltage);
  const P = Math.abs(r.power);
  switch (c.type) {
    case "battery":
      return { ratio: I / BATTERY[c.properties.voltage].maxContinuousA, limit: `${BATTERY[c.properties.voltage].maxContinuousA}A` };
    case "resistor": {
      const rated = c.properties.ratedW ?? RESISTOR_RATED_W;
      return { ratio: P / rated, limit: `${rated}W` };
    }
    case "pilotLamp":
      return { ratio: V / (c.properties.ratedV ?? PILOT.ratedV), limit: `${c.properties.ratedV ?? 12}V` };
    case "breaker":
      return { ratio: I / c.properties.rating, limit: `${c.properties.rating}A` };
    case "thermalRelay":
      return { ratio: I / c.properties.setting, limit: `${c.properties.setting}A` };
    case "contactor":
      return { ratio: V / 24, limit: "24V" };
    case "alarm":
      return { ratio: V / ALARM.maxV, limit: "15V" };
    case "relay":
    case "timer":
      return { ratio: V / RELAY.maxV, limit: "14V" };
    case "potentiometer":
      return { ratio: P / POT_RATED_W, limit: "0.25W" };
    case "cds":
      return { ratio: P / CDS_RATED_W, limit: "0.1W" };
    case "led":
      return { ratio: I / LED_RECOMMENDED_A, limit: "20mA" };
    case "lamp":
      return { ratio: V / LAMP.ratedV, limit: `${LAMP.ratedV}V` };
    case "diode":
      return { ratio: I / DIODE.maxA, limit: "1A" };
    case "fuse":
      return { ratio: I / c.properties.rating, limit: `${c.properties.rating}A` };
    case "dcMotor":
      return { ratio: V / MOTOR.ratedMaxV, limit: `${MOTOR.ratedMaxV}V` };
    case "buzzer":
      return { ratio: V / BUZZER.maxV, limit: `${BUZZER.maxV}V` };
    case "servo":
      return { ratio: V / SERVO.maxV, limit: `${SERVO.maxV}V` };
    case "terminalBlock":
      return { ratio: I / 10, limit: "10A" };
    case "arduinoUno":
      return { ratio: I / 0.5, limit: "500mA" };
    case "mfrc522":
      return { ratio: V / 3.6, limit: "3.3V" };
    case "lcd1602":
      return { ratio: V / 5.5, limit: "5V" };
    default:
      return null;
  }
}

export interface ResistorAdvice {
  ledId: string;
  resistorId: string;
  current: number;
  /** 15mA 목표 E12 값 */
  suggested: number;
  actual: number;
  ok: boolean;
}

/**
 * LED마다 바로 앞(A 쪽)에 직렬로 붙은 저항을 찾아, 지금 전원 전압 기준 권장값과 비교한다.
 * 저항과 LED 사이에 다른 부품이 끼어 있거나 같은 넷에 여러 부품이 붙어 있으면 건너뛴다.
 */
export function ledResistorAdvice(doc: CircuitDoc, result: SimulationResult): ResistorAdvice[] {
  const supply = Math.max(0, ...doc.components.map((c) => (c.type === "battery" ? c.properties.voltage : 0)));
  if (supply === 0) return [];
  const nets = computeNets(doc.wires);
  const out: ResistorAdvice[] = [];
  for (const led of doc.components) {
    if (led.type !== "led") continue;
    const net = nets.get(terminalKey(led.id, "A"));
    if (!net) continue;
    const onNet = doc.components.flatMap((c) =>
      CATALOG[c.type].terminals.filter((t) => nets.get(terminalKey(c.id, t)) === net).map(() => c),
    );
    const resistor = onNet.find((c) => c.type === "resistor");
    if (!resistor || resistor.type !== "resistor" || onNet.length !== 2) continue;
    // 다이오드 등 앞단 전압 강하는 무시한 보수적 권장값
    const suggested = suggestLedResistor(supply, led.properties.color);
    if (!suggested) continue;
    const current = result.components[led.id]?.current ?? 0;
    out.push({
      ledId: led.id,
      resistorId: resistor.id,
      current,
      suggested,
      actual: resistor.properties.resistance,
      ok: current >= 0.005 && current <= LED_RECOMMENDED_A,
    });
  }
  return out;
}

/** 배터리 지속 시간 (시간). 전류가 거의 없으면 null */
export function runtimeHours(doc: CircuitDoc, result: SimulationResult): number | null {
  const battery = doc.components.find((c) => c.type === "battery");
  if (!battery || battery.type !== "battery") return null;
  const mA = (result.components[battery.id]?.current ?? 0) * 1000;
  const capacity = BATTERY[battery.properties.voltage].capacityMah;
  // 상용 전원(SMPS)은 지속 시간이 없다
  if (mA < 0.01 || capacity === 0) return null;
  return capacity / mA;
}
