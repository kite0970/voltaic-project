"use client";

import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getResistorBandTexture } from "@/components/editor/CircuitCanvas3D";
import { SafeHtml } from "@/components/editor/SafeHtml";
import type { BomRow } from "@/lib/bom";
import { BATTERY_VOLTAGES, CATALOG } from "@/lib/circuit/catalog";
import {
  BATTERY_MODELS_3D,
  MODELS_3D,
  VARIANT_MODELS_3D,
  type Model3dSpec,
} from "@/lib/circuit/models3d";
import { RESISTOR_COLOR_TABLE, encodeResistorBands } from "@/lib/circuit/resistorColorCode";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { CircuitDoc, ComponentType, ResistorBandCount, ResistorTolerance, Vec3 } from "@/lib/circuit/types";
import { fmtOhm } from "@/lib/format";
import type { VoltaicInboundMessage, VoltaicOutboundMessage } from "@/lib/embed/bridge";
import { SMART_LOCK_STEPS } from "@/lib/smartDoorLock";
import { doc, part, wires } from "@/lib/templates";

interface LogEntry {
  id: number;
  time: string;
  type: string;
  summary: string;
}

const PRESET_SCENARIOS: {
  id: string;
  title: string;
  desc: string;
  build: () => CircuitDoc;
}[] = [
  ...SMART_LOCK_STEPS.map((stage) => ({
    id: stage.id,
    title: `🔐 [${stage.drawingNo}] ${stage.title}`,
    desc: `${stage.goal} (${stage.pinSummary[0]})`,
    build: () => stage.build("locked"),
  })),
  {
    id: "ext-controller",
    title: "🎛️ 6V 외부 기기 연결용 다목적 컨트롤러 (E-303 · TB1 단자대 출력)",
    desc: "퓨즈·역접보호·2단 속도 셀렉터·조광 가변저항·스크류 단자대(TB1)를 통해 외부 DC 모터를 구동하는 회로",
    build: () =>
      doc(
        [
          part("battery", "BT1", 3, 20, { voltage: 6 }),
          part("fuse", "F1", 3, 11, { rating: 1 }),
          part("diode", "D1", 10, 11),
          part("toggleSwitch", "SW1", 17, 11, { on: true }),
          part("resistor", "R1", 17, 3, { resistance: 330 }),
          part("potentiometer", "RV1", 25, 2, { total: 1000, wiper: 0.2 }),
          part("led", "LED1", 34, 3, { color: "green" }),
          part("selectorSwitch", "SS1", 24, 10, { position: 1 }),
          part("resistor", "R2", 30, 15, { resistance: 10, ratedW: 5 }),
          part("voltmeter", "VM1", 24, 20),
          part("terminalBlock", "TB1", 36, 10, { loadOhms: 0 }),
          part("dcMotor", "M1", 43, 10),
        ],
        wires(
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
          "TB1:OUT+ M1:+",
          "M1:- TB1:OUT-",
        ),
      ),
  },
  {
    id: "led-basic",
    title: "🔦 9V 배터리 + 470Ω 저항 + 적색 LED",
    desc: "가장 기본적인 LED 보호 저항 직렬 회로 (약 14.5mA 점등)",
    build: () =>
      doc(
        [
          part("battery", "BT1", 10, 12, { voltage: 9 }),
          part("resistor", "R1", 22, 12, { resistance: 470 }),
          part("led", "LED1", 34, 12, { color: "red" }),
        ],
        wires("BT1:+ R1:1", "R1:2 LED1:A", "LED1:K BT1:-"),
      ),
  },
  {
    id: "motor-fan",
    title: "🌀 3V(2×AA) 홀더 + 슬라이드 스위치 + DC 모터",
    desc: "스위치 ON 시 3D DC 모터 샤프트가 실시간 회전하는 회로",
    build: () =>
      doc(
        [
          part("battery", "BT1", 10, 12, { voltage: 3 }),
          part("slideSwitch", "SW1", 22, 12, { on: true }),
          part("dcMotor", "M1", 34, 11),
        ],
        wires("BT1:+ SW1:1", "SW1:2 M1:+", "M1:- BT1:-"),
      ),
  },
  {
    id: "lamp-toggle",
    title: "💡 3V 홀더 + 토글 스위치(MTS-102) + 꼬마전구(E10)",
    desc: "필라멘트 발광(Filament_Glow) 및 점광원 효과 확인용 회로",
    build: () =>
      doc(
        [
          part("battery", "BT1", 10, 12, { voltage: 3 }),
          part("toggleSwitch", "SW1", 22, 12, { on: true }),
          part("lamp", "L1", 34, 11),
        ],
        wires("BT1:+ SW1:1", "SW1:2 L1:1", "L1:2 BT1:-"),
      ),
  },
  {
    id: "servo-fuse",
    title: "🤖 6V(4×AA) 홀더 + 유리관 퓨즈 + SG90 서보 모터",
    desc: "서보 정격 전원(6V) + 유리관 퓨즈 보호 회로",
    build: () =>
      doc(
        [
          part("battery", "BT1", 8, 12, { voltage: 6 }),
          part("fuse", "F1", 20, 12, { rating: 1 }),
          part("slideSwitch", "SW1", 28, 12, { on: true }),
          part("servo", "SV1", 36, 11, { angle: 90 }),
        ],
        wires("BT1:+ F1:1", "F1:2 SW1:1", "SW1:2 SV1:V+", "SV1:GND BT1:-"),
      ),
  },
  {
    id: "alarm-emergency",
    title: "🚨 12V(8×AA) + 비상정지(EMS) + 푸시버튼 + 경광 사이렌",
    desc: "푸시버튼을 더블클릭해 누르면 사이렌 경광등이 점멸하는 회로",
    build: () =>
      doc(
        [
          part("battery", "BT1", 8, 14, { voltage: 12 }),
          part("emergencyStop", "EMS1", 18, 6, { pressed: false }),
          part("pushButton", "SW1", 28, 6, { pressed: true }),
          part("alarm", "AL1", 36, 12),
        ],
        wires("BT1:+ EMS1:1", "EMS1:2 SW1:1", "SW1:2 AL1:+", "AL1:- BT1:-"),
      ),
  },
  {
    id: "industrial-mc",
    title: "🏭 24V SMPS + 차단기 + 전자접촉기(MC) + 파일럿 램프",
    desc: "산업용 24V 제어반 부품(SMPS, MCB, MC, THR, 표시등) 3D 배치 테스트",
    build: () =>
      doc(
        [
          part("battery", "BT1", 4, 16, { voltage: 24 }),
          part("breaker", "CB1", 12, 6, { rating: 2 }),
          part("contactor", "MC1", 22, 10, { energized: true }),
          part("thermalRelay", "THR1", 32, 10, { setting: 1 }),
          part("pilotLamp", "PL1", 40, 10, { color: "green", ratedV: 24 }),
        ],
        wires(
          "BT1:+ CB1:1",
          "CB1:2 MC1:1",
          "MC1:2 THR1:1",
          "THR1:2 PL1:1",
          "PL1:2 BT1:-",
          "CB1:2 MC1:A1",
          "MC1:A2 BT1:-",
        ),
      ),
  },
];

