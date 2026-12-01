import { CATALOG } from "./circuit/catalog";
import { computeNets, terminalKey } from "./circuit/nets";
import type { SimulationResult } from "./circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, Wire } from "./circuit/types";

function part<T extends ComponentType>(
  type: T,
  id: string,
  x: number,
  y: number,
  props: Partial<PartProperties[T]> = {},
): AnyComponent {
  return { id, type, x, y, rot: 0, properties: { ...CATALOG[type].defaults, ...props } } as AnyComponent;
}

function wires(...pairs: string[]): Wire[] {
  return pairs.map((p, i) => {
    const [from, to] = p.split(" ").map((s) => {
      const [component, terminal] = s.split(":");
      return { component, terminal };
    });
    return { id: `w${i + 1}`, from, to };
  });
}

const doc = (components: AnyComponent[], w: Wire[]): CircuitDoc => ({ schemaVersion: 3, components, wires: w });

/**
 * Smart-Door-Lock-System-main 기반 5단계 스마트 도어락 실습 커리큘럼.
 * - 원작 Codes/Diagram.json · Codes/Sketch.ino의 핀맵 100% 준수
 * - 실물 하드웨어 보호를 위해 적색/녹색 LED에 220Ω 전류제한 저항(R1, R2) 추가
 * - 모든 단계의 2D 격자 좌표는 3D 작업 보드(480×270mm)에서 부품 바운딩 박스 간섭 0건으로 설계
 */

export interface SmartLockStage {
  step: 1 | 2 | 3 | 4 | 5;
  drawingNo: string;
  id: string;
  title: string;
  shortTitle: string;
  goal: string;
  addedParts: string[];
  pinSummary: string[];
  checkpoint: string;
  build: (lockState?: "locked" | "unlocked" | "denied") => CircuitDoc;
}

const STEP1_PARTS = (lockState: "locked" | "unlocked" | "denied"): AnyComponent[] => [
  part("arduinoUno", "U1", 17, 11, { powerOn: true, lockState, authSource: lockState === "locked" ? "idle" : "rfid" }),
  part("resistor", "R1", 10, 8, { resistance: 220, bands: 4, tolerance: 5 }),
  part("led", "LED1", 4, 8, { color: "green" }),
  part("resistor", "R2", 10, 13, { resistance: 220, bands: 4, tolerance: 5 }),
  part("led", "LED2", 4, 13, { color: "red" }),
  part("buzzer", "BZ1", 6, 18),
];

const STEP1_WIRES = [
  "U1:D7 R1:1",
  "R1:2 LED1:A",
  "LED1:K U1:GND",
  "U1:D8 R2:1",
  "R2:2 LED2:A",
  "LED2:K U1:GND",
  "U1:A0 BZ1:+",
  "BZ1:- U1:GND",
];

const STEP2_PART = (lockState: "locked" | "unlocked" | "denied"): AnyComponent =>
  part("servo", "SV1", 4, 2, { angle: lockState === "unlocked" ? 90 : 0 });

const STEP2_WIRES = ["U1:5V SV1:V+", "U1:GND SV1:GND", "U1:D6 SV1:SIG"];

const STEP3_PART = (lockState: "locked" | "unlocked" | "denied"): AnyComponent =>
  part("lcd1602", "LCD1", 19, 20, {
    line1: lockState === "unlocked" ? "RFID Accepted" : lockState === "denied" ? "Access Denied" : "Scan Card...",
    line2: lockState === "unlocked" ? "Door Open" : lockState === "denied" ? "Wrong Password" : "SMART DOOR LOCK",
    backlight: true,
  });

const STEP3_WIRES = ["U1:5V LCD1:VCC", "U1:GND LCD1:GND", "U1:A4 LCD1:SDA", "U1:A5 LCD1:SCL"];

const STEP4_PART = (lockState: "locked" | "unlocked" | "denied"): AnyComponent =>
  part("mfrc522", "RFID1", 18, 1, {
    cardPresent: lockState !== "locked",
    validCard: lockState !== "denied",
  });

const STEP4_WIRES = [
  "U1:3.3V RFID1:3.3V",
  "U1:GND RFID1:GND",
  "U1:D10 RFID1:SDA",
  "U1:D13 RFID1:SCK",
  "U1:D11 RFID1:MOSI",
  "U1:D12 RFID1:MISO",
  "U1:D9 RFID1:RST",
];

