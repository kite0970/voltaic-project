import type { ComponentType, LedColor, PartProperties } from "./types";

export interface PartSpec<T extends ComponentType> {
  label: string;
  /** 부품 번호 접두어 (R1, LED1 …) */
  prefix: string;
  group: "power" | "input" | "control" | "output" | "measure";
  /** 초보자용 한 줄 설명 */
  tip: string;
  terminals: readonly string[];
  /** 연결하지 않아도 미연결 오류로 보지 않는 단자 */
  optionalTerminals?: readonly string[];
  defaults: PartProperties[T];
}

export const CATALOG: { [K in ComponentType]: PartSpec<K> } = {
  battery: {
    label: "DC 배터리",
    prefix: "BT",
    group: "power",
    tip: "회로에 전기를 공급해요. + 에서 나간 전류가 − 로 돌아와야 해요.",
    terminals: ["+", "-"],
    defaults: { voltage: 9 },
  },
  pushButton: {
    label: "푸시 버튼",
    prefix: "SW",
    group: "input",
    tip: "누르고 있는 동안만 전기가 흘러요.",
    terminals: ["1", "2"],
    defaults: { pressed: false },
  },
  slideSwitch: {
    label: "슬라이드 스위치",
    prefix: "SW",
    group: "input",
    tip: "ON/OFF 상태를 유지하는 스위치예요.",
    terminals: ["1", "2"],
    defaults: { on: true },
  },
  cds: {
    label: "CDS 광센서",
    prefix: "LDR",
    group: "input",
    tip: "밝을수록 저항이 작아져 전류가 잘 흘러요.",
    terminals: ["1", "2"],
    defaults: { light: 70 },
  },
  resistor: {
    label: "저항",
    prefix: "R",
    group: "control",
    tip: "전류를 줄여 LED 같은 부품을 보호해요.",
    terminals: ["1", "2"],
    defaults: { resistance: 330 },
  },
  potentiometer: {
    label: "가변저항",
    prefix: "RV",
    group: "control",
    tip: "노브를 돌려 저항을 바꿔요. 1번과 W(가운데)만 써도 돼요.",
    terminals: ["1", "W", "3"],
    optionalTerminals: ["3"],
    defaults: { total: 1_000, wiper: 0.5 },
  },
  fuse: {
    label: "퓨즈",
    prefix: "F",
    group: "control",
    tip: "전류가 너무 많이 흐르면 스스로 끊어져 회로를 지켜요.",
    terminals: ["1", "2"],
    defaults: { rating: 1, blown: false },
  },
  led: {
    label: "LED 램프",
    prefix: "LED",
    group: "output",
    tip: "A(긴 다리)를 + 쪽에 연결해야 켜져요. 꼭 저항과 함께 쓰세요.",
    terminals: ["A", "K"],
    defaults: { color: "red" },
  },
  dcMotor: {
    label: "DC 모터",
    prefix: "M",
    group: "output",
    tip: "전기를 받으면 회전해요. 3~6V에 알맞아요.",
    terminals: ["+", "-"],
    defaults: {},
  },
  buzzer: {
    label: "피에조 부저",
    prefix: "BZ",
    group: "output",
    tip: "+ 를 + 쪽에 연결하면 소리가 나요.",
    terminals: ["+", "-"],
    defaults: {},
  },
  servo: {
    label: "서보 모터",
    prefix: "SV",
    group: "output",
    tip: "정해진 각도로 움직여요. 4.8~6V 전원이 필요해요.",
    terminals: ["V+", "GND", "SIG"],
    optionalTerminals: ["SIG"],
    defaults: { angle: 90 },
  },
  lamp: {
    label: "꼬마전구",
    prefix: "L",
    group: "output",
    tip: "필라멘트가 빛나는 2.5V 전구예요. 방향이 없어서 저항 없이 3V 건전지에 바로 연결해도 돼요.",
    terminals: ["1", "2"],
    defaults: {},
  },
  diode: {
    label: "다이오드",
    prefix: "D",
    group: "control",
    tip: "전기를 A → K 한 방향으로만 보내요. 배터리를 거꾸로 연결해도 회로를 지켜 줘요.",
    terminals: ["A", "K"],
    defaults: {},
  },
  ammeter: {
    label: "전류계",
    prefix: "AM",
    group: "measure",
    tip: "전기가 지나가는 길 중간(직렬)에 끼워서 흐르는 전류를 재요.",
    terminals: ["+", "-"],
    defaults: {},
  },
  voltmeter: {
    label: "전압계",
    prefix: "VM",
    group: "measure",
    tip: "재고 싶은 부품의 양쪽 끝에 나란히(병렬) 대어 전압을 재요.",
    terminals: ["+", "-"],
    defaults: {},
  },
  toggleSwitch: {
    label: "토글 스위치",
    prefix: "SW",
    group: "input",
    tip: "레버를 올리고 내려 ON/OFF를 유지하는 스위치예요.",
    terminals: ["1", "2"],
    defaults: { on: true },
  },
  selectorSwitch: {
    label: "셀렉터 스위치",
    prefix: "SS",
    group: "input",
    tip: "손잡이를 돌려 COM을 1번 또는 2번 회로로 전환해요 (운전/정지, 수동/자동 전환).",
    terminals: ["COM", "1", "2"],
    optionalTerminals: ["1", "2"],
    defaults: { position: 1 },
  },
  relay: {
    label: "릴레이",
    prefix: "K",
    group: "control",
    tip: "코일(A1·A2)에 9~12V가 들어오면 접점이 바뀌어요. COM–NO(a접점)는 붙고 COM–NC(b접점)는 떨어져요.",
    terminals: ["A1", "A2", "COM", "NO", "NC"],
    optionalTerminals: ["NO", "NC"],
    defaults: { energized: false },
  },
  timer: {
    label: "타이머 릴레이",
    prefix: "T",
    group: "control",
    tip: "코일에 전원이 들어오고 설정 시간이 지나면 COM–NO 접점이 붙어요 (ON 딜레이).",
    terminals: ["A1", "A2", "COM", "NO"],
    defaults: { delay: 3, elapsed: false },
  },
  pilotLamp: {
    label: "표시등",
    prefix: "PL",
    group: "output",
    tip: "12V 파일럿 램프. 운전(녹색)·정지(적색)·경고(황색) 상태를 알려줘요.",
    terminals: ["1", "2"],
    defaults: { color: "green" },
  },
  emergencyStop: {
    label: "비상정지 버튼",
    prefix: "EMS",
    group: "input",
    tip: "누르면 걸려서 회로를 끊고(b접점), 돌려야 풀려요.",
    terminals: ["1", "2"],
    defaults: { pressed: false },
  },
  limitSwitch: {
    label: "리미트 스위치",
    prefix: "LS",
    group: "input",
    tip: "물체가 레버를 누르면 COM–NO가 닫히고 COM–NC가 열려요. 위치 검출용.",
    terminals: ["COM", "NO", "NC"],
    optionalTerminals: ["NO", "NC"],
    defaults: { actuated: false },
  },
  breaker: {
    label: "배선용 차단기",
    prefix: "CB",
    group: "control",
    tip: "정격 전류를 넘으면 트립(차단)하고, 레버를 다시 올려 복구해요.",
    terminals: ["1", "2"],
    defaults: { rating: 2, on: true, tripped: false },
  },
  capacitor: {
    label: "전해 콘덴서",
    prefix: "C",
    group: "control",
    tip: "직류가 안정되면 전류가 흐르지 않아요(개방). 극성이 있어요: + 를 높은 전위 쪽으로.",
    terminals: ["+", "-"],
    defaults: { capacitance: 100 },
  },
  contactor: {
    label: "전자접촉기 (MC)",
    prefix: "MC",
    group: "control",
    tip: "코일(A1·A2, DC 24V)이 여자되면 주접점 1-2와 보조 a접점 13-14가 닫히고 보조 b접점 21-22가 열려요.",
    terminals: ["A1", "A2", "1", "2", "13", "14", "21", "22"],
    optionalTerminals: ["1", "2", "13", "14", "21", "22"],
    defaults: { energized: false },
  },
  thermalRelay: {
    label: "열동 계전기 (THR)",
    prefix: "THR",
    group: "control",
    tip: "주회로(1-2) 전류가 설정값을 넘으면 트립해서 95-96(b접점)을 열어요. 리셋해야 복귀.",
    terminals: ["1", "2", "95", "96"],
    optionalTerminals: ["95", "96"],
    defaults: { setting: 1, tripped: false },
  },
  alarm: {
    label: "경보기",
    prefix: "AL",
    group: "output",
    tip: "12V 사이렌 + 경광등. 비상 상황을 소리와 빛으로 알려줘요. + 를 + 쪽에 연결해요.",
    terminals: ["+", "-"],
    defaults: {},
  },
  terminalBlock: {
    label: "외부 연결 단자대",
    prefix: "TB",
    group: "control",
    tip: "컨트롤러 내부 배선(IN+, IN−)을 다른 외부 기기(OUT+, OUT−)와 나사로 단단히 연결하는 출력 포트예요.",
    terminals: ["IN+", "IN-", "OUT+", "OUT-"],
    optionalTerminals: ["OUT+", "OUT-"],
    defaults: { loadOhms: 0 },
  },
  arduinoUno: {
    label: "아두이노 우노 (Uno R3)",
    prefix: "U",
    group: "power",
    tip: "USB 5V·3.3V 전원과 디지털/아날로그 GPIO 핀을 제공하는 마이크로컨트롤러 보드예요. 스마트 도어락의 두뇌 역할을 해요.",
    terminals: [
      "D13", "D12", "D11", "D10", "D9", "D8", "D7", "D6", "D5", "D4", "D3", "D2", "D0",
      "3.3V", "5V", "GND", "A0", "A1", "A2", "A3", "A4", "A5",
    ],
    optionalTerminals: [
      "D13", "D12", "D11", "D10", "D9", "D8", "D7", "D6", "D5", "D4", "D3", "D2", "D0",
      "3.3V", "5V", "A0", "A1", "A2", "A3", "A4", "A5",
    ],
    defaults: { powerOn: true, lockState: "locked", authSource: "idle" },
  },
  mfrc522: {
    label: "RFID 리더 (MFRC522)",
    prefix: "RFID",
    group: "input",
    tip: "13.56MHz RFID 카드를 읽는 SPI 모듈이에요. 반드시 3.3V 전원에 연결해야 해요 (5V 연결 주의!).",
    terminals: ["SDA", "SCK", "MOSI", "MISO", "IRQ", "GND", "RST", "3.3V"],
    optionalTerminals: ["IRQ"],
    defaults: { cardPresent: false, validCard: true },
  },
  keypad4x4: {
    label: "4×4 멤브레인 키패드",
    prefix: "KP",
    group: "input",
    tip: "행(R1~R4)과 열(C1~C4) 8핀으로 16개 키를 읽는 백업 비밀번호 입력 키패드예요.",
    terminals: ["R1", "R2", "R3", "R4", "C1", "C2", "C3", "C4"],
    defaults: { entered: "" },
  },
  lcd1602: {
    label: "16×2 I2C LCD",
    prefix: "LCD",
    group: "output",
    tip: "5V 전원과 I2C 2선(SDA·A4, SCL·A5)만으로 16칸×2줄 상태 문자를 표시하는 LCD 모듈이에요.",
    terminals: ["GND", "VCC", "SDA", "SCL"],
    defaults: { line1: "Scan Card...", line2: "Locked", backlight: true },
  },
};