let logSeq = 0;

export default function Test3DPage() {
  const [tab, setTab] = useState<"bridge" | "gallery">("bridge");
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [liveDoc, setLiveDoc] = useState<CircuitDoc | null>(null);
  const [liveResult, setLiveResult] = useState<SimulationResult | null>(null);
  const [liveBom, setLiveBom] = useState<BomRow[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [fromInput, setFromInput] = useState("BT1:+");
  const [toInput, setToInput] = useState("R1:1");

  const pushLog = (type: string, summary: string) => {
    const now = new Date().toTimeString().slice(0, 8);
    setLogs((prev) => [{ id: ++logSeq, time: now, type, summary }, ...prev.slice(0, 29)]);
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as VoltaicOutboundMessage | null;
      if (!data || typeof data !== "object" || typeof data.type !== "string" || !data.type.startsWith("voltaic:")) {
        return;
      }
      if (data.type === "voltaic:ready") {
        pushLog(data.type, `3D 임베드 준비 완료 (view=${data.view})`);
      } else if (data.type === "voltaic:circuit-change") {
        setLiveDoc(data.doc);
        setLiveResult(data.result);
        setLiveBom(data.bom);
        pushLog(
          data.type,
          `부품 ${data.doc.components.length}개 · 배선 ${data.doc.wires.length}개 · 상태=${data.result.status} (${(data.result.summary.current * 1000).toFixed(1)}mA)`,
        );
      } else if (data.type === "voltaic:terminal-click") {
        pushLog(data.type, `3D 단자 클릭: ${data.component}:${data.terminal}`);
      } else if (data.type === "voltaic:selection-change") {
        pushLog(data.type, `선택 변경: ${data.selection ? `${data.selection.kind}(${data.selection.id})` : "해제"}`);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const sendToIframe = (msg: VoltaicInboundMessage) => {
    iframeRef.current?.contentWindow?.postMessage(msg, "*");
    pushLog(`send → ${msg.type}`, JSON.stringify(msg));
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* 상단 탭 헤더 */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-6">
        <div className="flex items-center gap-4">
          <span className="text-base font-black text-white">🧪 VOLTAIC 3D 통합 테스트 벤치</span>
          <div className="flex rounded-xl border border-slate-700 bg-slate-800 p-1">
            <button
              onClick={() => setTab("bridge")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                tab === "bridge" ? "bg-sky-500 text-slate-950 shadow" : "text-slate-300 hover:text-white"
              }`}
            >
              1. 3D 회로 연결 & 외부 웹사이트 연동(iframe/postMessage) 테스트
            </button>
            <button
              onClick={() => setTab("gallery")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                tab === "gallery" ? "bg-sky-500 text-slate-950 shadow" : "text-slate-300 hover:text-white"
              }`}
            >
              2. 전체 36종 3D 모델(.glb) & 단자 좌표 검수 갤러리
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/external-host-demo.html"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-slate-700"
          >
            외부 HTML 데모 열기 (`/external-host-demo.html`) ↗
          </a>
          <a
            href="/3d"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-sky-400"
          >
            `/3d` 전체 화면 열기 ↗
          </a>
        </div>
      </header>

      {tab === "bridge" ? (
        <div className="flex min-h-0 flex-1">
          {/* 왼쪽: 실제 임베드된 /3d?embed=1 iframe */}
          <div className="flex min-w-0 flex-1 flex-col border-r border-slate-800 p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="text-xs font-extrabold text-slate-200">
                  임베드된 3D 회로 조립 페이지 (`&lt;iframe src=&quot;/3d?embed=1&quot;&gt;`)
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                iframe 안에서 직접 3D 단자를 클릭해 선을 연결하거나, 우측 패널에서 원격 명령을 보내 보세요
              </span>
            </div>
            <iframe
              ref={iframeRef}
              src="/3d?embed=1"
              title="VOLTAIC 3D Circuit Embed"
              className="h-full w-full flex-1 rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl"
            />
          </div>

          {/* 오른쪽: 외부 웹사이트 호스트 컨트롤러 & 실시간 수신 모니터 */}
          <aside className="flex w-[440px] shrink-0 flex-col overflow-y-auto bg-slate-900 p-4">
            <h2 className="text-sm font-extrabold text-white">📡 외부 웹사이트 호스트 제어 패널 (Parent Window)</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              아래 버튼을 누르면 `iframe.contentWindow.postMessage(...)`로 3D 회로를 원격 조립·제어합니다.
            </p>

            {/* 원클릭 시나리오 테스트 */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-extrabold text-sky-400">⚡ 시나리오별 3D 회로 원클릭 로드 (`voltaic:load-doc`)</p>
              <div className="flex flex-col gap-1.5">
                {PRESET_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => sendToIframe({ type: "voltaic:load-doc", doc: sc.build() })}
                    className="rounded-xl border border-slate-800 bg-slate-800/70 px-3 py-2 text-left transition hover:border-sky-500/60 hover:bg-slate-800"
                  >
                    <div className="text-xs font-bold text-slate-100">{sc.title}</div>
                    <div className="text-[10px] text-slate-400">{sc.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 원격 부품 추가 & 단자 배선 */}
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="mb-2 text-xs font-extrabold text-amber-300">🛠 원격 부품 추가 & 단자 배선 (`postMessage`)</p>
              <div className="flex flex-wrap gap-1">
                {(["battery", "resistor", "led", "lamp", "slideSwitch", "toggleSwitch", "pushButton", "dcMotor", "servo", "buzzer", "cds", "fuse"] as ComponentType[]).map(
                  (t) => (
                    <button
                      key={t}
                      onClick={() => sendToIframe({ type: "voltaic:add-component", componentType: t })}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:border-amber-400 hover:text-white"
                    >
                      + {CATALOG[t].label}
                    </button>
                  ),
                )}
              </div>

              <div className="mt-3 flex items-center gap-1.5">
                <input
                  value={fromInput}
                  onChange={(e) => setFromInput(e.target.value)}
                  placeholder="예: BT1:+"
                  className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                />
                <span className="text-xs text-slate-400">→</span>
                <input
                  value={toInput}
                  onChange={(e) => setToInput(e.target.value)}
                  placeholder="예: R1:1"
                  className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                />
                <button
                  onClick={() => {
                    const [fc, ft] = fromInput.split(":");
                    const [tc, tt] = toInput.split(":");
                    if (fc && ft && tc && tt) {
                      sendToIframe({
                        type: "voltaic:connect",
                        from: { component: fc.trim(), terminal: ft.trim() },
                        to: { component: tc.trim(), terminal: tt.trim() },
                      });
                    }
                  }}
                  className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  원격 선 연결
                </button>
                <button
                  onClick={() => sendToIframe({ type: "voltaic:clear" })}
                  className="rounded-lg bg-red-950 px-2.5 py-1.5 text-xs font-bold text-red-300 hover:bg-red-900"
                >
                  초기화
                </button>
              </div>
            </div>

            {/* 실시간 수신된 시뮬레이션 상태 및 BOM */}
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-400">
                  📊 iframe으로부터 실시간 수신된 상태 (`voltaic:circuit-change`)
                </span>
                {liveResult && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      liveResult.status === "ok"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : liveResult.status === "warning"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {liveResult.status.toUpperCase()}
                  </span>
                )}
              </div>

              {liveResult && liveDoc ? (
                <div className="mt-2 space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900 p-2.5 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400">전원 전압</div>
                      <div className="font-mono text-sm font-black text-white">
                        {liveResult.summary.voltage.toFixed(1)} V
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">총 전류</div>
                      <div className="font-mono text-sm font-black text-sky-300">
                        {(liveResult.summary.current * 1000).toFixed(1)} mA
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">소비 전력</div>
                      <div className="font-mono text-sm font-black text-amber-300">
                        {(liveResult.summary.power * 1000).toFixed(0)} mW
                      </div>
                    </div>
                  </div>

                  {liveBom.length > 0 && (
                    <div className="rounded-xl bg-slate-900 p-2.5">
                      <div className="mb-1 text-[10px] font-bold text-slate-400">실시간 BOM 부품 목록 ({liveBom.length}종)</div>
                      <div className="max-h-24 space-y-1 overflow-y-auto text-[11px]">
                        {liveBom.map((row) => (
                          <div key={row.key} className="flex justify-between text-slate-300">
                            <span>
                              {row.item} <span className="text-slate-500">({row.refs.join(",") || "배선"})</span>
                            </span>
                            <span className="font-mono text-slate-400">×{row.qty}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-slate-500">회로 데이터를 수신 중입니다…</p>
              )}
            </div>

            {/* 실시간 postMessage 로그 */}
            <div className="mt-4 flex-1">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-300">📜 실시간 `postMessage` 이벤트 로그</span>
                <button onClick={() => setLogs([])} className="text-[10px] text-slate-400 hover:text-white">
                  로그 지우기
                </button>
              </div>
              <div className="h-44 space-y-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-2 font-mono text-[10px]">
                {logs.map((l) => (
                  <div key={l.id} className="border-b border-slate-900 pb-1">
                    <span className="text-slate-500">[{l.time}]</span>{" "}
                    <span className={l.type.startsWith("send") ? "text-amber-300" : "text-sky-400"}>{l.type}</span>:{" "}
                    <span className="text-slate-300">{l.summary}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <ModelGalleryInspector />
      )}
    </div>
  );
}

/** 탭 2: 전체 36개 .glb 모델과 3D 단자 좌표를 하나씩 돌려보며 검수하는 갤러리 */
function ModelGalleryInspector() {
  const entries = [
    ...(Object.keys(MODELS_3D) as ComponentType[]).map((type) => ({
      key: type,
      title: `${CATALOG[type].label} (${type})`,
      badge: CATALOG[type].group.toUpperCase(),
      spec: MODELS_3D[type],
    })),
    ...BATTERY_VOLTAGES.map((v) => ({
      key: `battery_${v}v`,
      title: `배터리 ${v}V 전용 모델`,
      badge: "BATTERY VARIANT",
      spec: BATTERY_MODELS_3D[v],
    })),
    ...Object.entries(VARIANT_MODELS_3D).map(([k, v]) => ({
      key: k,
      title: `보조 파생 모델 (${k})`,
      badge: "HARDWARE VARIANT",
      spec: { ...v, terminals: {} as Record<string, Vec3> } as Model3dSpec,
    })),
  ];

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [resistorOhms, setResistorOhms] = useState<number>(330);
  const [resistorBands, setResistorBands] = useState<ResistorBandCount>(4);
  const [resistorTol, setResistorTol] = useState<ResistorTolerance>(5);
  const [resistorRatedW, setResistorRatedW] = useState<number>(0.25);

  const current = entries[selectedIdx] ?? entries[0];
  const maxDim = Math.max(...current.spec.size, 20);
  const encodedPreview =
    current.key === "resistor" ? encodeResistorBands(resistorOhms, resistorBands, resistorTol) : null;

  return (
    <div className="flex min-h-0 flex-1">
      {/* 왼쪽: 36종 모델 리스트 */}
      <aside className="w-80 shrink-0 overflow-y-auto border-r border-slate-800 bg-slate-900 p-3">
        <div className="mb-2 px-1 text-xs font-extrabold text-slate-300">
          📦 전체 패키징된 `.glb` 모델 ({entries.length}종)
        </div>
        <div className="space-y-1">
          {entries.map((item, idx) => (
            <button
              key={item.key}
              onClick={() => setSelectedIdx(idx)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                selectedIdx === idx
                  ? "bg-sky-500 text-slate-950 font-extrabold shadow"
                  : "bg-slate-800/50 text-slate-200 hover:bg-slate-800"
              }`}
            >
              <div>
                <div className="text-xs font-bold">{item.title}</div>
                <div className={`font-mono text-[10px] ${selectedIdx === idx ? "text-slate-900" : "text-slate-400"}`}>
                  {item.spec.url}
                </div>
              </div>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-black ${
                  selectedIdx === idx ? "bg-slate-950/20 text-slate-950" : "bg-slate-700 text-sky-300"
                }`}
              >
                {Object.keys(item.spec.terminals).length}핀
              </span>
            </button>
          ))}
        </div>
      </aside>

      {/* 중앙: 선택된 3D 모델 턴테이블 뷰어 + 단자 핀 위치 시각화 */}
      <main className="relative min-w-0 flex-1 bg-slate-950">
        <Canvas camera={{ position: [maxDim * 1.4, maxDim * 1.2, maxDim * 1.6], fov: 40 }}>
          <color attach="background" args={["#090d16"]} />
          <ambientLight intensity={0.95} />
          <directionalLight position={[100, 180, 120]} intensity={1.4} />
          <directionalLight position={[-100, 80, -100]} intensity={0.6} />
          <OrbitControls makeDefault target={[0, current.spec.size[1] * 0.45, 0]} />
          <gridHelper args={[160, 16, "#334155", "#1e293b"]} />

          <Suspense fallback={null}>
            <SingleModelPreview
              key={current.spec.url}
              spec={current.spec}
              resistorOptions={
                current.key === "resistor"
                  ? { resistance: resistorOhms, bands: resistorBands, tolerance: resistorTol, ratedW: resistorRatedW }
                  : undefined
              }
            />
          </Suspense>
        </Canvas>
      </main>

      {/* 오른쪽: 선택된 모델의 상세 메타데이터 (치수, 재질 슬롯, 단자 3D 좌표) */}
      <aside className="w-80 shrink-0 overflow-y-auto border-l border-slate-800 bg-slate-900 p-4">
        <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[10px] font-black text-sky-300">
          {current.badge}
        </span>
        <h3 className="mt-1.5 text-base font-extrabold text-white">{current.title}</h3>
        <p className="font-mono text-xs text-slate-400">{current.spec.url}</p>

        {current.key === "resistor" && encodedPreview && (
          <div className="mt-4 rounded-xl border border-sky-500/40 bg-slate-950 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-sky-300">
                🎨 단일 3D 모델 UV 텍스처 실시간 교체
              </span>
              <span className="font-mono text-[11px] font-bold text-amber-300">
                {fmtOhm(resistorOhms)} ±{resistorTol}%
              </span>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              `resistor.glb` 1개 모델에 `TEXCOORD_0` UV와 동적 `CanvasTexture`를 입혀 색띠만 교체합니다.
            </p>
            <div className="mt-2 flex gap-1">
              {([4, 5] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => {
                    setResistorBands(b);
                    setResistorTol(b === 5 ? 1 : 5);
                  }}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-extrabold ${
                    resistorBands === b ? "bg-sky-500 text-slate-950" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {b}색띠 ({b === 4 ? "탄소피막" : "금속피막"})
                </button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1">
              {[1, 47, 330, 470, 1000, 4700, 10_000, 100_000].map((v) => (
                <button
                  key={v}
                  onClick={() => setResistorOhms(v)}
                  className={`rounded-md py-1 font-mono text-[10px] font-bold ${
                    resistorOhms === v ? "bg-amber-400 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {fmtOhm(v)}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-1">
              {([1, 2, 5, 10] as const).map((tol) => (
                <button
                  key={tol}
                  onClick={() => setResistorTol(tol)}
                  className={`flex-1 rounded-md py-1 text-[10px] font-bold ${
                    resistorTol === tol ? "bg-emerald-400 text-slate-950" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  ±{tol}%
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-1">
              {[
                { w: 0.25, label: "1/4W 색띠" },
                { w: 5, label: "5W 시멘트" },
              ].map((opt) => (
                <button
                  key={opt.w}
                  onClick={() => setResistorRatedW(opt.w)}
                  className={`flex-1 rounded-md py-1 text-[10px] font-bold ${
                    resistorRatedW === opt.w ? "bg-sky-400 text-slate-950" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px]">
              <span className="text-slate-400">현재 색띠:</span>
              <span className="font-extrabold text-white">
                {encodedPreview.colors.map((c) => RESISTOR_COLOR_TABLE[c].shortLabel).join(" - ")}
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl bg-slate-950 p-3">
          <div className="text-[11px] font-bold text-slate-400">바운딩 박스 치수 (`1 unit = 1 mm`)</div>
          <div className="mt-1 font-mono text-sm font-black text-emerald-300">
             가로(X): {current.spec.size[0]} × 높이(Y): {current.spec.size[1]} × 세로(Z): {current.spec.size[2]} mm
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-950 p-3">
          <div className="text-[11px] font-bold text-slate-400">
            PBR 재질 슬롯 (`materials` — {current.spec.materials.length}개)
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {current.spec.materials.map((m) => (
              <span key={m} className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                {m}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-950 p-3">
          <div className="text-[11px] font-bold text-slate-400">
            3D 단자 로컬 좌표 (`terminals` — {Object.keys(current.spec.terminals).length}개)
          </div>
          {Object.keys(current.spec.terminals).length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {Object.entries(current.spec.terminals).map(([t, pos]) => (
                <div key={t} className="flex items-center justify-between rounded-lg bg-slate-900 px-2.5 py-1.5 font-mono text-xs">
                  <span className="font-black text-sky-400">단자 [{t}]</span>
                  <span className="text-slate-300">
                    [{pos[0]}, {pos[1]}, {pos[2]}] mm
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500">보조 외형 에셋 (단자 없음)</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function SingleModelPreview({
  spec,
  resistorOptions,
}: {
  spec: Model3dSpec;
  resistorOptions?: {
    resistance: number;
    bands?: ResistorBandCount;
    tolerance?: ResistorTolerance;
    ratedW?: number;
  };
}) {
  const gltf = useGLTF(spec.url, "/draco/");
  const cloned = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    return c;
  }, [gltf.scene]);

  useEffect(() => {
    if (!resistorOptions) return;
    const tex = getResistorBandTexture(resistorOptions);
    if (!tex) return;
    cloned.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && m.name !== "Metal_Silver") {
          m.color.set("#ffffff");
          m.map = tex;
          m.needsUpdate = true;
        }
      }
    });
  }, [cloned, resistorOptions]);

  return (
    <group>
      <primitive object={cloned} />
      {/* 바운딩 박스 와이어프레임 */}
      <mesh position={[0, spec.size[1] / 2, 0]}>
        <boxGeometry args={spec.size} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.22} />
      </mesh>
      {/* 단자 핀 위치 구슬 및 좌표 라벨 */}
      {Object.entries(spec.terminals).map(([term, pos]) => (
        <group key={term} position={pos}>
          <mesh>
            <sphereGeometry args={[1.6, 16, 16]} />
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.8} />
          </mesh>
          <SafeHtml position={[0, 3.2, 0]} center>
            <span className="rounded bg-amber-300 px-1.5 py-0.5 font-mono text-[10px] font-black text-slate-950 shadow">
              {term}
            </span>
          </SafeHtml>
        </group>
      ))}
    </group>
  );
}
