import type { AnyComponent, ComponentType, Rotation } from "@/lib/circuit/types";

/** 격자 한 칸의 픽셀 크기 */
export const GRID = 20;
export const BOARD = { cols: 48, rows: 27 } as const;

export type Pt = [number, number];

interface Footprint {
  /** 회전 전 몸체 크기 (격자 칸) */
  w: number;
  h: number;
  /** 회전 전 단자 위치. 항상 몸체 테두리 위에 있어야 배선이 바깥으로 빠져나간다 */
  terminals: Record<string, Pt>;
}

const TWO_PIN = (a: string, b: string, w = 4, h = 2): Footprint => ({
  w,
  h,
  terminals: { [a]: [0, h / 2], [b]: [w, h / 2] },
});

export const FOOTPRINTS: Record<ComponentType, Footprint> = {
  battery: TWO_PIN("-", "+", 4, 2),
  resistor: TWO_PIN("1", "2"),
  pushButton: TWO_PIN("1", "2"),
  slideSwitch: TWO_PIN("1", "2"),
  cds: TWO_PIN("1", "2"),
  fuse: TWO_PIN("1", "2"),
  led: TWO_PIN("A", "K"),
  buzzer: TWO_PIN("+", "-", 4, 4),
  dcMotor: TWO_PIN("+", "-", 4, 4),
  potentiometer: { w: 4, h: 3, terminals: { "1": [0, 1], "3": [4, 1], W: [2, 3] } },
  servo: { w: 5, h: 4, terminals: { GND: [0, 1], "V+": [0, 2], SIG: [0, 3] } },
  lamp: TWO_PIN("1", "2", 4, 4),
  diode: TWO_PIN("A", "K"),
  ammeter: TWO_PIN("+", "-", 4, 4),
  voltmeter: TWO_PIN("+", "-", 4, 4),
  toggleSwitch: TWO_PIN("1", "2"),
  selectorSwitch: { w: 4, h: 4, terminals: { COM: [0, 2], "1": [4, 1], "2": [4, 3] } },
  relay: { w: 5, h: 4, terminals: { A1: [0, 1], A2: [0, 3], NO: [5, 1], COM: [5, 2], NC: [5, 3] } },
  timer: { w: 5, h: 4, terminals: { A1: [0, 1], A2: [0, 3], COM: [5, 1], NO: [5, 3] } },
  pilotLamp: TWO_PIN("1", "2"),
  alarm: TWO_PIN("+", "-", 4, 4),
  emergencyStop: TWO_PIN("1", "2", 4, 4),
  limitSwitch: { w: 4, h: 4, terminals: { COM: [0, 2], NO: [4, 1], NC: [4, 3] } },
  breaker: TWO_PIN("1", "2", 4, 4),
  capacitor: TWO_PIN("+", "-"),
  contactor: { w: 6, h: 6, terminals: { A1: [0, 2], A2: [0, 4], "1": [2, 0], "2": [2, 6], "13": [4, 0], "14": [4, 6], "21": [6, 2], "22": [6, 4] } },
  thermalRelay: { w: 4, h: 4, terminals: { "1": [1, 0], "2": [1, 4], "95": [3, 0], "96": [3, 4] } },
  terminalBlock: { w: 4, h: 4, terminals: { "IN+": [0, 1], "IN-": [0, 3], "OUT+": [4, 1], "OUT-": [4, 3] } },
  arduinoUno: {
    w: 14,
    h: 6,
    terminals: {
      D13: [1, 0], D12: [2, 0], D11: [3, 0], D10: [4, 0], D9: [5, 0], D8: [6, 0],
      D7: [7, 0], D6: [8, 0], D5: [9, 0], D4: [10, 0], D3: [11, 0], D2: [12, 0], D0: [13, 0],
      "3.3V": [2, 6], "5V": [4, 6], GND: [6, 6],
      A0: [8, 6], A1: [9, 6], A2: [10, 6], A3: [11, 6], A4: [12, 6], A5: [13, 6],
    },
  },
  mfrc522: {
    w: 10,
    h: 5,
    terminals: {
      SDA: [1, 5], SCK: [2, 5], MOSI: [3, 5], MISO: [4, 5],
      IRQ: [5, 5], GND: [6, 5], RST: [7, 5], "3.3V": [8, 5],
    },
  },
  keypad4x4: {
    w: 9,
    h: 9,
    terminals: {
      R1: [1, 9], R2: [2, 9], R3: [3, 9], R4: [4, 9],
      C1: [5, 9], C2: [6, 9], C3: [7, 9], C4: [8, 9],
    },
  },
  lcd1602: {
    w: 10,
    h: 5,
    terminals: { GND: [0, 1], VCC: [0, 2], SDA: [0, 3], SCL: [0, 4] },
  },
};

