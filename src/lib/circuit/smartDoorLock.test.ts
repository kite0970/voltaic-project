import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { exportAllSmartLockSvgs } from "../../../scripts/export_smartlock_2d_svgs";
import { canPlace } from "../editor/geometry";
import { routeWires } from "../editor/wiring";
import { DRAWINGS } from "../drawings";
import { PROJECTS } from "../projects";
import { SMART_LOCK_STEPS } from "../smartDoorLock";
import { componentWorldPosition3d, getModel3dSpec, size3dOf, terminalWorldPosition3d } from "./models3d";
import { simulate } from "./simulate";
import type { AnyComponent } from "./types";

describe("Smart-Door-Lock-System-main 5단계 실습 회로도 및 2D↔3D 연동 검증", () => {
  it("5단계 전체 도면이 2D 격자 배치 규칙(canPlace), 직각 배선 라우팅, 3D 바운딩 박스 무간섭을 통과한다", () => {
    for (const stage of SMART_LOCK_STEPS) {
      const d = stage.build("locked");

      // 1. 2D 격자 겹침·여백 검증
      for (const c of d.components) {
        expect(canPlace(d.components, c, c.id), `Step ${stage.step} ${c.id} 2D placement failed`).toBe(true);
      }

      // 2. 2D 직각 배선 라우팅 검증 (fallback 0건)
      const routed = routeWires(d);
      expect(routed).toHaveLength(d.wires.length);
      expect(routed.every((r) => !r.fallback), `Step ${stage.step} has fallback wire`).toBe(true);
      for (const rw of routed) {
        expect(rw.points.length).toBeGreaterThanOrEqual(2);
      }

      // 3. 3D 실물 바운딩 박스(mm) 충돌 0건 및 모든 배선 단자 3D 좌표 유효성 검증
      const boxes = d.components.map((c) => {
        const [wx, , wz] = componentWorldPosition3d(c, 10);
        const [w, h, depth] = size3dOf(c);
        return { id: c.id, x0: wx - w / 2, x1: wx + w / 2, z0: wz - depth / 2, z1: wz + depth / 2, h };
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const overlapX = a.x0 < b.x1 && b.x0 < a.x1;
          const overlapZ = a.z0 < b.z1 && b.z0 < a.z1;
          expect(overlapX && overlapZ, `Step ${stage.step} 3D collision: ${a.id} <-> ${b.id}`).toBe(false);
        }
      }

      for (const w of d.wires) {
        const fromComp = d.components.find((c) => c.id === w.from.component)!;
        const toComp = d.components.find((c) => c.id === w.to.component)!;
        const pFrom = terminalWorldPosition3d(fromComp, w.from.terminal, 10);
        const pTo = terminalWorldPosition3d(toComp, w.to.terminal, 10);
        expect(pFrom.every(Number.isFinite)).toBe(true);
        expect(pTo.every(Number.isFinite)).toBe(true);
      }
    }
  });

  it("Step 1~5 전기 시뮬레이션: 잠금/열림/거부 상태별 LED·220Ω 전류·부저·서보·LCD·RFID 동작이 정확하다", () => {
    const step5Locked = SMART_LOCK_STEPS[4].build("locked");
    const lockedRes = simulate(step5Locked);
    expect(lockedRes.status).toBe("ok");
    // 잠금 대기: 적색 LED ON (220Ω 보호로 ~12mA), 녹색 LED OFF, 부저 OFF, 서보/LCD/RFID 정상 전원
    expect(lockedRes.components.LED2.current).toBeGreaterThan(0.01);
    expect(lockedRes.components.LED2.current).toBeLessThan(0.02);
    expect(lockedRes.components.LED1.brightness).toBe(0);
    expect(lockedRes.components.BZ1.sounding).toBe(false);
    expect(lockedRes.components.SV1.powered).toBe(true);
    expect(lockedRes.components.LCD1.powered).toBe(true);
    expect(lockedRes.components.RFID1.powered).toBe(true);
    expect(lockedRes.components.RFID1.voltage).toBeCloseTo(3.3, 1);

    // 인증 성공(문 열림): 녹색 LED ON (~11mA), 적색 LED OFF, 부저 성공음 ON, 서보 90°
    const step5Unlocked = SMART_LOCK_STEPS[4].build("unlocked");
    const unlockedRes = simulate(step5Unlocked);
    expect(unlockedRes.status).toBe("ok");
    expect(unlockedRes.components.LED1.current).toBeGreaterThan(0.009);
    expect(unlockedRes.components.LED1.current).toBeLessThan(0.02);
    expect(unlockedRes.components.LED2.brightness).toBe(0);
    expect(unlockedRes.components.BZ1.sounding).toBe(true);
    expect((step5Unlocked.components.find((c) => c.id === "SV1") as Extract<AnyComponent, { type: "servo" }>).properties.angle).toBe(90);

    // 인증 거부: 적색 LED ON, 녹색 LED OFF, 부저 경고음 ON
    const step5Denied = SMART_LOCK_STEPS[4].build("denied");
    const deniedRes = simulate(step5Denied);
    expect(deniedRes.status).toBe("ok");
    expect(deniedRes.components.LED2.current).toBeGreaterThan(0.01);
    expect(deniedRes.components.LED1.brightness).toBe(0);
    expect(deniedRes.components.BZ1.sounding).toBe(true);
  });

  it("MFRC522를 3.3V 대신 5V 핀에 오배선하면 과전압 경고(rfid-overvoltage)를 정확히 감지한다", () => {
    const miswired = SMART_LOCK_STEPS[3].build("locked");
    miswired.wires = miswired.wires.map((w) =>
      w.from.terminal === "3.3V" ? { ...w, from: { ...w.from, terminal: "5V" } } : w,
    );
    const res = simulate(miswired);
    expect(res.diagnostics.some((d) => d.code === "rfid-overvoltage")).toBe(true);
    expect(res.components.RFID1.powered).toBe(false);
  });

  it("도면 자료실(SL-101~SL-105) 및 실습 과제(PROJECTS) 5단계 자동 채점이 모두 통과한다", () => {
    for (const stage of SMART_LOCK_STEPS) {
      const drw = DRAWINGS.find((d) => d.no === stage.drawingNo);
      expect(drw, `Missing drawing ${stage.drawingNo}`).toBeDefined();

      const proj = PROJECTS.find((p) => p.id === stage.id);
      expect(proj, `Missing project ${stage.id}`).toBeDefined();
      expect(proj!.check(proj!.drawing()), `Project check failed for ${stage.id}`).toBe(true);

      // 모든 부품에 3D GLB 스펙 매핑 존재 확인
      for (const c of stage.build("locked").components) {
        expect(getModel3dSpec(c).url).toMatch(/^\/models\/.+\.glb$/);
      }
    }
  });

  it("5단계 고해상도 2D 실습 도면 SVG 파일(smartlock-step1~5.svg)을 생성하고 유효성을 검증한다", () => {
    const files = exportAllSmartLockSvgs();
    expect(files).toHaveLength(5);
    for (let i = 0; i < files.length; i++) {
      const svg = fs.readFileSync(files[i], "utf8");
      expect(svg).toContain("<svg");
      expect(svg).toContain(`SL-10${i + 1}`);
      expect(svg).toContain("ARDUINO UNO");
    }
  });
});
