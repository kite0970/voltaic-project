"use client";

import { CATALOG } from "@/lib/circuit/catalog";
import type { AnyComponent, ComponentType } from "@/lib/circuit/types";
import { partSpec } from "@/lib/bom";
import { FOOTPRINTS, GRID } from "@/lib/editor/geometry";
import { useEditor } from "@/store/editor";
import { PART_DRAG_TYPE } from "../editor/CircuitCanvas";
import { PartGraphic } from "../editor/PartGraphic";

const GROUPS = [
  { id: "power", label: "전원" },
  { id: "control", label: "수동 · 보호" },
  { id: "input", label: "스위치 · 센서" },
  { id: "output", label: "부하" },
  { id: "measure", label: "계측" },
] as const;

/** 전문가용 부품 목록: 실제 규격 표기, LED는 전류 제한 저항 자동 계산 모듈로도 놓을 수 있다 */
export function ProPalette() {
  const { addComponent, addLedModule } = useEditor.getState();
  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={addLedModule}
        className="flex flex-col rounded-xl border border-[#1E3A8A] bg-[#1E3A8A]/5 px-3 py-2.5 text-left transition hover:bg-[#1E3A8A]/10"
      >
        <span className="text-xs font-extrabold text-[#0F172A]">LED + 전류 제한 저항</span>
        <span className="text-[11px] text-slate-500">전원 전압에서 15mA가 되도록 E12 값을 자동 선정해 직렬 연결</span>
      </button>
      {GROUPS.map((g) => (
        <section key={g.id}>
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.label}</h3>
          <ul className="flex flex-col divide-y divide-slate-100 rounded-xl border border-slate-200">
            {(Object.keys(CATALOG) as ComponentType[])
              .filter((type) => CATALOG[type].group === g.id)
              .map((type) => (
                <li key={type}>
                  <button
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(PART_DRAG_TYPE, type);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => addComponent(type)}
                    className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left transition hover:bg-slate-50"
                  >
                    <MiniIcon type={type} />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-[#0F172A]">
                        {CATALOG[type].label}{" "}
                        <span className="font-mono text-[10px] font-medium text-slate-400">{CATALOG[type].prefix}</span>
                      </span>
                      <span className="block truncate text-[10px] text-slate-500">{partSpec(preview(type))}</span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const preview = (type: ComponentType) => ({ id: "", type, x: 0, y: 0, rot: 0, properties: CATALOG[type].defaults }) as AnyComponent;

function MiniIcon({ type }: { type: ComponentType }) {
  const { w, h } = FOOTPRINTS[type];
  return (
    <svg viewBox={`-4 -6 ${w * GRID + 8} ${h * GRID + 12}`} className="h-6 w-9 shrink-0" aria-hidden>
      <PartGraphic component={preview(type)} mode="schematic" />
    </svg>
  );
}
