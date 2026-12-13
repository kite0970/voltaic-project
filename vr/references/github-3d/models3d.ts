import { BOARD, sizeOf } from "../editor/geometry";
import type { AnyComponent, BatteryVoltage, ComponentType, Rotation, Vec3 } from "./types";

export interface DynamicMaterialSpec {
  /** 전류·전압에 따라 발광(emissive) 또는 색상이 변하는 재질 슬롯명 */
  emissiveSlot?: string;
  /** 저항 색띠 재질 슬롯명 (1~3띠 + 오차띠) */
  colorBandSlots?: readonly string[];
  /** 모터/서보/가변저항/셀렉터 등 회전 애니메이션 대상 재질 슬롯명 */
  rotatableSlot?: string;
  /** 푸시버튼/비상정지/차단기 등 누름·레버 이동 대상 재질 슬롯명 */
  actuatorSlot?: string;
}

export interface Model3dSpec {
  /** public/ 기준 단일 바이너리 GLB 경로 */
  url: string;
  /** 회전 전 바운딩 박스 치수 [가로(X), 높이(Y), 세로(Z)] (단위: mm, 바닥 중심 = [0, 0, 0]) */
  size: Vec3;
  /** CATALOG[type].terminals의 각 단자 이름에 대응하는 3D 로컬 좌표 [x, y, z] (단위: mm) */
  terminals: Record<string, Vec3>;
  /** GLB 내부에 포함된 PBR 재질 슬롯 이름 목록 */
  materials: readonly string[];
  /** 시뮬레이션 상태 시각화 연동용 재질 슬롯 정보 */
  dynamicMaterials?: DynamicMaterialSpec;
  /** 외부 CC-BY 라이선스 출처 표기 (해당 시) */
  credit?: string;
}

const AFICIONADO_CREDIT =
  '"Electronics Components" (https://sketchfab.com/3d-models/electronics-components-2d438fc3577a46f3ab7ad0bf88ab9f32) by Aficionado, CC-BY-4.0';
const ARDUINO_CREDIT =
  '"Arduino Uno" (https://sketchfab.com/3d-models/arduino-uno-775a2bf901a74fd190f175f5f0dcf2d0) by kakaeka, CC-BY-4.0';
const BREADBOARD_CREDIT =
  '"Breadboard Arduino" (https://sketchfab.com/3d-models/breadboard-arduino-e98f8d8a0e284b818f7540f118fb2ab5) by syukurmanhia3, CC-BY-4.0';

