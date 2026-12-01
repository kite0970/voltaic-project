import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { exportAllSmartLockSvgs } from "../../../scripts/export_smartlock_2d_svgs";
import { canPlace } from "../editor/geometry";
import { routeWires } from "../editor/wiring";
import { DRAWINGS } from "../drawings";
import { PROJECTS } from "../projects";
import { SMART_LOCK_STEPS, evaluateSmartDoorLockReadiness } from "../smartDoorLock";
import { TEMPLATES } from "../templates";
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

describe("왼쪽 삼성 도어락 시연대 배선 완료 판정 (evaluateSmartDoorLockReadiness)", () => {
  it("일반 회로(arduinoUno 없음)는 도어락 실험으로 판정하지 않는다", () => {
    const basicDoc = TEMPLATES.find((t) => !t.id.startsWith("smart-lock"))!.build();
    const readiness = evaluateSmartDoorLockReadiness(basicDoc, simulate(basicDoc));
    expect(readiness.isDoorLockExperiment).toBe(false);
    expect(readiness.ready).toBe(false);
    expect(readiness.doorMode).toBe("offline");
  });

  it("SL-101(서보 미배치)은 도어락 실험이지만 시연대 오프라인 대기 상태다", () => {
    const step1 = SMART_LOCK_STEPS[0].build("locked");
    const readiness = evaluateSmartDoorLockReadiness(step1, simulate(step1));
    expect(readiness.isDoorLockExperiment).toBe(true);
    expect(readiness.ready).toBe(false);
    expect(readiness.doorMode).toBe("offline");
    expect(readiness.progressPct).toBeLessThan(100);
    expect(readiness.modules.find((m) => m.id === "servo")?.present).toBe(false);
  });

  it("SL-102 ~ SL-105 정상 배선 시 ready=true, progressPct=100이며 locked/unlocked/denied 상태를 동기화한다", () => {
    for (const stage of SMART_LOCK_STEPS.slice(1)) {
      for (const state of ["locked", "unlocked", "denied"] as const) {
        const d = stage.build(state);
        const readiness = evaluateSmartDoorLockReadiness(d, simulate(d));
        expect(readiness.isDoorLockExperiment, `${stage.drawingNo} ${state}`).toBe(true);
        expect(readiness.ready, `${stage.drawingNo} ${state}`).toBe(true);
        expect(readiness.progressPct, `${stage.drawingNo} ${state}`).toBe(100);
        expect(readiness.doorMode, `${stage.drawingNo} ${state}`).toBe(state);
      }
    }
  });

  it("SL-105에서 배선 1개(서보 SIG 또는 RFID SDA)를 끊으면 즉시 오프라인 전환 및 누락 핀을 보고한다", () => {
    const cutServoSig = SMART_LOCK_STEPS[4].build("unlocked");
    cutServoSig.wires = cutServoSig.wires.filter((w) => !(w.from.terminal === "D6" || w.to.terminal === "SIG"));
    const rServo = evaluateSmartDoorLockReadiness(cutServoSig, simulate(cutServoSig));
    expect(rServo.ready).toBe(false);
    expect(rServo.doorMode).toBe("offline");
    expect(rServo.modules.find((m) => m.id === "servo")?.missingPins).toContain("U1:D6↔SV1:SIG");

    const cutRfidSda = SMART_LOCK_STEPS[4].build("unlocked");
    cutRfidSda.wires = cutRfidSda.wires.filter((w) => !(w.from.terminal === "D10" || w.to.terminal === "SDA" && w.to.component === "RFID1"));
    const rRfid = evaluateSmartDoorLockReadiness(cutRfidSda, simulate(cutRfidSda));
    expect(rRfid.ready).toBe(false);
    expect(rRfid.doorMode).toBe("offline");
    expect(rRfid.modules.find((m) => m.id === "rfid")?.missingPins).toContain("U1:D10↔RFID1:SDA");
  });

  it("SL-104에서 MFRC522 3.3V를 5V로 오배선하면 과전압으로 도어락 가동을 차단한다", () => {
    const miswired = SMART_LOCK_STEPS[3].build("unlocked");
    miswired.wires = miswired.wires.map((w) =>
      w.from.terminal === "3.3V" ? { ...w, from: { ...w.from, terminal: "5V" } } : w,
    );
    const readiness = evaluateSmartDoorLockReadiness(miswired, simulate(miswired));
    expect(readiness.ready).toBe(false);
    expect(readiness.doorMode).toBe("offline");
    expect(readiness.modules.find((m) => m.id === "rfid")?.healthy).toBe(false);
  });

  it("아두이노 전원이 OFF이면 배선이 완결돼 있어도 도어락은 오프라인 대기 상태다", () => {
    const poweredOff = SMART_LOCK_STEPS[4].build("unlocked");
    const uno = poweredOff.components.find((c): c is Extract<AnyComponent, { type: "arduinoUno" }> => c.type === "arduinoUno")!;
    uno.properties.powerOn = false;
    const readiness = evaluateSmartDoorLockReadiness(poweredOff, simulate(poweredOff));
    expect(readiness.isDoorLockExperiment).toBe(true);
    expect(readiness.ready).toBe(false);
    expect(readiness.doorMode).toBe("offline");
  });
});
