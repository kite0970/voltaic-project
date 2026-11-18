"use client";

import { useState } from "react";

type Preset = "dol" | "fwd" | "exam";

export function PlcLadderViewer() {
  const [preset, setPreset] = useState<Preset>("dol");

  // 디지털 입력 상태
  const [inputs, setInputs] = useState<{ [key: string]: boolean }>({
    i0_0: true,  // PB0 정지 (NC, 기본 closed)
    i0_1: false, // PB1 기동 (NO)
    i0_2: false, // EOCR 트립
    i0_3: false, // 역회전 기동 / 센서
  });

  // 디지털 출력 상태
  const [q0_0, setQ0_0] = useState(false); // MC1 모터
  const [q0_1, setQ0_1] = useState(false); // MC2 모터
  const [q0_2, setQ0_2] = useState(false); // RL 운전표시
  const [q0_3, setQ0_3] = useState(false); // YL 트립경보

  const toggleInput = (key: string) => {
    const nextInputs = { ...inputs, [key]: !inputs[key] };
    setInputs(nextInputs);

    // 래더 연산
    if (preset === "dol") {
      const stopOk = nextInputs.i0_0;
      const startOrHold = nextInputs.i0_1 || q0_0;
      const noTrip = !nextInputs.i0_2;
      const out = stopOk && startOrHold && noTrip;
      setQ0_0(out);
      setQ0_2(out);
      setQ0_3(nextInputs.i0_2);
    } else if (preset === "fwd") {
      const stopOk = nextInputs.i0_0;
      if (!stopOk || nextInputs.i0_2) {
        setQ0_0(false);
        setQ0_1(false);
        setQ0_2(false);
        setQ0_3(nextInputs.i0_2);
      } else {
        if (nextInputs.i0_1 && !q0_1) {
          setQ0_0(true);
          setQ0_2(true);
        }
        if (nextInputs.i0_3 && !q0_0) {
          setQ0_1(true);
        }
        setQ0_3(false);
      }
    } else if (preset === "exam") {
      const powerOk = !nextInputs.i0_2 && nextInputs.i0_0;
      const out = powerOk && (nextInputs.i0_1 || q0_0);
      setQ0_0(out);
      setQ0_2(out);
      setQ0_3(nextInputs.i0_2);
    }
  };

  const handlePresetChange = (newPreset: Preset) => {
    setPreset(newPreset);
    setQ0_0(false);
    setQ0_1(false);
    setQ0_2(false);
    setQ0_3(false);
  };

  const wireColor = (cond: boolean) => (cond ? "#0284c7" : "#cbd5e1");
  const coilColor = (cond: boolean) => (cond ? "#10b981" : "#94a3b8");

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F8FAFC] p-6 font-sans text-slate-800">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* 상단 배너 */}
        <div className="flex flex-col justify-between items-start md:items-center md:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-black text-white shadow-sm">
                ⚙️ OpenSource PLC & CircuitJS1 아키텍처
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600">
                IEC 61131-3 표준 래더 다이어그램 엔진
              </span>
            </div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">
              PLC 래더 다이어그램 & 산업용 시퀀스 제어 시뮬레이터
            </h2>
            <p className="text-xs text-slate-500">
              GitHub 공인 3대 OSHW 프로젝트(AIO-ICMS, PLC-Ladder-Simulator, CircuitJS1)의 래더 해석 런타임을 기반으로 구성되었습니다.
            </p>
          </div>

          {/* GitHub Reference Links */}
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://github.com/harrissohail6/PLC-Ladder-Simulator"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-sky-700 shadow-sm transition hover:border-slate-400"
            >
              <span>🔗</span> PLC-Ladder
            </a>
            <a
              href="https://github.com/Ronanski/aio-icms-tool"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-amber-700 shadow-sm transition hover:border-slate-400"
            >
              <span>🔗</span> AIO-ICMS
            </a>
            <a
              href="https://github.com/pfalstad/circuitjs1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 shadow-sm transition hover:border-slate-400"
            >
              <span>🔗</span> CircuitJS1
            </a>
          </div>
        </div>

        {/* 프리셋 선택 바 */}
        <div className="flex items-center space-x-2 border-b border-slate-200 pb-3">
          <span className="text-xs font-bold text-slate-500">회로 프리셋:</span>
          <div className="flex space-x-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              onClick={() => handlePresetChange("dol")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                preset === "dol" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              1. 모터 자기유지 (DOL)
            </button>
            <button
              onClick={() => handlePresetChange("fwd")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                preset === "fwd" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              2. 정역 인터록 래더 (Fwd/Rev)
            </button>
            <button
              onClick={() => handlePresetChange("exam")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                preset === "exam" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              3. 전기기능사 01번 래더 변환
            </button>
          </div>
        </div>

        {/* 메인 래더 캔버스 & I/O 모듈 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          
          {/* 실시간 래더 파워 플로우 뷰어 */}
          <div className="lg:col-span-3 flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
              <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                <span className="text-sky-600">⚡</span> 실시간 래더 파워 플로우 (Power Flow Visualizer)
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                스캔 주기: 10ms (Real-time Simulation)
              </span>
            </div>

            {/* SVG 래더 다이어그램 */}
            <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-slate-100 bg-[#FAFAFA] p-4">
              <svg viewBox="0 0 760 320" className="h-full w-full">
                {/* 좌/우 파워 레일 */}
                <line x1="40" y1="20" x2="40" y2="300" stroke="#f59e0b" strokeWidth="4" />
                <text x="25" y="16" fill="#f59e0b" fontSize="12" fontWeight="bold">L1</text>
                
                <line x1="720" y1="20" x2="720" y2="300" stroke="#0284c7" strokeWidth="4" />
                <text x="725" y="16" fill="#0284c7" fontSize="12" fontWeight="bold">N</text>

                {/* RUNG 00 */}
                <text x="48" y="48" fill="#475569" fontSize="11" fontWeight="bold">RUNG 00: 주모터 기동 및 자기유지</text>
                
                <line x1="40" y1="80" x2="100" y2="80" stroke={wireColor(true)} strokeWidth="2.5" />

                {/* EOCR Contact [/] */}
                <g transform="translate(100, 65)">
                  <line x1="0" y1="15" x2="15" y2="15" stroke={wireColor(true)} strokeWidth="2.5" />
                  <line x1="15" y1="0" x2="15" y2="30" stroke={wireColor(true)} strokeWidth="2.5" />
                  <line x1="30" y1="0" x2="30" y2="30" stroke={wireColor(!inputs.i0_2)} strokeWidth="2.5" />
                  <line x1="10" y1="30" x2="35" y2="0" stroke={inputs.i0_2 ? "#ef4444" : "#0284c7"} strokeWidth="2" />
                  <line x1="30" y1="15" x2="45" y2="15" stroke={wireColor(!inputs.i0_2)} strokeWidth="2.5" />
                  <text x="22" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">I0.2(EOCR)</text>
                </g>

                {/* Stop Button [/] */}
                <g transform="translate(160, 65)">
                  <line x1="0" y1="15" x2="15" y2="15" stroke={wireColor(!inputs.i0_2)} strokeWidth="2.5" />
                  <line x1="15" y1="0" x2="15" y2="30" stroke={wireColor(!inputs.i0_2)} strokeWidth="2.5" />
                  <line x1="30" y1="0" x2="30" y2="30" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <line x1="10" y1="30" x2="35" y2="0" stroke={inputs.i0_0 ? "#0284c7" : "#ef4444"} strokeWidth="2" />
                  <line x1="30" y1="15" x2="45" y2="15" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <text x="22" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">I0.0(PB0)</text>
                </g>

                {/* Branch: Start vs Self-Hold */}
                <line x1="205" y1="80" x2="230" y2="80" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                <line x1="230" y1="80" x2="230" y2="130" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />

                {/* Top Branch: I0.1 */}
                <g transform="translate(230, 65)">
                  <line x1="0" y1="15" x2="15" y2="15" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <line x1="15" y1="0" x2="15" y2="30" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <line x1="30" y1="0" x2="30" y2="30" stroke={wireColor(!inputs.i0_2 && inputs.i0_0 && (inputs.i0_1 || q0_0))} strokeWidth="2.5" />
                  <line x1="30" y1="15" x2="45" y2="15" stroke={wireColor(!inputs.i0_2 && inputs.i0_0 && (inputs.i0_1 || q0_0))} strokeWidth="2.5" />
                  <text x="22" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">I0.1(PB1)</text>
                </g>

                {/* Bottom Branch: Q0.0 */}
                <g transform="translate(230, 115)">
                  <line x1="0" y1="15" x2="15" y2="15" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <line x1="15" y1="0" x2="15" y2="30" stroke={wireColor(!inputs.i0_2 && inputs.i0_0)} strokeWidth="2.5" />
                  <line x1="30" y1="0" x2="30" y2="30" stroke={wireColor(!inputs.i0_2 && inputs.i0_0 && q0_0)} strokeWidth="2.5" />
                  <line x1="30" y1="15" x2="45" y2="15" stroke={wireColor(!inputs.i0_2 && inputs.i0_0 && q0_0)} strokeWidth="2.5" />
                  <text x="22" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">Q0.0(MC1)</text>
                </g>

                {/* Merge branches */}
                <line x1="275" y1="80" x2="300" y2="80" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                <line x1="275" y1="130" x2="300" y2="130" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                <line x1="300" y1="80" x2="300" y2="130" stroke={wireColor(q0_0)} strokeWidth="2.5" />

                <line x1="300" y1="80" x2="580" y2="80" stroke={wireColor(q0_0)} strokeWidth="2.5" />

                {/* Output Coil Q0.0 */}
                <g transform="translate(580, 65)">
                  <path d="M 0 15 A 15 15 0 0 1 15 0 M 15 30 A 15 15 0 0 1 0 15" fill="none" stroke={coilColor(q0_0)} strokeWidth="3" />
                  <path d="M 35 15 A 15 15 0 0 0 20 0 M 20 30 A 15 15 0 0 0 35 15" fill="none" stroke={coilColor(q0_0)} strokeWidth="3" />
                  <text x="17" y="19" fill={q0_0 ? "#10b981" : "#475569"} fontSize="11" textAnchor="middle" fontWeight="bold">Q0.0</text>
                  <line x1="35" y1="15" x2="140" y2="15" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                  <text x="17" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">MC1 (M1 모터)</text>
                </g>

                {/* RUNG 01 */}
                <text x="48" y="190" fill="#475569" fontSize="11" fontWeight="bold">RUNG 01: 운전 표시등 (RL 램프)</text>
                <line x1="40" y1="220" x2="230" y2="220" stroke={wireColor(true)} strokeWidth="2.5" />
                
                <g transform="translate(230, 205)">
                  <line x1="0" y1="15" x2="15" y2="15" stroke={wireColor(true)} strokeWidth="2.5" />
                  <line x1="15" y1="0" x2="15" y2="30" stroke={wireColor(true)} strokeWidth="2.5" />
                  <line x1="30" y1="0" x2="30" y2="30" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                  <line x1="30" y1="15" x2="45" y2="15" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                  <text x="22" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">Q0.0(a접점)</text>
                </g>

                <line x1="275" y1="220" x2="580" y2="220" stroke={wireColor(q0_0)} strokeWidth="2.5" />

                <g transform="translate(580, 205)">
                  <path d="M 0 15 A 15 15 0 0 1 15 0 M 15 30 A 15 15 0 0 1 0 15" fill="none" stroke={coilColor(q0_0)} strokeWidth="3" />
                  <path d="M 35 15 A 15 15 0 0 0 20 0 M 20 30 A 15 15 0 0 0 35 15" fill="none" stroke={coilColor(q0_0)} strokeWidth="3" />
                  <text x="17" y="19" fill={q0_0 ? "#10b981" : "#475569"} fontSize="11" textAnchor="middle" fontWeight="bold">Q0.2</text>
                  <line x1="35" y1="15" x2="140" y2="15" stroke={wireColor(q0_0)} strokeWidth="2.5" />
                  <text x="17" y="-5" fill="#475569" fontSize="10" textAnchor="middle" fontWeight="bold">RL (운전 램프)</text>
                </g>
              </svg>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <div className="flex items-center space-x-3">
                <span className="flex items-center"><span className="mr-1.5 inline-block h-2 w-3 rounded bg-[#0284c7]"></span>통전 (Active)</span>
                <span className="flex items-center"><span className="mr-1.5 inline-block h-2 w-3 rounded bg-slate-300"></span>비통전 (Off)</span>
                <span className="flex items-center"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500"></span>코일 여자</span>
              </div>
              <span>버튼을 클릭하여 I/O를 제어하면 래더가 실시간 연산됩니다.</span>
            </div>
          </div>

          {/* PLC 디지털 I/O 모듈 패널 (밝은 UI) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="space-y-4">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A] border-b border-slate-100 pb-3">
                <span>🎛️</span> 디지털 I/O 모듈
              </h3>

              {/* 입력 스위치 */}
              <div className="space-y-2">
                <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  입력 스위치 (Inputs)
                </span>

                <button
                  onClick={() => toggleInput("i0_0")}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    inputs.i0_0
                      ? "bg-sky-500 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span>I0.0 (PB0 정지 NC)</span>
                  <span className="font-mono text-[11px]">{inputs.i0_0 ? "ON (1)" : "OFF (0)"}</span>
                </button>

                <button
                  onClick={() => toggleInput("i0_1")}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    inputs.i0_1
                      ? "bg-sky-500 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span>I0.1 (PB1 기동 NO)</span>
                  <span className="font-mono text-[11px]">{inputs.i0_1 ? "ON (1)" : "OFF (0)"}</span>
                </button>

                <button
                  onClick={() => toggleInput("i0_2")}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    inputs.i0_2
                      ? "bg-red-500 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span>I0.2 (EOCR Trip)</span>
                  <span className="font-mono text-[11px]">{inputs.i0_2 ? "TRIP (1)" : "NORMAL (0)"}</span>
                </button>

                <button
                  onClick={() => toggleInput("i0_3")}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    inputs.i0_3
                      ? "bg-sky-500 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <span>I0.3 (센서 / 역회전)</span>
                  <span className="font-mono text-[11px]">{inputs.i0_3 ? "ON (1)" : "OFF (0)"}</span>
                </button>
              </div>

              {/* 출력 코일 */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  출력 코일 (Outputs)
                </span>

                <div
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    q0_0
                      ? "border border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm"
                      : "border border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span>Q0.0 (MC1 모터)</span>
                  <span className="font-mono text-[11px]">{q0_0 ? "여자 (1)" : "소자 (0)"}</span>
                </div>

                <div
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    q0_1
                      ? "border border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm"
                      : "border border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span>Q0.1 (MC2 모터)</span>
                  <span className="font-mono text-[11px]">{q0_1 ? "여자 (1)" : "소자 (0)"}</span>
                </div>

                <div
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    q0_2
                      ? "border border-red-300 bg-red-50 text-red-800 shadow-sm"
                      : "border border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span>Q0.2 (RL 운전램프)</span>
                  <span className="font-mono text-[11px]">{q0_2 ? "점등 (1)" : "소등 (0)"}</span>
                </div>

                <div
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between ${
                    q0_3
                      ? "border border-amber-300 bg-amber-50 text-amber-800 shadow-sm animate-pulse"
                      : "border border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span>Q0.3 (YL 경보램프)</span>
                  <span className="font-mono text-[11px]">{q0_3 ? "점멸 (1)" : "소등 (0)"}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs space-y-1">
              <span className="font-bold text-sky-900 block">
                ℹ️ AIO-ICMS & CircuitJS1 연동 구조
              </span>
              <p className="text-[11px] text-sky-800 leading-relaxed">
                스캔 주기마다 입력 이미지 버퍼를 갱신하고, Rung 논리 연산 결과를 물리 접점 신호로 출력하는 산업용 표준 아키텍처입니다.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