type Placement = Pick<AnyComponent, "type" | "x" | "y" | "rot">;

/** 회전 적용 후 바운딩 박스 크기 */
export function sizeOf({ type, rot }: { type: ComponentType; rot: Rotation }) {
  const { w, h } = FOOTPRINTS[type];
  return rot % 2 === 0 ? { w, h } : { w: h, h: w };
}

/** 회전 전 로컬 좌표를 회전 후 바운딩 박스 기준 좌표로 */
export function rotatePoint([lx, ly]: Pt, w: number, h: number, rot: Rotation): Pt {
  switch (rot) {
    case 0:
      return [lx, ly];
    case 1:
      return [h - ly, lx];
    case 2:
      return [w - lx, h - ly];
    case 3:
      return [ly, w - lx];
  }
}

export function terminalPoint(c: Placement, terminal: string): Pt {
  const fp = FOOTPRINTS[c.type];
  const [rx, ry] = rotatePoint(fp.terminals[terminal], fp.w, fp.h, c.rot);
  return [c.x + rx, c.y + ry];
}

export function rectOf(c: Placement) {
  const { w, h } = sizeOf(c);
  return { x0: c.x, y0: c.y, x1: c.x + w, y1: c.y + h };
}

/** SVG transform: 회전 전 로컬 좌표(px)를 보드 좌표(px)로 */
export function svgTransform(c: Placement) {
  const { w, h } = FOOTPRINTS[c.type];
  const base = `translate(${c.x * GRID} ${c.y * GRID})`;
  switch (c.rot) {
    case 0:
      return base;
    case 1:
      return `${base} translate(${h * GRID} 0) rotate(90)`;
    case 2:
      return `${base} translate(${w * GRID} ${h * GRID}) rotate(180)`;
    case 3:
      return `${base} translate(0 ${w * GRID}) rotate(270)`;
  }
}

/** 보드 안에 있고 다른 부품과 1칸 이상 떨어져 있는지 */
export function canPlace(components: Placement[], candidate: Placement, ignoreId?: string): boolean {
  const r = rectOf(candidate);
  if (r.x0 < 1 || r.y0 < 1 || r.x1 > BOARD.cols - 1 || r.y1 > BOARD.rows - 1) return false;
  return components.every((other) => {
    if ((other as AnyComponent).id === ignoreId) return true;
    const o = rectOf(other);
    return r.x1 + 1 <= o.x0 || o.x1 + 1 <= r.x0 || r.y1 + 1 <= o.y0 || o.y1 + 1 <= r.y0;
  });
}

/** (nx, ny) 근처에서 나선형으로 빈 자리를 찾는다 */
export function findFreeSpot(
  components: Placement[],
  type: ComponentType,
  rot: Rotation,
  nx: number,
  ny: number,
): Pt | null {
  const { w, h } = sizeOf({ type, rot });
  const cx = Math.round(nx - w / 2);
  const cy = Math.round(ny - h / 2);
  for (let radius = 0; radius < Math.max(BOARD.cols, BOARD.rows); radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const candidate = { type, rot, x: cx + dx, y: cy + dy };
        if (canPlace(components, candidate)) return [candidate.x, candidate.y];
      }
    }
  }
  return null;
}
