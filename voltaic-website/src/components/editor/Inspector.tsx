"use client";

import { E12_VALUES } from "@/lib/circuit/advice";
import { BATTERY, BATTERY_VOLTAGES, CATALOG, cdsResistance } from "@/lib/circuit/catalog";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { AnyComponent, BatteryVoltage, LedColor } from "@/lib/circuit/types";
import { FRIENDLY, PRECISE, fmtI, fmtOhm, fmtV } from "@/lib/format";
import { useEditor } from "@/store/editor";
import { useProfile } from "@/store/profile";
import { LED_COLORS } from "./PartGraphic";

export function Inspector({ result }: { result: SimulationResult }) {
  // 왕초보·초보는 쉬운 숫자로, 회로를 덜 가리게 아래쪽에 띄운다
  const beginner = useProfile((s) => s.level === "sprout" || s.level === "kid");
  const fmt = beginner ? FRIENDLY : PRECISE;
  const { doc, selection } = useEditor();
  const { select, removeSelection, rotateComponent } = useEditor.getState();
  if (!selection) return null;

  if (selection.kind === "wire") {
    const wire = doc.wires.find((w) => w.id === selection.id);
    if (!wire) return null;
    return (
      <Card
        title="전선"
        subtitle={`${wire.from.component}.${wire.from.terminal} ↔ ${wire.to.component}.${wire.to.terminal}`}
        onClose={() => select(null)}
      >
        <p className="text-xs leading-relaxed text-slate-500">
          전선은 부품을 피해 90° 직각으로 자동 정리돼요. 부품을 옮기면 다시 계산됩니다.
        </p>
        <button onClick={removeSelection} className={dangerBtn}>
          전선 삭제 <Kbd>Del</Kbd>
        </button>
      </Card>
    );
  }

  const c = doc.components.find((c) => c.id === selection.id);
  if (!c) return null;
  const r = result.components[c.id];
  const spec = CATALOG[c.type];

  return (
    <Card title={`${c.id} · ${spec.label}`} subtitle={spec.tip} onClose={() => select(null)}>
      {r && (
        <div className="grid grid-cols-3 gap-1.5">
          <Reading label="전압" value={fmt.V(Math.abs(r.voltage))} />
          <Reading label="전류" value={fmt.I(Math.abs(r.current))} />
          <Reading label={beginner ? "먹는 양" : "전력"} value={fmt.P(Math.abs(r.power))} />
        </div>
      )}
      <Controls c={c} result={result} />
      <div className="flex gap-2 pt-1">
        <button onClick={() => rotateComponent(c.id)} className={ghostBtn}>
          ↻ 회전 <Kbd>R</Kbd>
        </button>
        <button onClick={removeSelection} className={dangerBtn}>
          삭제 <Kbd>Del</Kbd>
        </button>
      </div>
    </Card>
  );
}

/** 왕초보는 저항값을 딱 떨어지는 세 가지로만 고른다 */
const SPROUT_OHMS = [10, 20, 50];

