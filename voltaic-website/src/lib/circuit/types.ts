export type Vec3 = [number, number, number];

export type LedColor = "red" | "yellow" | "green" | "blue" | "white";

export type BatteryVoltage = 1.5 | 3 | 6 | 9 | 12 | 24;

/** 부품 타입별 조절 가능한 속성 (PRD 5장) */
export interface PartProperties {
  battery: { voltage: BatteryVoltage };
  /** ratedW 생략 시 1/4W (교육용 큰 저항은 5W) */
  resistor: { resistance: number; ratedW?: number };
  /** nc: b접점(누르면 끊김). 생략 시 a접점 */
  pushButton: { pressed: boolean; nc?: boolean };
  slideSwitch: { on: boolean };
  cds: { light: number }; // 주변 밝기 0~100 (%)
  potentiometer: { total: number; wiper: number }; // 전체 저항(Ω), 노브 위치 0~1
  fuse: { rating: 0.5 | 1 | 2; blown: boolean };
  led: { color: LedColor };
  dcMotor: Record<string, never>;
  buzzer: Record<string, never>;
  servo: { angle: number }; // 0~180°, 인스펙터에서 가상 조작
  lamp: Record<string, never>;
  diode: Record<string, never>;
  ammeter: Record<string, never>;
  voltmeter: Record<string, never>;
  toggleSwitch: { on: boolean };
  /** COM이 1번 또는 2번 단자와 이어진다 */
  selectorSwitch: { position: 1 | 2 };
  /** 코일 여자 상태. 자기유지 회로를 위해 계산 결과를 저장해 다음 계산의 시작 상태로 쓴다 */
  relay: { energized: boolean };
  /** ON 딜레이: 코일에 전원이 들어오고 delay초가 지나면 elapsed = true */
  timer: { delay: number; elapsed: boolean };
  /** ratedV 생략 시 12V */
  pilotLamp: { color: "red" | "green" | "yellow"; ratedV?: 12 | 24 };
  alarm: Record<string, never>;
  /** 비상정지: 누르면 걸려서(래치) 회로를 끊고, 다시 돌려야 풀린다 */
  emergencyStop: { pressed: boolean };
  /** 리미트 스위치: 물체가 레버를 누르면 COM–NO 닫힘, COM–NC 열림 */
  limitSwitch: { actuated: boolean };
  /** 배선용 차단기 (DC): 정격 초과 시 트립 */
  breaker: { rating: 1 | 2 | 5; on: boolean; tripped: boolean };
  /** 전해 콘덴서 (DC 정상상태에서는 개방) */
  capacitor: { capacitance: number };
  /** 전자접촉기 MC (코일 24V): 주접점 1-2(a), 보조 13-14(a), 21-22(b) */
  contactor: { energized: boolean };
  /** 열동형 과부하 계전기 THR: 주회로 1-2 전류가 설정값을 넘으면 트립, 95-96(b) 열림 */
  thermalRelay: { setting: number; tripped: boolean };
}

export type ComponentType = keyof PartProperties;

/** 90° 단위 시계방향 회전 수 */
export type Rotation = 0 | 1 | 2 | 3;

export interface Component<T extends ComponentType = ComponentType> {
  id: string;
  type: T;
  /** 회로판 격자 좌표 (회전 적용 후 바운딩 박스의 왼쪽 위) */
  x: number;
  y: number;
  rot: Rotation;
  properties: PartProperties[T];
  /** 3D 케이스 뷰용 (후순위) */
  position3d?: Vec3;
  /** 고장 찾기 문제용 숨은 고장 (도면에는 보이지 않는다). 두 단자 부품에만 적용 */
  fault?: "open" | "short";
}

export type AnyComponent = { [K in ComponentType]: Component<K> }[ComponentType];

export interface TerminalRef {
  component: string;
  terminal: string;
}

/** 배선 경로는 저장하지 않고 부품 위치에서 매번 라우팅한다 */
export interface Wire {
  id: string;
  from: TerminalRef;
  to: TerminalRef;
}

export interface CircuitDoc {
  schemaVersion: 3;
  components: AnyComponent[];
  wires: Wire[];
}
