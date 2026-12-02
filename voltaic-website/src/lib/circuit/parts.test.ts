import { describe, expect, it } from "vitest";
import { SEED_POSTS } from "../community";
import { doc, part, wires } from "../templates";
import { simulate } from "./simulate";

const codes = (r: ReturnType<typeof simulate>) => r.diagnostics.map((d) => d.code);

describe("추가 부품", () => {
  it("3V + 꼬마전구: 저항 없이 정상, 정격 근처 밝기", () => {
    const d = doc([part("battery", "BT1", 0, 0, { voltage: 3 }), part("lamp", "L1", 0, 0)], wires("BT1:+ L1:1", "L1:2 BT1:-"));
    const r = simulate(d);
    expect(r.status).toBe("ok");
    expect(r.components.L1.current).toBeCloseTo(3 / (10 + 0.3), 4);
    expect(r.components.L1.brightness).toBeGreaterThan(0.8);
  });

  it("왕초보용 이상적인 배터리: 3V 꼬마전구는 정확히 3V·0.3A·0.9W", () => {
    const d = doc([part("battery", "BT1", 0, 0, { voltage: 3 }), part("lamp", "L1", 0, 0)], wires("BT1:+ L1:1", "L1:2 BT1:-"));
    const r = simulate(d, { idealBattery: true });
    expect(r.summary.voltage).toBeCloseTo(3, 4);
    expect(r.summary.current).toBeCloseTo(0.3, 4);
    expect(r.summary.power).toBeCloseTo(0.9, 4);
  });

  it("1.5V면 꼬마전구가 어두워진다", () => {
    const d = doc([part("battery", "BT1", 0, 0, { voltage: 1.5 }), part("lamp", "L1", 0, 0)], wires("BT1:+ L1:1", "L1:2 BT1:-"));
    expect(simulate(d).components.L1.brightness).toBeLessThan(0.5);
  });

  it("9V에 꼬마전구를 바로 연결하면 과전압 경고", () => {
    const d = doc([part("battery", "BT1", 0, 0, { voltage: 9 }), part("lamp", "L1", 0, 0)], wires("BT1:+ L1:1", "L1:2 BT1:-"));
    expect(codes(simulate(d))).toContain("lamp-overvoltage");
  });

  it("다이오드는 정방향 0.7V 강하, 역방향은 막고 단선 오류 대신 방향 경고", () => {
    const fwd = doc(
      [part("battery", "BT1", 0, 0), part("diode", "D1", 0, 0), part("resistor", "R1", 0, 0, { resistance: 470 }), part("led", "LED1", 0, 0)],
      wires("BT1:+ D1:A", "D1:K R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
    );
    const r = simulate(fwd);
    expect(r.status).toBe("ok");
    expect(r.components.D1.voltage).toBeCloseTo(0.7, 1);

    const rev = { ...fwd, wires: wires("BT1:+ D1:K", "D1:A R1:1", "R1:2 LED1:A", "LED1:K BT1:-") };
    const rr = simulate(rev);
    expect(codes(rr)).toContain("diode-reversed");
    expect(codes(rr)).not.toContain("open-circuit");
    expect(rr.components.LED1.brightness).toBeLessThan(0.001);
  });

  it("전류계는 직렬 전류를, 전압계는 병렬 전압을 거의 그대로 잰다", () => {
    const d = doc(
      [part("battery", "BT1", 0, 0, { voltage: 6 }), part("ammeter", "AM1", 0, 0), part("resistor", "R1", 0, 0, { resistance: 1000 }), part("voltmeter", "VM1", 0, 0)],
      wires("BT1:+ AM1:+", "AM1:- R1:1", "R1:2 BT1:-", "R1:1 VM1:+", "VM1:- R1:2"),
    );
    const r = simulate(d);
    expect(r.status).toBe("ok");
    expect(r.components.AM1.current).toBeCloseTo(6 / 1000.6, 5);
    expect(r.components.VM1.voltage).toBeCloseTo(r.components.R1.voltage, 6);
  });
});

describe("시퀀스 부품", () => {
  const selfHold = (props: { on?: boolean; off?: boolean; energized?: boolean }) =>
    doc(
      [
        part("battery", "BT1", 0, 0, { voltage: 12 }),
        part("pushButton", "PB2", 0, 0, { nc: true, pressed: !!props.off }),
        part("pushButton", "PB1", 0, 0, { pressed: !!props.on }),
        part("relay", "K1", 0, 0, { energized: !!props.energized }),
        part("pilotLamp", "PL1", 0, 0),
      ],
      wires("BT1:+ PB2:1", "PB2:2 PB1:1", "PB1:2 K1:A1", "PB2:2 K1:COM", "K1:NO K1:A1", "K1:A2 BT1:-", "PL1:1 K1:A1", "PL1:2 BT1:-"),
    );

  it("릴레이 자기유지: 기동 버튼으로 붙고, 떼도 저장된 상태로 유지, 정지 버튼으로 떨어진다", () => {
    expect(simulate(selfHold({})).components.PL1.brightness).toBeLessThan(0.01);
    const pressed = simulate(selfHold({ on: true }));
    expect(pressed.relayChanges).toEqual([{ id: "K1", energized: true }]);
    const held = simulate(selfHold({ energized: true }));
    expect(held.components.K1.energized).toBe(true);
    expect(held.components.PL1.brightness).toBeGreaterThan(0.9);
    const stopped = simulate(selfHold({ energized: true, off: true }));
    expect(stopped.relayChanges).toEqual([{ id: "K1", energized: false }]);
  });

  it("타이머 접점은 전원이 있고 시간이 지났을 때만 닫힌다", () => {
    const t = (elapsed: boolean) =>
      simulate(
        doc(
          [part("battery", "BT1", 0, 0, { voltage: 12 }), part("timer", "T1", 0, 0, { elapsed }), part("pilotLamp", "PL1", 0, 0)],
          wires("BT1:+ T1:A1", "T1:A2 BT1:-", "BT1:+ T1:COM", "T1:NO PL1:1", "PL1:2 BT1:-"),
        ),
      );
    expect(t(false).components.T1.powered).toBe(true);
    expect(t(false).components.PL1.brightness).toBeLessThan(0.01);
    expect(t(true).components.PL1.brightness).toBeGreaterThan(0.9);
  });

  it("릴레이 코일 전압이 모자라면 경고한다", () => {
    const d = doc(
      [part("battery", "BT1", 0, 0, { voltage: 6 }), part("relay", "K1", 0, 0)],
      wires("BT1:+ K1:A1", "K1:A2 BT1:-"),
    );
    expect(codes(simulate(d))).toContain("relay-coil");
  });

  it("테스터기용 단자 전위", () => {
    const d = doc([part("battery", "BT1", 0, 0, { voltage: 3 }), part("lamp", "L1", 0, 0)], wires("BT1:+ L1:1", "L1:2 BT1:-"));
    const r = simulate(d, { idealBattery: true });
    expect(r.nodeVoltages["L1:1"] - r.nodeVoltages["L1:2"]).toBeCloseTo(3, 4);
  });
});

describe("제어반 부품", () => {
  const panel = (patch: Record<string, object>) => {
    const d = SEED_POSTS.find((p) => p.id === "seed-mc-start")!.doc;
    return { ...d, components: d.components.map((c) => (patch[c.id] ? ({ ...c, properties: { ...c.properties, ...patch[c.id] } } as typeof c) : c)) };
  };

  it("MC 자기유지: 기동 버튼으로 여자, 상태를 저장하면 떼도 유지되고 부하에 0.5A", () => {
    expect(simulate(panel({ PB1: { pressed: true } })).relayChanges).toEqual([{ id: "MC1", energized: true }]);
    const held = simulate(panel({ MC1: { energized: true } }));
    expect(held.components.MC1.energized).toBe(true);
    expect(held.components.R1.current).toBeCloseTo(0.5, 1);
    expect(held.components.PL1.brightness).toBeGreaterThan(0.9);
  });

  it("비상정지를 누르면 MC가 떨어진다", () => {
    expect(simulate(panel({ MC1: { energized: true }, EMS1: { pressed: true } })).relayChanges).toEqual([{ id: "MC1", energized: false }]);
  });

  it("THR 설정을 부하 전류보다 낮추면 트립해 MC가 떨어진다", () => {
    const r = simulate(panel({ MC1: { energized: true }, THR1: { setting: 0.3 } }));
    expect(r.newlyBlownFuses).toContain("THR1");
    expect(r.components.MC1.energized).toBe(false);
  });
});