/** 배터리 전압(1.5V / 3V / 6V / 9V / 12V / 24V)별 전용 3D 모델 메타데이터 */
export const BATTERY_MODELS_3D: Record<BatteryVoltage, Model3dSpec> = {
  1.5: {
    url: "/models/battery_1_5v.glb",
    size: [19.2, 16.0, 62.5],
    terminals: {
      "+": [-4.5, 6.0, 31.25],
      "-": [4.5, 6.0, 31.25],
    },
    materials: ["Metal_Copper", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red"],
  },
  3: {
    url: "/models/battery_3v.glb",
    size: [34.4, 16.0, 62.5],
    terminals: {
      "+": [-4.5, 6.0, 31.25],
      "-": [4.5, 6.0, 31.25],
    },
    materials: ["Metal_Copper", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red"],
  },
  6: {
    url: "/models/battery_6v.glb",
    size: [64.8, 16.0, 62.5],
    terminals: {
      "+": [-4.5, 6.0, 31.25],
      "-": [4.5, 6.0, 31.25],
    },
    materials: ["Metal_Copper", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red"],
  },
  9: {
    url: "/models/battery_9v.glb",
    size: [26.02, 17.13, 47.87],
    terminals: {
      "+": [-6.4, 8.5, 23.9],
      "-": [6.4, 8.5, 23.9],
    },
    materials: ["Metal_Copper", "Metal_Silver", "Plastic_Black"],
  },
  12: {
    url: "/models/battery_12v.glb",
    size: [125.6, 16.0, 62.5],
    terminals: {
      "+": [-4.5, 6.0, 31.25],
      "-": [4.5, 6.0, 31.25],
    },
    materials: ["Metal_Copper", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red"],
  },
  24: {
    url: "/models/battery_24v.glb",
    size: [78.0, 32.25, 110.1],
    terminals: {
      "+": [4.0, 15.5, 49.0],
      "-": [-6.0, 15.5, 49.0],
    },
    materials: ["Lens_Green", "Metal_Aluminum", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Yellow"],
    dynamicMaterials: { emissiveSlot: "Lens_Green" },
  },
};

/** 27종 전체 ComponentType별 기본 3D 모델 메타데이터 */
export const MODELS_3D: Record<ComponentType, Model3dSpec> = {
  battery: BATTERY_MODELS_3D[9],

  pushButton: {
    url: "/models/pushButton.glb",
    size: [6.2, 8.3, 6.2],
    terminals: {
      "1": [-2.5, 1.0, 0.0],
      "2": [2.5, 1.0, 0.0],
    },
    materials: ["Metal_Silver", "Plastic_Black", "Plastic_Red"],
    dynamicMaterials: { actuatorSlot: "Plastic_Red" },
  },

  slideSwitch: {
    url: "/models/slideSwitch.glb",
    size: [8.59, 3.71, 9.5],
    terminals: {
      "1": [0.0, 1.85, -3.5],
      "2": [0.0, 1.85, 0.0],
    },
    materials: ["Metal_Silver", "Plastic_Black"],
    dynamicMaterials: { actuatorSlot: "Plastic_Black" },
  },

  toggleSwitch: {
    url: "/models/toggleSwitch.glb",
    size: [13.2, 12.0, 33.54],
    terminals: {
      "1": [-4.2, 6.0, -14.5],
      "2": [0.0, 6.0, -14.5],
    },
    materials: ["Metal_Silver", "Plastic_Blue"],
    dynamicMaterials: { actuatorSlot: "Metal_Silver" },
  },

  cds: {
    url: "/models/cds.glb",
    size: [5.1, 13.95, 5.1],
    terminals: {
      "1": [-1.7, 1.5, 0.0],
      "2": [1.7, 1.5, 0.0],
    },
    materials: ["CDS_Track_Orange", "Ceramic_Cream", "Glass_Clear", "Metal_Silver"],
  },

  resistor: {
    url: "/models/resistor.glb",
    size: [10.8, 2.4, 7.2],
    terminals: {
      "1": [-5.0, 0.5, 0.0],
      "2": [5.0, 0.5, 0.0],
    },
    materials: ["Band_Brown", "Band_Gold", "Band_Red", "Metal_Silver", "Resistor_Tan"],
    dynamicMaterials: {
      colorBandSlots: ["Band_Brown", "Band_Red", "Band_Gold"],
    },
  },

  potentiometer: {
    url: "/models/potentiometer.glb",
    size: [24.5, 18.3, 16.0],
    terminals: {
      "1": [-5.0, 2.0, 7.5],
      W: [0.0, 2.0, 7.5],
      "3": [5.0, 2.0, 7.5],
    },
    materials: ["Metal_Brass", "Metal_Silver", "Plastic_Blue"],
    dynamicMaterials: { rotatableSlot: "Metal_Silver" },
  },

  fuse: {
    url: "/models/fuse.glb",
    size: [20.0, 5.1, 5.1],
    terminals: {
      "1": [-9.5, 2.55, 0.0],
      "2": [9.5, 2.55, 0.0],
    },
    materials: ["Glass_Clear", "Metal_Copper", "Metal_Silver"],
    dynamicMaterials: { emissiveSlot: "Metal_Copper" },
  },

  diode: {
    url: "/models/diode.glb",
    size: [6.58, 2.37, 9.91],
    terminals: {
      A: [-2.8, 0.6, -4.5],
      K: [2.8, 0.6, 4.5],
    },
    materials: ["Diode_Stripe", "Metal_Silver", "Plastic_Black"],
  },

  led: {
    url: "/models/led.glb",
    size: [5.37, 5.63, 24.29],
    terminals: {
      A: [-1.27, 2.8, -11.5],
      K: [1.27, 2.8, -10.0],
    },
    materials: ["LED_Lens_Red", "Metal_Silver"],
    dynamicMaterials: { emissiveSlot: "LED_Lens_Red" },
  },

  lamp: {
    url: "/models/lamp.glb",
    size: [26.0, 24.2, 19.0],
    terminals: {
      "1": [-10.5, 5.5, 0.0],
      "2": [10.5, 5.5, 0.0],
    },
    materials: ["Filament_Glow", "Glass_Clear", "Metal_Brass", "Metal_Silver", "Plastic_Black"],
    dynamicMaterials: { emissiveSlot: "Filament_Glow" },
  },

  dcMotor: {
    url: "/models/dcMotor.glb",
    size: [20.0, 15.0, 38.0],
    terminals: {
      "+": [-4.5, 7.5, -18.5],
      "-": [4.5, 7.5, -18.5],
    },
    materials: ["BlackPlastic", "BrownEpoxy", "CopperContacts", "glossmetal", "stainless_steel"],
    dynamicMaterials: { rotatableSlot: "stainless_steel" },
    credit: AFICIONADO_CREDIT,
  },

  buzzer: {
    url: "/models/buzzer.glb",
    size: [12.0, 14.65, 12.0],
    terminals: {
      "+": [-3.8, 1.0, 0.0],
      "-": [3.8, 1.5, 0.0],
    },
    materials: ["Metal_Brass", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_White"],
  },

  servo: {
    url: "/models/servo.glb",
    size: [12.2, 29.0, 23.0],
    terminals: {
      "V+": [0.0, 6.0, -11.2],
      GND: [-2.54, 6.0, -11.2],
      SIG: [2.54, 6.0, -11.2],
    },
    materials: ["SG90_Blue", "Plastic_White"],
    dynamicMaterials: { rotatableSlot: "Plastic_White" },
    credit: AFICIONADO_CREDIT,
  },

  ammeter: {
    url: "/models/ammeter.glb",
    size: [48.0, 23.05, 72.0],
    terminals: {
      "+": [11.0, 22.5, 25.0],
      "-": [-11.0, 22.5, 25.0],
    },
    materials: ["LCD_Screen", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red", "Plastic_White", "Plastic_Yellow"],
  },

  voltmeter: {
    url: "/models/voltmeter.glb",
    size: [48.0, 23.05, 72.0],
    terminals: {
      "+": [11.0, 22.5, 25.0],
      "-": [-11.0, 22.5, 25.0],
    },
    materials: ["LCD_Screen", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_Red", "Plastic_White"],
  },

  selectorSwitch: {
    url: "/models/selectorSwitch.glb",
    size: [30.0, 58.85, 29.0],
    terminals: {
      COM: [0.0, 2.0, 0.0],
      "1": [-8.0, 2.0, 0.0],
      "2": [8.0, 2.0, 0.0],
    },
    materials: ["Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Plastic_White"],
    dynamicMaterials: { rotatableSlot: "Plastic_White" },
  },

  relay: {
    url: "/models/relay.glb",
    size: [22.61, 36.58, 15.27],
    terminals: {
      A1: [-7.5, 3.0, -4.0],
      A2: [-7.5, 3.0, 4.0],
      COM: [0.0, 3.0, 0.0],
      NO: [7.5, 3.0, -4.0],
      NC: [7.5, 3.0, 4.0],
    },
    materials: ["Metal_Silver", "Plastic_Blue"],
  },

  timer: {
    url: "/models/timer.glb",
    size: [21.5, 55.8, 27.5],
    terminals: {
      A1: [-6.0, 2.0, -6.0],
      A2: [6.0, 2.0, -6.0],
      COM: [-2.0, 2.0, 6.0],
      NO: [2.0, 2.0, 6.0],
    },
    materials: ["Lens_Green", "Lens_Red", "Metal_Silver", "Plastic_Black", "Plastic_Blue", "Plastic_LightGray", "Plastic_White"],
    dynamicMaterials: { emissiveSlot: "Lens_Red", rotatableSlot: "Plastic_Blue" },
  },

  pilotLamp: {
    url: "/models/pilotLamp.glb",
    size: [29.0, 46.5, 29.0],
    terminals: {
      "1": [-5.5, 2.0, 0.0],
      "2": [5.5, 2.0, 0.0],
    },
    materials: ["Lens_Green", "Metal_Brass", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray"],
    dynamicMaterials: { emissiveSlot: "Lens_Green" },
  },

  alarm: {
    url: "/models/alarm.glb",
    size: [52.0, 54.0, 52.0],
    terminals: {
      "+": [-8.0, 2.0, 0.0],
      "-": [8.0, 2.0, 0.0],
    },
    materials: ["Lens_Red", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray"],
    dynamicMaterials: { emissiveSlot: "Lens_Red" },
  },

  emergencyStop: {
    url: "/models/emergencyStop.glb",
    size: [40.43, 40.44, 70.39],
    terminals: {
      "1": [-10.0, 12.7, -33.0],
      "2": [10.0, 12.7, -33.0],
    },
    materials: ["Metal_Silver", "Plastic_Black", "Plastic_Red", "Plastic_Yellow"],
    dynamicMaterials: { actuatorSlot: "Plastic_Red" },
  },

  limitSwitch: {
    url: "/models/limitSwitch.glb",
    size: [33.7, 71.0, 18.1],
    terminals: {
      COM: [-7.5, 2.0, 0.0],
      NO: [0.0, 2.0, 0.0],
      NC: [7.5, 2.0, 0.0],
    },
    materials: ["Metal_Brass", "Metal_Silver", "Plastic_Black", "Plastic_Blue"],
    dynamicMaterials: { actuatorSlot: "Plastic_Black" },
  },

  breaker: {
    url: "/models/breaker.glb",
    size: [18.0, 72.0, 59.8],
    terminals: {
      "1": [0.0, 68.0, -8.0],
      "2": [0.0, 4.0, -8.0],
    },
    materials: ["Metal_Silver", "Plastic_Blue", "Plastic_DarkGray", "Plastic_Green", "Plastic_LightGray", "Plastic_White"],
    dynamicMaterials: { actuatorSlot: "Plastic_Blue" },
  },

  capacitor: {
    url: "/models/capacitor.glb",
    size: [4.0, 4.0, 8.5],
    terminals: {
      "+": [-0.75, 2.0, -3.8],
      "-": [0.75, 2.0, -3.8],
    },
    materials: ["Cap_Navy", "Cap_Stripe", "Metal_Silver"],
  },

  contactor: {
    url: "/models/contactor.glb",
    size: [45.0, 77.5, 64.2],
    terminals: {
      A1: [-14.0, 76.0, -18.0],
      A2: [14.0, 76.0, -18.0],
      "1": [-16.5, 66.0, 15.0],
      "2": [-16.5, 8.0, 15.0],
      "13": [5.5, 66.0, 15.0],
      "14": [5.5, 8.0, 15.0],
      "21": [16.5, 66.0, 15.0],
      "22": [16.5, 8.0, 15.0],
    },
    materials: ["Metal_Brass", "Metal_Silver", "Plastic_Black", "Plastic_Blue", "Plastic_DarkGray", "Plastic_Red"],
    dynamicMaterials: { actuatorSlot: "Plastic_Red" },
  },

  thermalRelay: {
    url: "/models/thermalRelay.glb",
    size: [45.0, 64.0, 57.5],
    terminals: {
      "1": [-14.0, 60.0, -8.0],
      "2": [-15.0, 8.0, 26.0],
      "95": [5.0, 8.0, 26.0],
      "96": [15.0, 8.0, 26.0],
    },
    materials: [
      "Metal_Brass",
      "Metal_Copper",
      "Metal_Silver",
      "Plastic_Black",
      "Plastic_Blue",
      "Plastic_Red",
      "Plastic_White",
      "Plastic_Yellow",
    ],
    dynamicMaterials: { actuatorSlot: "Plastic_Red" },
  },

  terminalBlock: {
    url: "/models/terminalBlock.glb",
    size: [9.8, 13.0, 7.3],
    terminals: {
      "IN+": [-2.5, 6.5, -2.8],
      "IN-": [-2.5, 6.5, 2.8],
      "OUT+": [2.5, 6.5, -2.8],
      "OUT-": [2.5, 6.5, 2.8],
    },
    materials: ["Metal_Silver", "Plastic_Blue"],
  },

  arduinoUno: {
    url: "/models/arduinoUno.glb",
    size: [75.49, 11.92, 53.34],
    terminals: {
      D13: [-2.2, 8.0, -23.87],
      D12: [0.32, 8.0, -23.87],
      D11: [2.84, 8.0, -23.87],
      D10: [5.36, 8.0, -23.87],
      D9: [7.88, 8.0, -23.87],
      D8: [10.4, 8.0, -23.87],
      D7: [14.52, 8.0, -24.2],
      D6: [17.06, 8.0, -24.2],
      D5: [19.6, 8.0, -24.2],
      D4: [22.14, 8.0, -24.2],
      D3: [24.68, 8.0, -24.2],
      D2: [27.22, 8.0, -24.2],
      D0: [32.3, 8.0, -24.2],
      "3.3V": [4.46, 8.0, 23.63],
      "5V": [7.0, 8.0, 23.63],
      GND: [9.54, 8.0, 23.63],
      A0: [19.49, 7.7, 23.71],
      A1: [22.03, 7.7, 23.71],
      A2: [24.57, 7.7, 23.71],
      A3: [27.11, 7.7, 23.71],
      A4: [29.65, 7.7, 23.71],
      A5: [32.19, 7.7, 23.71],
    },
    materials: [
      "Arduino_ATmega328P",
      "Arduino_Cap_Left",
      "Arduino_Cap_Right",
      "Arduino_DC_Jack",
      "Arduino_Header_A0_A5",
      "Arduino_Header_D0_D7",
      "Arduino_Header_D8_AREF",
      "Arduino_Header_Power",
      "Arduino_ICSP_Pin",
      "Arduino_PCB",
      "Arduino_Pin_Base",
      "Arduino_USB_Port",
    ],
    credit: ARDUINO_CREDIT,
  },

  mfrc522: {
    url: "/models/mfrc522.glb",
    size: [60.0, 6.5, 40.0],
    terminals: {
      SDA: [-27.5, 6.2, -8.89],
      SCK: [-27.5, 6.2, -6.35],
      MOSI: [-27.5, 6.2, -3.81],
      MISO: [-27.5, 6.2, -1.27],
      IRQ: [-27.5, 6.2, 1.27],
      GND: [-27.5, 6.2, 3.81],
      RST: [-27.5, 6.2, 6.35],
      "3.3V": [-27.5, 6.2, 8.89],
    },
    materials: [
      "Ceramic_Tan",
      "LED_Power",
      "MFRC522_PCB_Top",
      "Metal_Gold",
      "Metal_Silver",
      "PCB_Blue",
      "Plastic_Black",
      "Plastic_DarkGray",
      "Plastic_White",
    ],
    dynamicMaterials: { emissiveSlot: "LED_Power" },
  },

  keypad4x4: {
    url: "/models/keypad4x4.glb",
    size: [69.0, 3.2, 91.08],
    terminals: {
      R1: [-8.89, 1.6, 45.4],
      R2: [-6.35, 1.6, 45.4],
      R3: [-3.81, 1.6, 45.4],
      R4: [-1.27, 1.6, 45.4],
      C1: [1.27, 1.6, 45.4],
      C2: [3.81, 1.6, 45.4],
      C3: [6.35, 1.6, 45.4],
      C4: [8.89, 1.6, 45.4],
    },
    materials: ["Keypad_Face", "Metal_Silver", "Plastic_Black", "Plastic_DarkGray", "Ribbon_Clear"],
  },

  lcd1602: {
    url: "/models/lcd1602_i2c.glb",
    size: [80.0, 19.0, 36.0],
    terminals: {
      GND: [-39.5, 5.2, -3.81],
      VCC: [-39.5, 5.2, -1.27],
      SDA: [-39.5, 5.2, 1.27],
      SCL: [-39.5, 5.2, 3.81],
    },
    materials: [
      "LCD_PCB_Top",
      "LCD_Screen",
      "Metal_Black",
      "Metal_Gold",
      "Metal_Silver",
      "PCB_Black",
      "PCB_Green",
      "Plastic_Black",
      "Plastic_Blue",
      "Plastic_DarkGray",
      "Plastic_White",
    ],
    dynamicMaterials: { emissiveSlot: "LCD_Screen" },
  },
};

/** 보조 하드웨어 파생 모델 (퓨즈 홀더, 기판형 택트 버튼, 기판형 셀렉터 스위치, 3P 단자대, RFID 카드, 브레드보드) */
export const VARIANT_MODELS_3D = {
  fuseHolder: {
    url: "/models/fuse_holder.glb",
    size: [21.6, 5.8, 11.75] as Vec3,
    materials: ["Metal_Silver", "Plastic_Black"] as const,
  },
  pushButtonTactile: {
    url: "/models/pushButton_tactile.glb",
    size: [12.0, 10.63, 13.54] as Vec3,
    materials: ["Metal_Silver", "Plastic_Black", "Plastic_Red"] as const,
  },
  selectorSwitchPcb: {
    url: "/models/selectorSwitch_pcb.glb",
    size: [12.7, 10.26, 8.1] as Vec3,
    materials: ["Metal_Silver", "Plastic_Black"] as const,
  },
  terminalBlock3p: {
    url: "/models/terminalBlock_3p.glb",
    size: [10.5, 13.75, 7.6] as Vec3,
    materials: ["Metal_Silver", "Plastic_Green"] as const,
  },
  rfidCard: {
    url: "/models/rfidCard.glb",
    size: [85.6, 0.85, 54.0] as Vec3,
    materials: ["Plastic_White", "RFID_Card_Front"] as const,
  },
  breadboard: {
    url: "/models/breadboard.glb",
    size: [83.0, 8.5, 55.78] as Vec3,
    materials: ["Breadboard_Body"] as const,
    credit: BREADBOARD_CREDIT,
  },
} as const;

/** 부품 인스턴스의 속성(예: 배터리 전압)에 맞는 3D 모델 스펙을 반환한다 */
export function getModel3dSpec(component: Pick<AnyComponent, "type" | "properties">): Model3dSpec {
  if (component.type === "battery") {
    const v = (component.properties as { voltage: BatteryVoltage }).voltage;
    return BATTERY_MODELS_3D[v] ?? MODELS_3D.battery;
  }
  return MODELS_3D[component.type];
}

/**
 * 로컬 3D 좌표 [x, y, z]를 Y축 기준 90° 단위 시계방향(위에서 내려다볼 때)으로 회전한다.
 * - rot 0 (0°):   [x, y, z]
 * - rot 1 (90°):  [-z, y, x]
 * - rot 2 (180°): [-x, y, -z]
 * - rot 3 (270°): [z, y, -x]
 */
export function rotateVec3Y([x, y, z]: Vec3, rot: Rotation): Vec3 {
  switch (rot) {
    case 0:
      return [x, y, z];
    case 1:
      return [-z, y, x];
    case 2:
      return [-x, y, -z];
    case 3:
      return [z, y, -x];
  }
}

/** 회전 적용 후 부품의 3D 바운딩 박스 크기 [width, height, depth] (mm) */
export function size3dOf(component: Pick<AnyComponent, "type" | "properties" | "rot">): Vec3 {
  const [w, h, d] = getModel3dSpec(component).size;
  return component.rot % 2 === 0 ? [w, h, d] : [d, h, w];
}

/**
 * 부품의 3D 월드 중심 좌표 [X, Y, Z] (mm)를 계산한다.
 * `position3d`가 지정되어 있으면 그대로 쓰고, 없으면 2D 격자 중심을 보드 중앙 기준 3D 평면(Y=0)으로 변환한다.
 */
export function componentWorldPosition3d(component: AnyComponent, mmPerGrid = 10): Vec3 {
  if (component.position3d) return component.position3d;
  const { w, h } = sizeOf(component);
  const centerX = component.x + w / 2 - BOARD.cols / 2;
  const centerZ = component.y + h / 2 - BOARD.rows / 2;
  return [centerX * mmPerGrid, 0, centerZ * mmPerGrid];
}

/** 부품의 특정 단자(terminal)가 위치한 3D 월드 좌표 [X, Y, Z] (mm)를 반환한다 */
export function terminalWorldPosition3d(component: AnyComponent, terminal: string, mmPerGrid = 10): Vec3 {
  const spec = getModel3dSpec(component);
  const local = spec.terminals[terminal];
  if (!local) {
    throw new Error(`Unknown terminal "${terminal}" on component type "${component.type}"`);
  }
  const [wx, wy, wz] = componentWorldPosition3d(component, mmPerGrid);
  const [rx, ry, rz] = rotateVec3Y(local, component.rot);
  return [wx + rx, wy + ry, wz + rz];
}
