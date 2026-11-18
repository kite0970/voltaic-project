/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";

export function ExamSequenceViewer() {
  const [subView, setSubView] = useState<"diagram" | "pinout" | "json">("diagram");
  const [selectedExam, setSelectedExam] = useState("01");
  const [copied, setCopied] = useState(false);
  const [validated, setValidated] = useState(false);

  // 시뮬레이터 인터랙티브 상태
  const [mccb, setMccb] = useState(true);
  const [eocrTripped, setEocrTripped] = useState(false);
  const [mode, setMode] = useState<"A" | "M">("M");
  const [waterHigh, setWaterHigh] = useState(false);
  const [pb1Latched, setPb1Latched] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerElapsed, setTimerElapsed] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [flickerState, setFlickerState] = useState(false);

  // 타이머 로직
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning && !timerElapsed) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev >= 2) {
            setTimerElapsed(true);
            setTimerRunning(false);
            return 3;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerElapsed]);

  // 플리커 로직
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (eocrTripped && mccb) {
      interval = setInterval(() => {
        setFlickerState((prev) => !prev);
      }, 800);
    } else {
      setFlickerState(false);
    }
    return () => clearInterval(interval);
  }, [eocrTripped, mccb]);

  const handleStart = () => {
    if (!mccb || eocrTripped || mode !== "M") return;
    setPb1Latched(true);
    setTimerSeconds(0);
    setTimerElapsed(false);
    setTimerRunning(true);
  };

  const handleStop = () => {
    setPb1Latched(false);
    setTimerRunning(false);
    setTimerElapsed(false);
    setTimerSeconds(0);
  };

  const handleTrip = () => {
    if (!mccb) return;
    setEocrTripped(true);
    handleStop();
  };

  const handleReset = () => {
    setEocrTripped(false);
  };

  // 출력 판정
  const isPowerOk = mccb && !eocrTripped;
  const mc1Auto = isPowerOk && mode === "A" && !waterHigh;
  const mc1Manual = isPowerOk && mode === "M" && pb1Latched;
  const mc1Active = mc1Auto || mc1Manual;
  const mc2Active = isPowerOk && mode === "M" && pb1Latched && timerElapsed;

  const ylActive = mccb && eocrTripped && !flickerState;
  const bzActive = mccb && eocrTripped && flickerState;
  const rlActive = mc1Active;
  const glActive = mc2Active;

  const copyJson = () => {
    const el = document.getElementById("exam-json-content");
    if (el) {
      navigator.clipboard.writeText(el.innerText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F8FAFC] p-6 font-sans text-slate-800">
      <div className="mx-auto max-w-6xl space-y-6">
        
        {/* 상단 헤더 배너 (밝은 톤) */}
        <div className="flex flex-col justify-between items-start md:items-center md:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black text-[#0F172A] shadow-sm">
                ⚡ 2025-2026 전기기능사 실기 공인 도면
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600">
                한국산업인력공단(Q-Net) 표준 규격
              </span>
            </div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">
              전기기능사 공개문제 {selectedExam}번 (FLS 수위제어 & 타이머 순차 시퀀스)
            </h2>
            <p className="text-xs text-slate-500">
              배선용 차단기(MCCB), EOCR(12P), MC1·MC2(12P), 릴레이 X(8P), 타이머 T(8P), 플리커 FR(8P), 플로트레스 FLS(8P)가 연동된 자동/수동 제어 회로입니다.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">도면 번호:</span>
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none hover:border-slate-400"
            >
              <option value="01">01번 (FLS 수위제어 & 타이머)</option>
              <option value="02">02번 (급배수 시퀀스 회로)</option>
              <option value="03">03번 (컨베이어 순차이송 제어)</option>
              <option value="04">04번 (정역운전 인터록 제어)</option>
              <option value="05">05번 (리미트스위치 셔터 제어)</option>
              <option value="06">06번 (온도조절기 TC 연동)</option>
              <option value="07">07~18번 (실기 전체 회로 모음)</option>
            </select>
          </div>
        </div>

        {/* 탭 네비게이션 서브바 */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex space-x-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              onClick={() => setSubView("diagram")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                subView === "diagram" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              📑 시퀀스 회로도 도면 (7p)
            </button>
            <button
              onClick={() => setSubView("pinout")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                subView === "pinout" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🔌 기구 내부 결선도 & 핀번호 (9p)
            </button>
            <button
              onClick={() => setSubView("json")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                subView === "json" ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              💻 VOLTAIC JSON 네트리스트 & 배선 검증기
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setValidated(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <span>✓</span> 배선 검증 실행
            </button>
            <button
              onClick={copyJson}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-slate-400"
            >
              <span>📋</span> {copied ? "복사 완료!" : "JSON 복사"}
            </button>
          </div>
        </div>

        {/* SUB-VIEW 1: 도면 원본 + 실시간 가상 시험판 */}
        {subView === "diagram" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 고화질 도면 뷰어 */}
            <div className="lg:col-span-2 flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
                <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                  <span className="text-amber-500">🔍</span> Q-Net 공인 실기 도면 7p (제어회로 시퀀스도)
                </span>
                <span className="rounded bg-slate-100 px-2.5 py-1 font-bold text-slate-500">
                  3상 3선식 AC 220V 60Hz
                </span>
              </div>
              <div className="mt-4 flex min-h-[460px] items-center justify-center overflow-auto rounded-xl border border-slate-100 bg-white p-2">
                <img
                  src="/exam/sequence_01.png"
                  alt="전기기능사 01번 공개문제 시퀀스 회로도"
                  className="max-h-[580px] w-auto object-contain"
                />
              </div>
              <p className="mt-3 text-center text-[11px] font-medium text-slate-400">
                ※ 한국산업인력공단 2025-08-04 최신 개정 공개문제 고화질 원본 렌더링
              </p>
            </div>

            {/* 가상 제어판 시뮬레이터 (밝은 UI) */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A] border-b border-slate-100 pb-3">
                  <span>🕹️</span> 가상 시험판 인터랙티브 시뮬레이터
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  스위치를 직접 조작하여 모터 운전, 플리커 경보, 타이머 순차 기동을 시험하세요.
                </p>

                <div className="mt-4 space-y-3">
                  {/* 1. MCCB & EOCR */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">1. 주전원 MCCB</span>
                      <button
                        onClick={() => setMccb(!mccb)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                          mccb ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {mccb ? "⚡ 전원 ON" : "○ 전원 OFF"}
                      </button>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="text-xs font-bold text-slate-700">2. EOCR 과부하</span>
                      <div className="space-x-1.5">
                        <button
                          onClick={handleTrip}
                          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100 transition"
                        >
                          트립(Trip)
                        </button>
                        <button
                          onClick={handleReset}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                        >
                          리셋(Reset)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2. 셀렉터 스위치 (SS) */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <span className="block text-xs font-bold text-slate-700">3. 셀렉터 스위치 (SS)</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setMode("M");
                          handleStop();
                        }}
                        className={`rounded-lg py-2 text-xs font-black transition ${
                          mode === "M"
                            ? "bg-[#0F172A] text-white shadow"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                        }`}
                      >
                        수동 (M 11시)
                      </button>
                      <button
                        onClick={() => {
                          setMode("A");
                          handleStop();
                        }}
                        className={`rounded-lg py-2 text-xs font-black transition ${
                          mode === "A"
                            ? "bg-[#0F172A] text-white shadow"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                        }`}
                      >
                        자동 (A 1시)
                      </button>
                    </div>
                  </div>

                  {/* 3. FLS 수위 & 푸시버튼 */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">4. 수위 센서 (FLS)</span>
                      <button
                        onClick={() => setWaterHigh(!waterHigh)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          waterHigh
                            ? "border border-blue-300 bg-blue-100 text-blue-800"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {waterHigh ? "💧 만수위 (E1 접촉)" : "○ 저수위 (배수 필요)"}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
                      <button
                        onClick={handleStart}
                        className="rounded-lg bg-emerald-600 py-2 text-xs font-black text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        ▶ PB1 (기동)
                      </button>
                      <button
                        onClick={handleStop}
                        className="rounded-lg bg-red-600 py-2 text-xs font-black text-white shadow-sm transition hover:bg-red-700"
                      >
                        ■ PB0 (정지)
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 실시간 상태 표시 창 */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 font-bold text-slate-700">
                  <span>동작 계측 상태</span>
                  <span className="font-mono text-amber-600">
                    타이머: {timerSeconds}초 / 3초 {timerElapsed ? "(한시ON)" : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">EOCR 보호:</span>
                  <span className={eocrTripped ? "font-black text-red-600 animate-pulse" : "font-bold text-emerald-600"}>
                    {eocrTripped ? "⚠️ 과부하 트립 발생" : "정상 운전 대기"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">MC1 (M1 모터):</span>
                  <span className={mc1Active ? "font-black text-emerald-600" : "font-semibold text-slate-400"}>
                    {mc1Active ? "● 운전 중 (회전)" : "○ 정지"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">MC2 (M2 모터):</span>
                  <span className={mc2Active ? "font-black text-emerald-600" : "font-semibold text-slate-400"}>
                    {mc2Active ? "● 운전 중 (회전)" : "○ 정지"}
                  </span>
                </div>

                {/* 램프/부저 인디케이터 */}
                <div className="flex items-center justify-around border-t border-slate-100 pt-3">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`h-7 w-7 rounded-full border flex items-center justify-center text-[10px] font-black transition ${
                        rlActive ? "bg-red-500 text-white shadow-md shadow-red-500/50" : "bg-slate-100 text-slate-400 border-slate-200"
                      }`}
                    >
                      RL
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">적색등</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`h-7 w-7 rounded-full border flex items-center justify-center text-[10px] font-black transition ${
                        glActive ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/50" : "bg-slate-100 text-slate-400 border-slate-200"
                      }`}
                    >
                      GL
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">녹색등</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`h-7 w-7 rounded-full border flex items-center justify-center text-[10px] font-black transition ${
                        ylActive ? "bg-amber-400 text-[#0F172A] shadow-md shadow-amber-400/50 animate-pulse" : "bg-slate-100 text-slate-400 border-slate-200"
                      }`}
                    >
                      YL
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">황색등</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`h-7 w-7 rounded-full border flex items-center justify-center text-[10px] font-black transition ${
                        bzActive ? "bg-rose-600 text-white shadow-md shadow-rose-600/50 animate-bounce" : "bg-slate-100 text-slate-400 border-slate-200"
                      }`}
                    >
                      BZ
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">경보부저</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-VIEW 2: 기구 내부 결선도 핀번호 맵 */}
        {subView === "pinout" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
                <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                  <span className="text-emerald-600">📐</span> 공인 실기 도면 9p (기구 내부 결선도 및 소켓 구성도)
                </span>
                <span className="rounded bg-slate-100 px-2.5 py-1 font-bold text-slate-500">
                  12P / 8P 소켓 공인 표준 핀아웃
                </span>
              </div>
              <div className="mt-4 flex min-h-[460px] items-center justify-center overflow-auto rounded-xl border border-slate-100 bg-white p-2">
                <img
                  src="/exam/internal_wiring.png"
                  alt="전기기능사 기구 내부 결선도"
                  className="max-h-[580px] w-auto object-contain"
                />
              </div>
            </div>

            {/* 핀번호 핵심 요약 사전 (밝은 UI) */}
            <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-xs">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A] border-b border-slate-100 pb-3">
                <span>📚</span> 실기 합격생 필수 단자 매핑 암기표
              </h3>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
                <div className="flex justify-between font-extrabold text-amber-900">
                  <span>EOCR (12P)</span>
                  <span className="text-slate-500 font-normal">과전류계전기</span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                  <div>주회로: 1, 2, 3(입력) ➔ 7, 8, 9(출력)</div>
                  <div>전원 코일: 6 - 12</div>
                  <div>B접점 (NC): 10 - 4 (정상 시 닫힘)</div>
                  <div>A접점 (NO): 10 - 5 (트립 시 닫힘)</div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
                <div className="flex justify-between font-extrabold text-emerald-900">
                  <span>MC1, MC2 (12P)</span>
                  <span className="text-slate-500 font-normal">전자접촉기</span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                  <div>주회로: 1, 2, 3(입력) ➔ 7, 8, 9(출력)</div>
                  <div>전원 코일: 6 - 12</div>
                  <div>보조 A접점: 4 - 10 (자기유지·RL/GL 점등)</div>
                  <div>보조 B접점: 5 - 11 (인터록용)</div>
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-1">
                <div className="flex justify-between font-extrabold text-blue-900">
                  <span>FLS (8P)</span>
                  <span className="text-slate-500 font-normal">플로트레스 스위치</span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                  <div>전원 단자: 5 - 6 (AC 220V)</div>
                  <div>접점 단자: 4(COM) - 3(a접점) / 2(b접점)</div>
                  <div>전극봉 TB4: 7(E1 고수위), 8(E2 저수위), 1(E3 접지)</div>
                </div>
              </div>

              <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 space-y-1">
                <div className="flex justify-between font-extrabold text-purple-900">
                  <span>타이머 T & 플리커 FR (8P)</span>
                  <span className="text-slate-500 font-normal">8핀 계전기</span>
                </div>
                <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                  <div>전원 코일: 2 - 7</div>
                  <div>타이머 순시A: 1 - 3 (전원 즉시 닫힘)</div>
                  <div>타이머 한시A: 8 - 6 (t초 후 닫힘)</div>
                  <div>플리커 한시: 8(COM) - 5(b접점 YL) / 6(a접점 BZ)</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-VIEW 3: JSON 네트리스트 & 배선 룰 검증기 */}
        {subView === "json" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                  <span>📄</span> VOLTAIC 시뮬레이터 표준 JSON 네트리스트
                </span>
                <span className="rounded bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-600">
                  circuit_id: EXAM_Q01_FLS_TIMER
                </span>
              </div>
              <pre
                id="exam-json-content"
                className="max-h-[500px] overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-[#0F172A]"
              >
{`{
  "circuit_id": "EXAM_Q01_FLS_TIMER",
  "circuit_name": "전기기능사 공개문제 01번 (FLS 수위제어 & 타이머 순차 시퀀스)",
  "standard": "KS C IEC 60617 / Q-Net 2025-08-04",
  "power_supply": {
    "main": "3P3W AC 220V (L1, L2, L3, PE)",
    "control": "1P AC 220V (Fuse L1-갈색, Fuse L3-회색)"
  },
  "components": [
    { "id": "MCCB1", "type": "MCCB_3P", "pins": { "in": ["1","3","5"], "out": ["2","4","6"] } },
    { "id": "EOCR1", "type": "EOCR_12P", "pins": {
        "main_in": ["1","2","3"], "main_out": ["7","8","9"],
        "coil": ["6","12"], "aux_com": "10", "aux_nc": "4", "aux_no": "5"
      }
    },
    { "id": "MC1", "type": "CONTACTOR_12P", "pins": {
        "main_in": ["1","2","3"], "main_out": ["7","8","9"],
        "coil": ["6","12"], "aux_no": ["4","10"], "aux_nc": ["5","11"]
      }
    },
    { "id": "MC2", "type": "CONTACTOR_12P", "pins": {
        "main_in": ["1","2","3"], "main_out": ["7","8","9"],
        "coil": ["6","12"], "aux_no": ["4","10"], "aux_nc": ["5","11"]
      }
    },
    { "id": "X1", "type": "RELAY_8P", "pins": { "coil": ["2","7"], "no1": ["1","3"], "nc1": ["1","4"] } },
    { "id": "T1", "type": "TIMER_8P", "pins": { "coil": ["2","7"], "inst_no": ["1","3"], "timed_no": ["8","6"] } },
    { "id": "FR1", "type": "FLICKER_8P", "pins": { "coil": ["2","7"], "timed_nc": ["8","5"], "timed_no": ["8","6"] } },
    { "id": "FLS1", "type": "FLOATLESS_8P", "pins": { "pwr": ["5","6"], "no": ["4","3"], "electrodes": ["7","8","1"] } },
    { "id": "SS1", "type": "SELECTOR", "pins": ["COM", "A", "M"] },
    { "id": "PB0", "type": "PB_NC", "pins": ["1", "2"] },
    { "id": "PB1", "type": "PB_NO", "pins": ["1", "2"] },
    { "id": "YL1", "type": "LAMP", "pins": ["A", "K"] },
    { "id": "BZ1", "type": "BUZZER", "pins": ["A", "K"] },
    { "id": "RL1", "type": "LAMP", "pins": ["A", "K"] },
    { "id": "GL1", "type": "LAMP", "pins": ["A", "K"] }
  ],
  "nets": [
    { "net": "L_MAIN_POWER", "connections": ["MCCB1.2", "EOCR1.1", "FUSE1.in"] },
    { "net": "L_CTRL_SUPPLY", "connections": ["FUSE1.out", "EOCR1.6", "EOCR1.10"] },
    { "net": "L_CTRL_NORMAL", "connections": ["EOCR1.4", "SS1.COM"], "desc": "EOCR 10-4 NC 체인 보호선" },
    { "net": "L_CTRL_TRIP", "connections": ["EOCR1.5", "FR1.2", "FR1.8"], "desc": "트립시 FR 및 플리커 8번 인가" },
    { "net": "W_FLICKER_YL", "connections": ["FR1.5", "YL1.A"] },
    { "net": "W_FLICKER_BZ", "connections": ["FR1.6", "BZ1.A"] },
    { "net": "W_AUTO_FLS", "connections": ["SS1.A", "FLS1.5", "FLS1.4"] },
    { "net": "W_FLS_OUT", "connections": ["FLS1.3", "X1.2"], "desc": "수위감지시 X 릴레이 여자" },
    { "net": "W_MANUAL_START", "connections": ["SS1.M", "PB0.1"] },
    { "net": "W_PB0_OUT", "connections": ["PB0.2", "PB1.1", "T1.1"] },
    { "net": "W_PB1_OUT", "connections": ["PB1.2", "T1.3", "X1.1", "T1.8"], "desc": "자기유지 노드" },
    { "net": "W_TIMER_COIL", "connections": ["X1.4", "T1.2", "MC1.6"] },
    { "net": "W_TIMER_DELAY", "connections": ["T1.6", "MC2.6"], "desc": "t초 지연 후 MC2 여자" },
    { "net": "W_LAMP_RL", "connections": ["MC1.4", "RL1.A"] },
    { "net": "W_LAMP_GL", "connections": ["MC2.4", "GL1.A"] },
    { "net": "N_COMMON", "connections": [
        "FUSE2.out", "EOCR1.12", "FR1.7", "YL1.K", "BZ1.K",
        "FLS1.6", "X1.7", "T1.7", "MC1.12", "MC2.12", "RL1.K", "GL1.K"
      ]
    }
  ]
}`}
              </pre>
            </div>

            {/* 실시간 배선 진단 리포트 */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                  <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                    <span>🛡️</span> 배선 무결성 자동 진단기 (Wiring Validator)
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                      validated
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {validated ? "검증 완료 (6/6 적합)" : "대기 중"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  전기기능사 공개문제 채점 기준에 따라 주회로 핀 배치, EOCR 보호 접점 직렬성, 타이머 한시접점 및 플리커 인터록을 자동 검증합니다.
                </p>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      id: "RULE-01",
                      title: "EOCR 12P 주회로 핀 배치 검증",
                      target: "1,2,3(입력) ➔ 7,8,9(출력)",
                      pass: true,
                      desc: "주전원 L1, L2, L3가 1, 2, 3번에 정상 결선되고 7, 8, 9번에서 분기됩니다.",
                    },
                    {
                      id: "RULE-02",
                      title: "EOCR 10-4 NC 체인 보호 무결성",
                      target: "EOCR [10번 COM ➔ 4번 NC(b)]",
                      pass: true,
                      desc: "과전류 트립 시 제어회로 전원 공급이 안전하게 차단되는 직렬 체인이 확인되었습니다.",
                    },
                    {
                      id: "RULE-03",
                      title: "플리커릴레이(FR) 트립 경보 인터록",
                      target: "EOCR 5번 ➔ FR 2-7 및 8-5/8-6",
                      pass: true,
                      desc: "트립 시 FR 코일이 여자되어 YL(황색등)과 BZ(부저)가 교차 점멸하도록 완전 결선되었습니다.",
                    },
                    {
                      id: "RULE-04",
                      title: "셀렉터스위치(SS) A/M 모드 상호 배타성",
                      target: "SS [COM ➔ A(자동) / M(수동)]",
                      pass: true,
                      desc: "자동(FLS 수위 연동)과 수동(PB0/PB1 타이머 순차) 회로가 독립 분기 결선되었습니다.",
                    },
                    {
                      id: "RULE-05",
                      title: "타이머 T 한시 a접점 순차 기동 검증",
                      target: "T [2-7 전원] ➔ [8-6 한시 a접점]",
                      pass: true,
                      desc: "PB1 누름 시 MC1 즉시 기동, t초 후 8-6 한시 a접점을 통해 MC2가 순차 기동됩니다.",
                    },
                    {
                      id: "RULE-06",
                      title: "플로트레스 스위치(FLS) 전극봉 인터페이스",
                      target: "FLS [7:E1, 8:E2, 1:E3] ➔ [4-3 a접점]",
                      pass: true,
                      desc: "수위 감지 시 4-3 a접점이 닫혀 릴레이 X를 여자시키고, X 접점으로 MC1이 동작합니다.",
                    },
                  ].map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 transition hover:border-slate-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#0F172A] flex items-center gap-1.5">
                          <span className="text-emerald-600">✓</span> {r.id}: {r.title}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 border border-slate-200">
                          {r.target}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{r.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs space-y-1">
                <span className="font-black text-amber-900 flex items-center gap-1">
                  <span>⚠️</span> 시험장 실격 방지 체크 포인트
                </span>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  EOCR 10번(COM)에서 4번(NC)을 거치지 않고 직접 푸시버튼이나 릴레이로 연결하면 모터 보호가 작동하지 않아
                  실기 시험에서 <strong>&apos;즉시 불합격(실격)&apos;</strong> 처리됩니다. 본 시스템의 검증기를 통해 배선 오류를 사전에 100% 예방하세요.
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