const STEP5_PART = (lockState: "locked" | "unlocked" | "denied"): AnyComponent =>
  part("keypad4x4", "KP1", 37, 4, {
    entered: lockState === "unlocked" ? "1234" : "",
  });

const STEP5_WIRES = [
  "U1:A1 KP1:R1",
  "U1:A2 KP1:R2",
  "U1:A3 KP1:R3",
  "U1:D0 KP1:R4",
  "U1:D2 KP1:C1",
  "U1:D3 KP1:C2",
  "U1:D4 KP1:C3",
  "U1:D5 KP1:C4",
];

export const SMART_LOCK_STEPS: SmartLockStage[] = [
  {
    step: 1,
    drawingNo: "SL-101",
    id: "smart-lock-step1",
    title: "스마트 도어락 1단계: 전원·상태 LED·경보 부저",
    shortTitle: "1단계: LED·부저 출력",
    goal: "아두이노 우노(U1)에 220Ω 보호 저항과 녹색/적색 LED, 피에조 부저를 연결해 잠금·해제·경고 출력을 구성합니다.",
    addedParts: ["Arduino Uno R3 (U1)", "220Ω 저항 ×2 (R1, R2)", "녹색 LED (LED1)", "적색 LED (LED2)", "피에조 부저 (BZ1)"],
    pinSummary: ["D7 → R1(220Ω) → LED1(녹색) → GND", "D8 → R2(220Ω) → LED2(적색) → GND", "A0 → BZ1(+) → GND"],
    checkpoint: "잠금 상태(locked)에서 적색 LED(약 12mA) 점등, 해제 상태(unlocked)에서 녹색 LED 점등 + 부저 울림 확인",
    build: (lockState = "locked") => doc(STEP1_PARTS(lockState), wires(...STEP1_WIRES)),
  },
  {
    step: 2,
    drawingNo: "SL-102",
    id: "smart-lock-step2",
    title: "스마트 도어락 2단계: SG90 서보모터 잠금 기구 추가",
    shortTitle: "2단계: + 서보 잠금장치",
    goal: "1단계 회로에 SG90 서보모터(SV1)를 5V 전원과 D6 PWM 핀으로 연결해 문 잠금(0°) ↔ 열림(90°) 구동부를 완성합니다.",
    addedParts: ["SG90 서보모터 (SV1)"],
    pinSummary: ["5V → SV1:V+", "GND → SV1:GND", "D6(PWM) → SV1:SIG"],
    checkpoint: "SV1에 5V 전원이 공급되고 인증 성공 시 3D 서보 혼이 0° → 90°로 회전하는지 확인",
    build: (lockState = "locked") => doc([...STEP1_PARTS(lockState), STEP2_PART(lockState)], wires(...STEP1_WIRES, ...STEP2_WIRES)),
  },
  {
    step: 3,
    drawingNo: "SL-103",
    id: "smart-lock-step3",
    title: "스마트 도어락 3단계: 16×2 I2C LCD 상태 표시창 연동",
    shortTitle: "3단계: + 16×2 I2C LCD",
    goal: "I2C 4핀(VCC, GND, SDA·A4, SCL·A5)으로 16×2 LCD를 연결해 2D/3D 화면에 실시간 인증 상태를 표시합니다.",
    addedParts: ["16×2 I2C LCD 모듈 (LCD1)"],
    pinSummary: ["5V → LCD1:VCC", "GND → LCD1:GND", "A4 → LCD1:SDA", "A5 → LCD1:SCL"],
    checkpoint: "LCD1 5V 전원 인가 시 3D LCD 화면에 'Scan Card...' / 'Door Open' / 'Access Denied'가 실시간 반영되는지 확인",
    build: (lockState = "locked") =>
      doc(
        [...STEP1_PARTS(lockState), STEP2_PART(lockState), STEP3_PART(lockState)],
        wires(...STEP1_WIRES, ...STEP2_WIRES, ...STEP3_WIRES),
      ),
  },
  {
    step: 4,
    drawingNo: "SL-104",
    id: "smart-lock-step4",
    title: "스마트 도어락 4단계: MFRC522 RFID 리더기 (3.3V SPI)",
    shortTitle: "4단계: + RFID 리더(3.3V)",
    goal: "MFRC522 RFID 모듈을 반드시 3.3V 전원과 SPI 핀(D9~D13)에 연결해 비접촉 카드 인증 회로를 완성합니다.",
    addedParts: ["MFRC522 RFID 리더 (RFID1)"],
    pinSummary: ["3.3V → RFID1:3.3V (⚠️ 5V 금지!)", "GND → RFID1:GND", "D10:SDA, D13:SCK, D11:MOSI, D12:MISO, D9:RST"],
    checkpoint: "RFID1에 3.3V가 정상 인가되고(5V 오배선 시 경고), 등록 카드 태깅 시 문 열림·미등록 카드 시 경보 동작 확인",
    build: (lockState = "locked") =>
      doc(
        [...STEP1_PARTS(lockState), STEP2_PART(lockState), STEP3_PART(lockState), STEP4_PART(lockState)],
        wires(...STEP1_WIRES, ...STEP2_WIRES, ...STEP3_WIRES, ...STEP4_WIRES),
      ),
  },
  {
    step: 5,
    drawingNo: "SL-105",
    id: "smart-lock-step5",
    title: "스마트 도어락 5단계(완성): 4×4 키패드 이중 인증 시스템",
    shortTitle: "5단계(완성): + 4×4 키패드",
    goal: "4×4 멤브레인 키패드(R1~R4, C1~C4)를 연결해 RFID 카드 + 백업 비밀번호(1234#) 이중 인증 스마트 도어락을 완성합니다.",
    addedParts: ["4×4 멤브레인 키패드 (KP1)"],
    pinSummary: ["R1~R3 → A1~A3, R4 → D0(RX)", "C1~C4 → D2~D5", "기본 비밀번호: 1234 + # (초기화: *)"],
    checkpoint: "2D 배선 28선 + 3D 부품 10개 간섭 0건, 카드 태깅 및 키패드 '1234#' 입력 모두 문 열림 동작 검증",
    build: (lockState = "locked") =>
      doc(
        [
          ...STEP1_PARTS(lockState),
          STEP2_PART(lockState),
          STEP3_PART(lockState),
          STEP4_PART(lockState),
          STEP5_PART(lockState),
        ],
        wires(...STEP1_WIRES, ...STEP2_WIRES, ...STEP3_WIRES, ...STEP4_WIRES, ...STEP5_WIRES),
      ),
  },
];

