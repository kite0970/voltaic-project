import type { AnyComponent, CircuitDoc } from "./circuit/types";
import { SEED_POSTS } from "./community";
import { projectById } from "./projects";
import { doc, part, wires } from "./templates";

/**
 * 엔지니어 고장 찾기: 겉보기엔 멀쩡한 회로에 숨은 고장이 하나 있다.
 * 테스터기(전압·저항·통전)로 재서 고장 난 부품을 고른다.
 */

export interface FaultProblem {
  id: string;
  title: string;
  /** 현장에서 들은 증상 */
  symptom: string;
  doc(): CircuitDoc;
  answer: string;
  /** 틀렸을 때 측정 힌트 */
  hint: string;
  why: string;
}

/** 회로의 한 부품에 숨은 고장을 넣는다 */
function broken(d: CircuitDoc, id: string, fault: "open" | "short"): CircuitDoc {
  return { ...d, components: d.components.map((c) => (c.id === id ? ({ ...c, fault } as AnyComponent) : c)) };
}

const post = (id: string) => SEED_POSTS.find((p) => p.id === id)!.doc;

export const FAULTS: FaultProblem[] = [
  {
    id: "led-dark",
    title: "표시등 LED가 안 켜져요",
    symptom: "9V 전원 표시 회로. 스위치는 ON인데 LED가 꺼져 있어요. 겉으로 보기엔 부품이 다 멀쩡해요.",
    doc: () => broken(post("seed-indicator"), "F1", "open"),
    answer: "F1",
    hint: "전원을 켠 채로 각 부품 양단 전압을 재 보세요. 끊긴 부품에는 전원 전압이 다 걸려요.",
    why: "F1 양단에 9V가 걸립니다 — 퓨즈 내부 단선. 겉모양이 멀쩡해도 퓨즈는 저항(통전)으로 확인해야 해요.",
  },
  {
    id: "pilot-off",
    title: "운전 표시등이 안 들어와요",
    symptom: "12V 토글 스위치를 올렸는데 표시등이 꺼져 있어요.",
    doc: () =>
      broken(
        doc(
          [part("battery", "BT1", 10, 17, { voltage: 12 }), part("toggleSwitch", "SW1", 20, 9), part("pilotLamp", "PL1", 32, 9)],
          wires("BT1:+ SW1:1", "SW1:2 PL1:1", "PL1:2 BT1:-"),
        ),
        "SW1",
        "open",
      ),
    answer: "SW1",
    hint: "스위치 양단 전압을 재 보세요. 닫힌 스위치라면 0V여야 해요.",
    why: "ON 상태인데 SW1 양단에 12V — 접점 마모로 붙지 않는 스위치예요.",
  },
  {
    id: "motor-short",
    title: "모터가 안 돌고 저항이 뜨거워요",
    symptom: "6V 모터 회로(전류 제한 저항 10Ω 직렬). 스위치를 켜도 모터가 멈춰 있고, 저항만 뜨거워요.",
    doc: () =>
      broken(
        doc(
          [
            part("battery", "BT1", 8, 17, { voltage: 6 }),
            part("toggleSwitch", "SW1", 16, 8),
            part("resistor", "R1", 25, 8, { resistance: 10, ratedW: 5 }),
            part("dcMotor", "M1", 35, 12),
          ],
          wires("BT1:+ SW1:1", "SW1:2 R1:1", "R1:2 M1:+", "M1:- BT1:-"),
        ),
        "M1",
        "short",
      ),
    answer: "M1",
    hint: "전원을 켠 채 R1과 M1 양단 전압을 비교하거나, Ω 모드로 M1을 재 보세요. 정상 모터는 약 20Ω이에요.",
    why: "M1 양단이 0V, 저항이 거의 0Ω — 권선 단락이에요. 전압이 전부 R1에 걸려 R1이 열을 내요.",
  },
  {
    id: "led-burn",
    title: "LED가 너무 밝다가 금방 나가요",
    symptom: "9V LED 회로. LED를 새로 바꿔도 너무 밝고 금방 망가져요.",
    doc: () => broken(post("seed-led-resistor"), "R1", "short"),
    answer: "R1",
    hint: "Ω 모드로 저항 R1 양단을 재 보세요. 표시값은 470Ω인데…",
    why: "R1이 0Ω에 가깝게 단락 — 전류 제한이 안 돼서 LED가 과전류로 망가져요.",
  },
  {
    id: "mc-nostart",
    title: "기동 버튼을 눌러도 MC가 안 붙어요",
    symptom: "24V 부하 기동반. 정지 표시등(RL)은 켜져 있는데 기동 버튼을 눌러도 MC가 동작하지 않아요.",
    doc: () => broken(post("seed-mc-start"), "PB2", "open"),
    answer: "PB2",
    hint: "제어회로 직렬 b접점(비상정지 → 정지 버튼)의 양단 전압을 차례로 재 보세요.",
    why: "정지 버튼 PB2(b접점) 양단에 24V — 눌리지 않았는데 열려 있는 불량 접점이에요.",
  },
  {
    id: "divider-high",
    title: "분압 출력이 9V가 나와요",
    symptom: "3V가 나와야 하는 전압 분배기인데 전압계가 9V를 가리켜요.",
    doc: () => broken(projectById("divider")!.drawing(), "R1", "short"),
    answer: "R1",
    hint: "R1·R2 양단 전압을 각각 재 보세요. 분압이면 둘 다 0이 아니어야 해요.",
    why: "R1 양단이 0V — 단락돼서 전압이 전부 R2에 걸려요.",
  },
  {
    id: "lamp-one",
    title: "표시등 하나만 안 켜져요",
    symptom: "셀렉터를 1번에 두면 녹색 표시등이 켜져야 하는데 안 켜져요. 2번 경보기는 정상이에요.",
    doc: () => broken(projectById("selector")!.drawing(), "PL1", "open"),
    answer: "PL1",
    hint: "셀렉터 1번 상태에서 PL1 양단 전압을 재 보세요. 전압이 있는데 안 켜지면…",
    why: "PL1 양단에 12V가 있는데 불이 안 들어와요 — 램프 단선이에요.",
  },
  {
    id: "hold-fail",
    title: "버튼을 떼면 램프가 꺼져요",
    symptom: "자기유지 회로. ON 버튼을 누르는 동안만 켜지고, 떼면 바로 꺼져요. 부품은 모두 정상이래요.",
    doc: () => {
      const d = projectById("self-hold")!.drawing();
      // 자기유지 접점(K1 NO → A1) 배선이 빠진 시공 불량
      return { ...d, wires: d.wires.filter((w) => !(w.from.component === "K1" && w.from.terminal === "NO")) };
    },
    answer: "K1",
    hint: "도면을 보세요. PB1과 병렬로 있어야 할 접점이 있나요?",
    why: "K1의 a접점(NO)이 어디에도 연결돼 있지 않아요 — 자기유지 배선 누락. 오결선·누락도 고장 찾기의 단골이에요.",
  },
];