/** 전기 모델 상수 (PRD 5장) */
export const BATTERY = {
  1.5: { internalR: 0.15, maxContinuousA: 1, capacityMah: 2500, pack: "AA 건전지 1개" },
  3: { internalR: 0.3, maxContinuousA: 1, capacityMah: 2500, pack: "AA 건전지 2개" },
  6: { internalR: 0.6, maxContinuousA: 1, capacityMah: 2500, pack: "AA 건전지 4개" },
  9: { internalR: 1.5, maxContinuousA: 0.5, capacityMah: 550, pack: "9V 사각 건전지" },
  12: { internalR: 0.5, maxContinuousA: 2, capacityMah: 2500, pack: "AA 건전지 8개" },
  24: { internalR: 0.05, maxContinuousA: 5, capacityMah: 0, pack: "SMPS 24V 5A (상용 전원)" },
} as const;

export const BATTERY_VOLTAGES = [1.5, 3, 6, 9, 12, 24] as const;

export const SWITCH_ON_R = 0.05;
export const FUSE_R = 0.1;
export const RESISTOR_RATED_W = 0.25;
export const POT_MIN_R = 1;
export const POT_RATED_W = 0.25;
export const CDS_RATED_W = 0.1;

export const LED_VF: Record<LedColor, number> = {
  red: 2.0,
  yellow: 2.1,
  green: 2.2,
  blue: 3.0,
  white: 3.0,
};
export const LED_SERIES_R = 10;
export const LED_DIM_A = 0.002;
export const LED_RECOMMENDED_A = 0.02;
export const LED_MAX_A = 0.03;