export const smartLockStepByNo = (no: string) => SMART_LOCK_STEPS.find((s) => s.drawingNo === no);

export type SmartLockModuleId = "power" | "indicators" | "servo" | "lcd" | "rfid" | "keypad";

export interface SmartLockModuleCheck {
  id: SmartLockModuleId;
  label: string;
  present: boolean;
  wired: boolean;
  healthy: boolean;
  missingPins: string[];
}

export interface SmartLockReadiness {
  /** 현재 보드에 arduinoUno가 있어 스마트 도어락 실험 화면인지 */
  isDoorLockExperiment: boolean;
  /** 배선 완료 + 전원 ON + 치명 오류(short / rfid-overvoltage) 0건 여부 */
  ready: boolean;
  /** 도어락 시연 표시 모드 (ready=false이면 무조건 "offline") */
  doorMode: "offline" | "locked" | "unlocked" | "denied";
  authSource: "idle" | "rfid" | "keypad";
  modules: SmartLockModuleCheck[];
  progressPct: number;
  summary: string;
}

function sameNet(nets: Map<string, string>, a: string, b: string): boolean {
  const na = nets.get(a);
  const nb = nets.get(b);
  return na !== undefined && na === nb;
}

/** 두 단자가 직접 또는 보호 저항(1-hop)을 경유해 전기적으로 연결되어 있는지 확인한다 */
function connectedViaOptionalResistor(
  components: AnyComponent[],
  nets: Map<string, string>,
  termA: string,
  termB: string,
): boolean {
  if (sameNet(nets, termA, termB)) return true;
  for (const c of components) {
    if (c.type !== "resistor") continue;
    const r1 = terminalKey(c.id, "1");
    const r2 = terminalKey(c.id, "2");
    if ((sameNet(nets, termA, r1) && sameNet(nets, r2, termB)) || (sameNet(nets, termA, r2) && sameNet(nets, r1, termB))) {
      return true;
    }
  }
  return false;
}

/**
 * 현재 2D/3D 보드의 배선(`computeNets`)과 전기 시뮬레이션 결과(`SimulationResult`)를 검사해
 * 작업 보드 왼쪽 시연용 삼성 도어락 스탠드의 실시간 연동 가동 여부를 판정하는 순수 함수.
 */