function Controls({ c, result }: { c: AnyComponent; result: SimulationResult }) {
  const { setProps, checkpoint } = useEditor.getState();
  const sprout = useProfile((s) => s.level === "sprout");
  const r = result.components[c.id];

  switch (c.type) {
    case "battery":
      return (
        <Field label="전압">
          <Segmented<BatteryVoltage>
            value={c.properties.voltage}
            options={BATTERY_VOLTAGES.map((v) => ({ value: v as BatteryVoltage, label: `${v}V` }))}
            onChange={(voltage) => setProps(c.id, { voltage })}
          />
          <p className="mt-1 text-[11px] text-slate-400">{BATTERY[c.properties.voltage].pack}</p>
        </Field>
      );

    case "resistor": {
      if (sprout) {
        return (
          <Field label="저항값 (길의 좁기)">
            <Segmented
              value={c.properties.resistance}
              options={SPROUT_OHMS.map((v) => ({ value: v, label: `${v}Ω` }))}
              onChange={(resistance) => setProps(c.id, { resistance })}
            />
            <p className="mt-1 text-[11px] text-slate-400">숫자가 클수록 길이 좁아져요</p>
          </Field>
        );
      }
      const idx = nearestIndex(E12_VALUES, c.properties.resistance);
      return (
        <Field label="저항값" value={fmtOhm(c.properties.resistance)}>
          <input
            type="range"
            onPointerDown={checkpoint}
            min={0}
            max={E12_VALUES.length - 1}
            value={idx}
            onChange={(e) => setProps(c.id, { resistance: E12_VALUES[Number(e.target.value)] }, false)}
            className={slider}
          />
          <p className="mt-1 text-[11px] text-slate-400">
            표준 E12 계열 값으로 바뀌어요 (실제로 살 수 있는 값) · 정격 {c.properties.ratedW ?? 0.25}W
          </p>
        </Field>
      );
    }

    case "potentiometer":
      return (
        <>
          <Field label="전체 저항">
            <Segmented
              value={c.properties.total}
              options={[1000, 10_000, 100_000].map((v) => ({ value: v, label: fmtOhm(v) }))}
              onChange={(total) => setProps(c.id, { total })}
            />
          </Field>
          <Field label="노브 위치 (1↔W 저항)" value={fmtOhm(c.properties.total * c.properties.wiper)}>
            <input
              type="range"
              onPointerDown={checkpoint}
              min={0}
              max={100}
              value={Math.round(c.properties.wiper * 100)}
              onChange={(e) => setProps(c.id, { wiper: Number(e.target.value) / 100 }, false)}
              className={slider}
            />
          </Field>
        </>
      );

    case "cds":
      return (
        <Field label="주변 밝기" value={`${c.properties.light}% · ${fmtOhm(cdsResistance(c.properties.light))}`}>
          <div className="flex items-center gap-2">
            <span className="text-sm">🌑</span>
            <input
              type="range"
              onPointerDown={checkpoint}
              min={0}
              max={100}
              value={c.properties.light}
              onChange={(e) => setProps(c.id, { light: Number(e.target.value) }, false)}
              className={slider}
            />
            <span className="text-sm">☀️</span>
          </div>
        </Field>
      );

    case "led":
      return (
        <Field label="색상" value={r ? `밝기 ${Math.round(Math.min(1.5, r.brightness ?? 0) * 100)}%` : undefined}>
          <div className="flex gap-2">
            {(Object.keys(LED_COLORS) as LedColor[]).map((color) => (
              <button
                key={color}
                title={LED_COLORS[color].label}
                onClick={() => setProps(c.id, { color })}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  c.properties.color === color ? "scale-110 border-[#0F172A]" : "border-slate-200"
                }`}
                style={{ background: LED_COLORS[color].fill }}
              />
            ))}
          </div>
        </Field>
      );

    case "pushButton":
      return (
        <>
          <Field label="접점 종류">
            <Segmented
              value={!!c.properties.nc}
              options={[
                { value: false, label: "a접점 (NO)" },
                { value: true, label: "b접점 (NC)" },
              ]}
              onChange={(nc) => setProps(c.id, { nc })}
            />
          </Field>
          <Field label="버튼">
            <button
              onPointerDown={() => setProps(c.id, { pressed: true }, false)}
              onPointerUp={() => setProps(c.id, { pressed: false }, false)}
              onPointerLeave={() => c.properties.pressed && setProps(c.id, { pressed: false }, false)}
              className={`w-full rounded-xl py-2.5 text-sm font-bold text-white transition ${
                c.properties.pressed ? "scale-[0.98] bg-red-700" : "bg-red-500 hover:bg-red-600"
              }`}
            >
              {c.properties.pressed ? "누르는 중…" : "누르고 있기"}
            </button>
          </Field>
        </>
      );

    case "toggleSwitch":
      return (
        <Field label="스위치">
          <Segmented
            value={c.properties.on}
            options={[
              { value: true, label: "ON" },
              { value: false, label: "OFF" },
            ]}
            onChange={(on) => setProps(c.id, { on })}
          />
        </Field>
      );

    case "selectorSwitch":
      return (
        <Field label="위치 (COM과 이어질 단자)">
          <Segmented
            value={c.properties.position}
            options={[
              { value: 1 as const, label: "1번" },
              { value: 2 as const, label: "2번" },
            ]}
            onChange={(position) => setProps(c.id, { position })}
          />
        </Field>
      );

    case "relay":
      return <Status text={r?.energized ? "코일 여자 · COM–NO 붙음, COM–NC 떨어짐" : "코일 무여자 · COM–NC 붙음, COM–NO 떨어짐"} />;

    case "timer":
      return (
        <>
          <Field label="설정 시간 (ON 딜레이)" value={`${c.properties.delay}초`}>
            <input
              type="range"
              onPointerDown={checkpoint}
              min={1}
              max={10}
              value={c.properties.delay}
              onChange={(e) => setProps(c.id, { delay: Number(e.target.value), elapsed: false }, false)}
              className={slider}
            />
          </Field>
          <Status text={!r?.powered ? "코일 전원 없음 · 접점 열림" : c.properties.elapsed ? "시간 경과 · COM–NO 붙음" : "시간 재는 중…"} />
        </>
      );

    case "pilotLamp":
      return (
        <>
          <Field label="정격 전압">
            <Segmented
              value={c.properties.ratedV ?? 12}
              options={([12, 24] as const).map((v) => ({ value: v, label: `DC ${v}V` }))}
              onChange={(ratedV) => setProps(c.id, { ratedV })}
            />
          </Field>
          <Field label="색상">
            <Segmented
              value={c.properties.color}
              options={[
                { value: "green" as const, label: "녹색 운전" },
                { value: "red" as const, label: "적색 정지" },
                { value: "yellow" as const, label: "황색 경고" },
              ]}
              onChange={(color) => setProps(c.id, { color })}
            />
          </Field>
        </>
      );

    case "emergencyStop":
      return (
        <Field label="상태">
          <Segmented
            value={c.properties.pressed}
            options={[
              { value: false, label: "정상 (닫힘)" },
              { value: true, label: "비상정지 (래치)" },
            ]}
            onChange={(pressed) => setProps(c.id, { pressed })}
          />
        </Field>
      );

    case "limitSwitch":
      return (
        <Field label="레버">
          <Segmented
            value={c.properties.actuated}
            options={[
              { value: false, label: "대기" },
              { value: true, label: "동작 (물체 감지)" },
            ]}
            onChange={(actuated) => setProps(c.id, { actuated })}
          />
        </Field>
      );

    case "breaker":
      return (
        <>
          <Field label="정격 전류">
            <Segmented
              value={c.properties.rating}
              options={([1, 2, 5] as const).map((v) => ({ value: v, label: `${v}A` }))}
              onChange={(rating) => setProps(c.id, { rating, tripped: false })}
            />
          </Field>
          <Field label="레버">
            <Segmented
              value={c.properties.on && !c.properties.tripped}
              options={[
                { value: true, label: "ON" },
                { value: false, label: "OFF" },
              ]}
              onChange={(on) => setProps(c.id, { on, tripped: false })}
            />
          </Field>
        </>
      );

    case "capacitor":
      return (
        <Field label="용량">
          <Segmented
            value={c.properties.capacitance}
            options={[10, 100, 470, 1000].map((v) => ({ value: v, label: `${v}µF` }))}
            onChange={(capacitance) => setProps(c.id, { capacitance })}
          />
          <p className="mt-1 text-[11px] text-slate-400">DC 정상상태 해석이라 충·방전 과정은 계산하지 않아요 (개방으로 취급)</p>
        </Field>
      );

    case "contactor":
      return <Status text={r?.energized ? "여자 · 1-2, 13-14 닫힘 / 21-22 열림" : "무여자 · 21-22 닫힘 / 1-2, 13-14 열림"} />;

    case "thermalRelay":
      return (
        <>
          <Field label="설정 전류" value={`${c.properties.setting}A`}>
            <Segmented
              value={c.properties.setting}
              options={[0.5, 1, 2, 3].map((v) => ({ value: v, label: `${v}A` }))}
              onChange={(setting) => setProps(c.id, { setting, tripped: false })}
            />
          </Field>
          {c.properties.tripped && (
            <button onClick={() => setProps(c.id, { tripped: false })} className={ghostBtn}>
              리셋
            </button>
          )}
        </>
      );

    case "alarm":
      return <Status text={r?.sounding ? "🚨 경보 중" : "대기 (6V 이상에서 동작)"} />;

    case "slideSwitch":
      return (
        <Field label="스위치">
          <Segmented
            value={c.properties.on}
            options={[
              { value: true, label: "ON" },
              { value: false, label: "OFF" },
            ]}
            onChange={(on) => setProps(c.id, { on })}
          />
        </Field>
      );

    case "fuse":
      return (
        <>
          <Field label="정격 전류">
            <Segmented
              value={c.properties.rating}
              options={([0.5, 1, 2] as const).map((v) => ({ value: v, label: `${v}A` }))}
              onChange={(rating) => setProps(c.id, { rating, blown: false })}
            />
          </Field>
          {c.properties.blown && (
            <button onClick={() => setProps(c.id, { blown: false })} className={ghostBtn}>
              🔧 퓨즈 교체 (리셋)
            </button>
          )}
        </>
      );

    case "dcMotor":
      return <Status text={r && (r.speed ?? 0) > 0.02 ? `회전 속도 ${Math.round((r.speed ?? 0) * 100)}%` : "멈춤"} />;

    case "buzzer":
      return <Status text={r?.sounding ? "🔊 삐— 소리가 나요" : "조용함"} />;

    case "lamp":
      return <Status text={r && (r.brightness ?? 0) > 0.03 ? `밝기 ${Math.round(Math.min(1.4, r.brightness ?? 0) * 100)}%` : "꺼짐"} />;

    case "diode":
      return <Status text={r && r.current > 1e-4 ? "A → K 방향으로 전기를 통과시키는 중" : "전기를 막고 있어요 (차단)"} />;

    case "ammeter":
      return <Status text={`측정값 ${fmtI(Math.abs(r?.current ?? 0))} — 길 중간(직렬)에 있어야 정확해요`} />;

    case "voltmeter":
      return <Status text={`측정값 ${fmtV(r?.voltage ?? 0)} — 부품 양 끝(병렬)에 대어 재요`} />;

    case "servo":
      return (
        <>
          <Field label="각도 (가상 조작)" value={`${c.properties.angle}°`}>
            <input
              type="range"
              onPointerDown={checkpoint}
              min={0}
              max={180}
              value={c.properties.angle}
              onChange={(e) => setProps(c.id, { angle: Number(e.target.value) }, false)}
              className={slider}
            />
          </Field>
          <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800">
            실물 서보는 SIG 단자에 제어 신호(PWM)가 필요해요. 실제로 만들 땐 서보 테스터 같은 신호원을 연결하세요.
          </p>
        </>
      );
  }
}

const slider = "w-full accent-[#1E3A8A]";
const ghostBtn =
  "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 transition hover:border-slate-400";
const dangerBtn =
  "flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100";

function Card({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose(): void; children: React.ReactNode }) {
  const low = useProfile((s) => s.level === "sprout" || s.level === "kid");
  const pro = useProfile((s) => s.level === "pro");
  return (
    <div
      className={`absolute right-5 z-20 flex w-72 flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur ${low ? "bottom-4" : "top-5"}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">{title}</h3>
          {!pro && <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{subtitle}</p>}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-700" aria-label="닫기">
          ✕
        </button>
      </div>
      {children}
    </div>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2 py-1.5">
      <div className="text-[10px] font-bold text-slate-400">{label}</div>
      <div className="font-mono text-xs font-bold text-[#1E3A8A]">{value}</div>
    </div>
  );
}

function Field({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
        {value && <span className="font-mono text-xs font-bold text-[#1E3A8A]">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Status({ text }: { text: string }) {
  return <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{text}</div>;
}

function Segmented<T extends string | number | boolean>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange(v: T): void;
}) {
  return (
    <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
            o.value === value ? "bg-[#0F172A] text-white shadow" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-current/20 px-1 font-mono text-[10px] opacity-60">{children}</kbd>;
}

function nearestIndex(values: number[], v: number) {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (Math.abs(values[i] - v) < Math.abs(values[best] - v)) best = i;
  return best;
}