export const MOTOR = { equivalentR: 20, ratedMinV: 3, ratedMaxV: 6, overVoltageFactor: 1.2 } as const;
export const SERVO = { idleR: 500, minV: 4.8, maxV: 6 } as const;
/** 꼬마전구 3V 0.3A (10Ω). 필라멘트는 냉간 저항을 무시하고 정격 저항으로 근사한다 */
export const LAMP = { ratedV: 3, ratedA: 0.3, burnFactor: 1.4 } as const;
export const LAMP_R = LAMP.ratedV / LAMP.ratedA;
/** 1N4007 정류 다이오드 */
export const DIODE = { vf: 0.7, seriesR: 0.2, maxA: 1 } as const;
/** 계측기 내부 저항: 전류계는 거의 0, 전압계는 거의 무한대 */
export const AMMETER_R = 1e-4;
export const VOLTMETER_R = 10e6;

/** 12V 릴레이·타이머 코일 (30mA). 7V 이상이면 붙고 3V 아래로 떨어지면 놓는다 */
export const RELAY = { coilR: 400, pickupV: 7, dropoutV: 3, maxV: 14, contactR: 0.05 } as const;
/** 20mA 파일럿 램프 (12V / 24V형) */
export const PILOT = { ratedV: 12, ratedA: 0.02, maxFactor: 1.25 } as const;
/** 12~24V 경광 사이렌 */
export const ALARM = { onR: 120, minV: 6, maxV: 30 } as const;
/** 전자접촉기 코일 DC 24V (50mA). 70%에서 붙고 35% 아래로 떨어지면 놓는다 */
export const CONTACTOR = { coilR: 480, pickupV: 17, dropoutV: 8, maxV: 28 } as const;
export const BREAKER_R = 0.02;
/** 열동 계전기는 설정 전류의 105%를 넘으면 트립한다 */
export const THR_TRIP = 1.05;

/** 능동형 부저: 역방향은 차단, 정방향은 저항 부하 (5V 약 30mA) */
export const BUZZER = { onR: 170, minV: 2.5, maxV: 13 } as const;

/** 밝기 0% → 1MΩ, 100% → 1kΩ (로그 보간) */
export function cdsResistance(light: number): number {
  const clamped = Math.min(100, Math.max(0, light));
  return 10 ** (6 - (3 * clamped) / 100);
}