export function evaluateSmartDoorLockReadiness(doc: CircuitDoc, result: SimulationResult): SmartLockReadiness {
  const uno = doc.components.find((c): c is Extract<AnyComponent, { type: "arduinoUno" }> => c.type === "arduinoUno");
  if (!uno) {
    return {
      isDoorLockExperiment: false,
      ready: false,
      doorMode: "offline",
      authSource: "idle",
      modules: [],
      progressPct: 0,
      summary: "스마트 도어락 실험이 아닙니다.",
    };
  }

  const nets = computeNets(doc.wires);
  const hasShort = result.diagnostics.some((d) => d.code === "short-circuit");
  const hasRfidOvervoltage = result.diagnostics.some((d) => d.code === "rfid-overvoltage");
  const powerOn = uno.properties.powerOn;
  const powerHealthy = powerOn && result.status === "ok" && !hasShort && !hasRfidOvervoltage;

  const powerMissing: string[] = [];
  if (!powerOn) powerMissing.push(`${uno.id} 전원 OFF`);
  if (hasShort) powerMissing.push("전원 단락(Short)");
  if (hasRfidOvervoltage) powerMissing.push("RFID 5V 과전압 오배선");

  const powerCheck: SmartLockModuleCheck = {
    id: "power",
    label: "전원·제어기 (Arduino)",
    present: true,
    wired: powerOn,
    healthy: powerHealthy,
    missingPins: powerMissing,
  };

  let totalChecks = 1;
  let passedChecks = powerHealthy ? 1 : 0;

  const checkPair = (
    unoPin: string,
    compId: string,
    compPin: string,
    missing: string[],
  ): boolean => {
    totalChecks += 1;
    const ok = sameNet(nets, terminalKey(uno.id, unoPin), terminalKey(compId, compPin));
    if (ok) passedChecks += 1;
    else missing.push(`${uno.id}:${unoPin}↔${compId}:${compPin}`);
    return ok;
  };

  // 1. 구동부: SG90 서보모터 (문 개폐 연동 필수)
  const servo = doc.components.find((c): c is Extract<AnyComponent, { type: "servo" }> => c.type === "servo");
  const servoMissing: string[] = [];
  let servoWired = false;
  let servoHealthy = false;
  if (servo) {
    const vOk = checkPair("5V", servo.id, "V+", servoMissing);
    const gOk = checkPair("GND", servo.id, "GND", servoMissing);
    const sOk = checkPair("D6", servo.id, "SIG", servoMissing);
    servoWired = vOk && gOk && sOk;
    const svRes = result.components[servo.id];
    const svPowered = !!svRes?.powered || Math.abs(svRes?.voltage ?? 0) >= 4.0;
    servoHealthy = servoWired && powerHealthy && svPowered;
    if (servoWired && powerHealthy && !svPowered) servoMissing.push(`${servo.id} 5V 전원 부족`);
  } else {
    totalChecks += 3;
    servoMissing.push("서보모터(SV) 미배치");
  }
  const servoCheck: SmartLockModuleCheck = {
    id: "servo",
    label: "서보 잠금 구동부",
    present: !!servo,
    wired: servoWired,
    healthy: servoHealthy,
    missingPins: servoMissing,
  };

  // 2. 상태 출력: 녹색/적색 LED 및 피에조 부저 (배치된 부품만 검증)
  const greenLed = doc.components.find(
    (c): c is Extract<AnyComponent, { type: "led" }> => c.type === "led" && c.properties.color === "green",
  );
  const redLed = doc.components.find(
    (c): c is Extract<AnyComponent, { type: "led" }> => c.type === "led" && c.properties.color === "red",
  );
  const buzzer = doc.components.find((c): c is Extract<AnyComponent, { type: "buzzer" }> => c.type === "buzzer");
  const indPresent = !!(greenLed || redLed || buzzer);
  const indMissing: string[] = [];
  let indWired = !indPresent;
  if (indPresent) {
    let ok = true;
    if (greenLed) {
      totalChecks += 2;
      const aOk = connectedViaOptionalResistor(doc.components, nets, terminalKey(uno.id, "D7"), terminalKey(greenLed.id, "A"));
      const kOk = sameNet(nets, terminalKey(greenLed.id, "K"), terminalKey(uno.id, "GND"));
      if (aOk) passedChecks += 1;
      else indMissing.push(`${uno.id}:D7→${greenLed.id}:A`);
      if (kOk) passedChecks += 1;
      else indMissing.push(`${greenLed.id}:K↔${uno.id}:GND`);
      ok = ok && aOk && kOk;
    }
    if (redLed) {
      totalChecks += 2;
      const aOk = connectedViaOptionalResistor(doc.components, nets, terminalKey(uno.id, "D8"), terminalKey(redLed.id, "A"));
      const kOk = sameNet(nets, terminalKey(redLed.id, "K"), terminalKey(uno.id, "GND"));
      if (aOk) passedChecks += 1;
      else indMissing.push(`${uno.id}:D8→${redLed.id}:A`);
      if (kOk) passedChecks += 1;
      else indMissing.push(`${redLed.id}:K↔${uno.id}:GND`);
      ok = ok && aOk && kOk;
    }
    if (buzzer) {
      const pOk = checkPair("A0", buzzer.id, "+", indMissing);
      const nOk = checkPair("GND", buzzer.id, "-", indMissing);
      ok = ok && pOk && nOk;
    }
    indWired = ok;
  }
  const indicatorsCheck: SmartLockModuleCheck = {
    id: "indicators",
    label: "LED·부저 상태 출력",
    present: indPresent,
    wired: indWired,
    healthy: indPresent ? indWired && powerHealthy : true,
    missingPins: indMissing,
  };

  // 3. 16×2 I2C LCD (배치 시 검증)
  const lcd = doc.components.find((c): c is Extract<AnyComponent, { type: "lcd1602" }> => c.type === "lcd1602");
  const lcdMissing: string[] = [];
  let lcdWired = !lcd;
  let lcdHealthy = !lcd;
  if (lcd) {
    const vOk = checkPair("5V", lcd.id, "VCC", lcdMissing);
    const gOk = checkPair("GND", lcd.id, "GND", lcdMissing);
    const dOk = checkPair("A4", lcd.id, "SDA", lcdMissing);
    const cOk = checkPair("A5", lcd.id, "SCL", lcdMissing);
    lcdWired = vOk && gOk && dOk && cOk;
    const powered = !!result.components[lcd.id]?.powered;
    lcdHealthy = lcdWired && powerHealthy && powered;
    if (lcdWired && powerHealthy && !powered) lcdMissing.push(`${lcd.id} 5V 전원 확인`);
  }
  const lcdCheck: SmartLockModuleCheck = {
    id: "lcd",
    label: "16×2 I2C LCD",
    present: !!lcd,
    wired: lcdWired,
    healthy: lcdHealthy,
    missingPins: lcdMissing,
  };

  // 4. MFRC522 RFID 리더기 (3.3V 필수, 5V 과전압 시 차단)
  const rfid = doc.components.find((c): c is Extract<AnyComponent, { type: "mfrc522" }> => c.type === "mfrc522");
  const rfidMissing: string[] = [];
  let rfidWired = !rfid;
  let rfidHealthy = !rfid;
  if (rfid) {
    const vOk = checkPair("3.3V", rfid.id, "3.3V", rfidMissing);
    const gOk = checkPair("GND", rfid.id, "GND", rfidMissing);
    const sdaOk = checkPair("D10", rfid.id, "SDA", rfidMissing);
    const sckOk = checkPair("D13", rfid.id, "SCK", rfidMissing);
    const mosiOk = checkPair("D11", rfid.id, "MOSI", rfidMissing);
    const misoOk = checkPair("D12", rfid.id, "MISO", rfidMissing);
    const rstOk = checkPair("D9", rfid.id, "RST", rfidMissing);
    rfidWired = vOk && gOk && sdaOk && sckOk && mosiOk && misoOk && rstOk;
    const powered = !!result.components[rfid.id]?.powered;
    rfidHealthy = rfidWired && !hasRfidOvervoltage && powerHealthy && powered;
    if (hasRfidOvervoltage) rfidMissing.unshift("3.3V 전용(5V 오배선 경고)");
  }
  const rfidCheck: SmartLockModuleCheck = {
    id: "rfid",
    label: "MFRC522 RFID (3.3V)",
    present: !!rfid,
    wired: rfidWired,
    healthy: rfidHealthy,
    missingPins: rfidMissing,
  };

  // 5. 4×4 키패드 (배치 시 8핀 검증)
  const keypad = doc.components.find((c): c is Extract<AnyComponent, { type: "keypad4x4" }> => c.type === "keypad4x4");
  const kpMissing: string[] = [];
  let kpWired = !keypad;
  if (keypad) {
    const pairs: [string, string][] = [
      ["A1", "R1"],
      ["A2", "R2"],
      ["A3", "R3"],
      ["D0", "R4"],
      ["D2", "C1"],
      ["D3", "C2"],
      ["D4", "C3"],
      ["D5", "C4"],
    ];
    kpWired = pairs.every(([uPin, kPin]) => checkPair(uPin, keypad.id, kPin, kpMissing));
  }
  const keypadCheck: SmartLockModuleCheck = {
    id: "keypad",
    label: "4×4 멤브레인 키패드",
    present: !!keypad,
    wired: kpWired,
    healthy: keypad ? kpWired && powerHealthy : true,
    missingPins: kpMissing,
  };

  const modules: SmartLockModuleCheck[] = [powerCheck, servoCheck, indicatorsCheck, lcdCheck, rfidCheck, keypadCheck];
  const allPresentHealthy = modules.every((m) => !m.present || (m.wired && m.healthy));
  const ready = powerCheck.healthy && servoCheck.present && servoCheck.wired && servoCheck.healthy && allPresentHealthy;

  const progressPct = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;
  const doorMode: SmartLockReadiness["doorMode"] = ready ? uno.properties.lockState : "offline";
  const authSource: SmartLockReadiness["authSource"] = ready ? (uno.properties.authSource ?? "idle") : "idle";

  let summary = "";
  if (ready) {
    summary =
      doorMode === "unlocked"
        ? "회로 연동 완료 · 도어락 열림"
        : doorMode === "denied"
          ? "회로 연동 완료 · 접근 거부 경보"
          : "회로 연동 완료 · 잠금 대기";
  } else if (hasRfidOvervoltage) {
    summary = "RFID 5V 과전압 오배선 감지 (3.3V로 수정 필요)";
  } else if (hasShort) {
    summary = "회로 단락(Short) 감지 · 배선 점검 필요";
  } else if (!powerOn) {
    summary = "아두이노 전원 OFF · 전원을 켜면 도어락이 작동합니다";
  } else if (!servo) {
    summary = "서보모터(SV)를 배치·연결하면 왼쪽 도어락이 작동합니다";
  } else {
    const firstMissing = modules.find((m) => m.present && m.missingPins.length > 0);
    summary = firstMissing
      ? `${firstMissing.label} 배선 미완료 (${firstMissing.missingPins[0]})`
      : `회로 배선 진행 중 (${progressPct}%)`;
  }

  return {
    isDoorLockExperiment: true,
    ready,
    doorMode,
    authSource,
    modules,
    progressPct: ready ? 100 : Math.min(99, progressPct),
    summary,
  };
}

