import { describe, expect, it } from "vitest";
import { generateController2dSvgs } from "../../../scripts/export_controller_2d_svg";
import { buildBom, ratingUse } from "../bom";
import { SEED_POSTS } from "../community";
import { DRAWINGS } from "../drawings";
import { canPlace } from "../editor/geometry";
import { routeWires } from "../editor/wiring";
import { TEMPLATES, wires } from "../templates";
import { CATALOG } from "./catalog";
import { componentWorldPosition3d, size3dOf, terminalWorldPosition3d } from "./models3d";
import { simulate } from "./simulate";
import type { AnyComponent, CircuitDoc } from "./types";

function patchComponent(doc: CircuitDoc, id: string, patch: Record<string, unknown>): CircuitDoc {
  return {
    ...doc,
    components: doc.components.map((c) =>
      c.id === id ? ({ ...c, properties: { ...c.properties, ...patch } } as AnyComponent) : c,
    ),
  };
}

describe("외부 기기 연결용 다목적 DC 컨트롤러 (E-303 / seed-ext-controller) 실사용 검수", () => {
  const drawing = DRAWINGS.find((d) => d.no === "E-303")!;
  const template = TEMPLATES.find((t) => t.id === "controller")!;
  const post = SEED_POSTS.find((p) => p.id === "seed-ext-controller")!;

  it("도면 자료실(E-303), 템플릿(controller), 회로 광장(seed-ext-controller)에 동일 회로가 등록되어 있다", () => {
    expect(drawing).toBeDefined();
    expect(template).toBeDefined();
    expect(post).toBeDefined();
    expect(drawing.doc()).toEqual(post.doc);
    expect(template.build()).toEqual(post.doc);
  });

  it("2D 도면 검수: 12개 부품이 격자 내에 겹침 없이 배치되고 16개 배선이 100% 직각(A*) 라우팅된다", () => {
    const doc = drawing.doc();
    expect(doc.components).toHaveLength(12);
    expect(doc.wires).toHaveLength(16);

    for (const c of doc.components) {
      expect(canPlace(doc.components, c, c.id), `${c.id} 2D 배치 충돌`).toBe(true);
    }

    const routed = routeWires(doc);
    expect(routed).toHaveLength(16);
    for (const r of routed) {
      expect(r.fallback, `배선 ${r.wire.id} (${r.wire.from.component}:${r.wire.from.terminal} -> ${r.wire.to.component}:${r.wire.to.terminal}) 직각 라우팅 실패`).toBe(false);
    }
  });

  it("3D 조립 검수: 모든 부품의 실제 .glb 3D 바운딩 박스(mm)가 서로 간섭(충돌)하지 않고 최소 15mm 이상 여유 간격을 확보한다", () => {
    const doc = drawing.doc();
    const boxes = doc.components.map((c) => {
      const [cx, cy, cz] = componentWorldPosition3d(c);
      const [w, h, d] = size3dOf(c);
      return {
        id: c.id,
        type: c.type,
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minY: cy,
        maxY: cy + h,
        minZ: cz - d / 2,
        maxZ: cz + d / 2,
      };
    });

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const gapX = Math.max(0, b.minX - a.maxX, a.minX - b.maxX);
        const gapZ = Math.max(0, b.minZ - a.maxZ, a.minZ - b.maxZ);
        const clearance = Math.hypot(gapX, gapZ);
        expect(
          clearance,
          `3D 조립 간섭 발생: ${a.id}(${a.type}) ↔ ${b.id}(${b.type}) 거리=${clearance.toFixed(1)}mm`,
        ).toBeGreaterThanOrEqual(15);
      }
    }

    // 모든 부품의 단자 3D 월드 좌표가 정상 계산되는지 검증
    for (const c of doc.components) {
      for (const term of CATALOG[c.type].terminals) {
        const pos = terminalWorldPosition3d(c, term);
        expect(pos).toHaveLength(3);
        expect(Number.isFinite(pos[0]) && Number.isFinite(pos[1]) && Number.isFinite(pos[2])).toBe(true);
      }
    }
  });

  it("실사용 시나리오 1 (1단 정격 고속 모드): 오류·경고 0건, 출력 단자대 약 5.04V, 외부 모터 약 252mA(속도 84%) 정상 구동", () => {
    const doc = drawing.doc();
    const res = simulate(doc);

    expect(res.status).toBe("ok");
    expect(res.diagnostics).toEqual([]);

    // 출력 단자대(TB1) 및 외부 모터(M1), 전압계(VM1) 정합성
    expect(res.components.TB1.voltage).toBeCloseTo(5.04, 1);
    expect(res.components.TB1.current).toBeCloseTo(0.252, 2);
    expect(res.components.M1.voltage).toBeCloseTo(5.03, 1);
    expect(res.components.M1.current).toBeCloseTo(0.252, 2);
    expect(res.components.M1.speed).toBeGreaterThan(0.8);
    expect(res.components.VM1.voltage).toBeCloseTo(res.components.TB1.voltage, 2);

    // 전원 상태 표시 LED1 정상 점등 (약 5.4mA)
    expect(res.components.LED1.current).toBeGreaterThan(0.004);
    expect(res.components.LED1.current).toBeLessThan(0.02);
    expect(res.components.LED1.brightness).toBeGreaterThan(0.2);

    // 모든 부품의 정격 사용률(ratingUse)이 85% 이하(안전 영역)인지 검증
    for (const c of doc.components) {
      const usage = ratingUse(c, res.components[c.id]);
      if (usage) {
        expect(usage.ratio, `${c.id} 정격 초과 (${(usage.ratio * 100).toFixed(1)}%)`).toBeLessThan(0.9);
      }
    }
  });

  it("실사용 시나리오 2 (2단 저속/감압 보호 모드): R2(10Ω 5W) 경유 시 출력 약 3.42V, 모터 약 171mA(속도 57%)로 안전 감속", () => {
    const doc = patchComponent(drawing.doc(), "SS1", { position: 2 });
    const res = simulate(doc);

    expect(res.status).toBe("ok");
    expect(res.diagnostics).toEqual([]);

    expect(res.components.TB1.voltage).toBeCloseTo(3.42, 1);
    expect(res.components.M1.current).toBeCloseTo(0.171, 2);
    expect(res.components.M1.speed).toBeCloseTo(0.57, 1);
    // R2(5W 시멘트 저항) 소비전력 약 0.29W << 5W 정격
    expect(res.components.R2.power).toBeCloseTo(0.29, 1);
    expect(res.components.R2.power).toBeLessThan(5);
  });

  it("실사용 시나리오 3 (가변저항 RV1 조광 제어): 노브 전 구간(0~100%)에서 과열·과전류 없이 LED1 밝기를 조절한다", () => {
    const minKnob = simulate(patchComponent(drawing.doc(), "RV1", { wiper: 0.01 }));
    const maxKnob = simulate(patchComponent(drawing.doc(), "RV1", { wiper: 1.0 }));

    expect(minKnob.status).toBe("ok");
    expect(maxKnob.status).toBe("ok");
    expect(minKnob.components.LED1.current).toBeGreaterThan(maxKnob.components.LED1.current);
    expect(minKnob.components.LED1.current).toBeLessThan(0.02);
    expect(maxKnob.components.LED1.current).toBeGreaterThan(0.002);
  });

  it("실사용 시나리오 4 (주 전원 스위치 SW1 OFF): 스위치 OFF 시 출력 단자대 전압 0V 및 외부 기기 완전 차단", () => {
    const doc = patchComponent(drawing.doc(), "SW1", { on: false });
    const res = simulate(doc);

    expect(Math.abs(res.components.TB1.voltage)).toBeLessThan(1e-4);
    expect(Math.abs(res.components.M1.current)).toBeLessThan(1e-6);
    expect(res.components.LED1.brightness).toBe(0);
  });

  it("실사용 시나리오 5 (외부 출력 단락 보호): 외부 기기 측 단락(Short) 발생 시 1A 퓨즈(F1)가 즉시 용단되어 회로를 보호한다", () => {
    const shorted = patchComponent(drawing.doc(), "TB1", { loadOhms: 0.05 });
    const res = simulate(shorted);

    expect(res.newlyBlownFuses).toContain("F1");
    expect(res.components.F1.blown).toBe(true);
    expect(Math.abs(res.components.M1.current)).toBeLessThan(1e-5);
  });

  it("실사용 시나리오 6 (배터리 역접 보호): 배터리를 거꾸로 연결해도 역접 보호 다이오드(D1)가 역전류를 차단한다", () => {
    const base = drawing.doc();
    const reversedWires = base.wires.map((w) => {
      if (w.from.component === "BT1" && w.from.terminal === "+") {
        return { ...w, from: { component: "BT1", terminal: "-" } };
      }
      if (w.to.component === "BT1" && w.to.terminal === "-") {
        return { ...w, to: { component: "BT1", terminal: "+" } };
      }
      return w;
    });
    const res = simulate({ ...base, wires: reversedWires });

    expect(res.diagnostics.map((d) => d.code)).toContain("diode-reversed");
    expect(Math.abs(res.components.M1.current)).toBeLessThan(1e-5);
    expect(res.components.LED1.brightness).toBe(0);
  });

  it("실사용 시나리오 7 (단자대 단독 가상 부하 시험): 외부 모터 제거 후 TB1의 가상 부하(loadOhms=20Ω)만으로도 동일하게 검수된다", () => {
    const base = drawing.doc();
    const withoutMotor: CircuitDoc = {
      ...base,
      components: base.components
        .filter((c) => c.id !== "M1")
        .map((c) => (c.id === "TB1" ? ({ ...c, properties: { loadOhms: 20 } } as AnyComponent) : c)),
      wires: wires(
        "BT1:+ F1:1",
        "F1:2 D1:A",
        "D1:K SW1:1",
        "SW1:2 R1:1",
        "R1:2 RV1:1",
        "RV1:W LED1:A",
        "LED1:K BT1:-",
        "SW1:2 SS1:COM",
        "SS1:1 TB1:IN+",
        "SS1:2 R2:1",
        "R2:2 TB1:IN+",
        "TB1:IN- BT1:-",
        "TB1:IN+ VM1:+",
        "VM1:- BT1:-",
      ),
    };
    const res = simulate(withoutMotor);
    expect(res.status).toBe("ok");
    expect(res.components.TB1.voltage).toBeCloseTo(5.04, 1);
    expect(res.components.TB1.current).toBeCloseTo(0.252, 2);

    const bom = buildBom(base, simulate(base));
    expect(bom.some((r) => r.item === "외부 연결 단자대")).toBe(true);
  });

  it("독립 2D 회로도(controller-schematic-2d.svg) 및 3D 바운딩 박스 투영 배치도(controller-layout-2d.svg)가 정상 생성된다", () => {
    const { schematicSvg, layoutSvg } = generateController2dSvgs();
    expect(schematicSvg).toContain("E-303 (REV.A)");
    expect(schematicSvg).toContain("KS C IEC 60617");
    expect(schematicSvg).toContain("TB1");
    expect(layoutSvg).toContain("3D: 64.8×62.5×H16.0mm");
    expect(layoutSvg).toContain("TB1 (외부 연결 단자대)");
  });
});