/** LCD 16x2 5×7 도트매트릭스 폰트 (3D CanvasTexture 실시간 렌더링용) */
const FONT_5X7: Record<string, readonly number[]> = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  "*": [0x00, 0x0a, 0x04, 0x1f, 0x04, 0x0a, 0x00],
  ".": [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  ":": [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  "-": [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x11, 0x19, 0x15, 0x13, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
};

/** 16×2 I2C LCD의 동적 3D CanvasTexture(1024×256)를 그린다 */
export function paintLcd1602Canvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: { line1: string; line2: string; powered: boolean; backlight: boolean },
) {
  const lit = options.powered && options.backlight;
  ctx.fillStyle = lit ? "#8ab834" : "#3a4a24";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = lit ? "#587c1e" : "#253016";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  const marginX = 34;
  const marginY = 24;
  const cellW = (width - 2 * marginX) / 16;
  const cellH = (height - 2 * marginY) / 2;

  const lines = [options.line1.padEnd(16, " ").slice(0, 16), options.line2.padEnd(16, " ").slice(0, 16)];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 16; col++) {
      const cx0 = marginX + col * cellW + 5;
      const cy0 = marginY + row * cellH + 7;
      const cw = cellW - 10;
      const ch = cellH - 14;
      ctx.fillStyle = lit ? "#7ca82c" : "#324020";
      ctx.fillRect(cx0, cy0, cw, ch);

      if (!options.powered) continue;
      const glyph = FONT_5X7[lines[row][col].toUpperCase()] ?? FONT_5X7[" "];
      const pw = cw / 5;
      const ph = ch / 8;
      for (let gy = 0; gy < 7; gy++) {
        const bits = glyph[gy];
        for (let gx = 0; gx < 5; gx++) {
          ctx.fillStyle = bits & (1 << (4 - gx)) ? "#162a10" : lit ? "#749e28" : "#2e3c1d";
          ctx.fillRect(cx0 + gx * pw + 1.2, cy0 + gy * ph + 1.2, pw - 2.4, ph - 2.4);
        }
      }
    }
  }
}
