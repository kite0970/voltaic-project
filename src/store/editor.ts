import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { suggestLedResistor } from "@/lib/circuit/advice";
import { CATALOG } from "@/lib/circuit/catalog";
import type {
  AnyComponent,
  CircuitDoc,
  ComponentType,
  PartProperties,
  Rotation,
  TerminalRef,
  Wire,
} from "@/lib/circuit/types";
import { BOARD, type Pt, canPlace, findFreeSpot, rectOf, terminalPoint } from "@/lib/editor/geometry";

export type Selection = { kind: "component" | "wire"; id: string } | null;
export type View = "build" | "schematic" | "exam-sequence" | "plc-ladder";
/** 테스터기 모드: 전압(전원 ON) / 저항·통전(전원을 빼고 측정) */
export type ProbeMode = "V" | "R" | "beep";

export interface Toast {
  id: number;
  text: string;
  tone: "success" | "info" | "celebrate";
}

const HISTORY_LIMIT = 100;

export const emptyDoc = (): CircuitDoc => ({ schemaVersion: 3, components: [], wires: [] });

interface EditorState {
  doc: CircuitDoc;
  past: CircuitDoc[];
  future: CircuitDoc[];
  selection: Selection;
  /** 배선을 시작한 단자 (다음 단자 클릭을 기다리는 중) */
  pending: TerminalRef | null;
  view: View;
  toasts: Toast[];
  /** 회색 점선 가이드(연결·사용법·삭제 안내) 표시 여부 */
  guideLines: boolean;
  /** 왕초보 따라 만들기: 이 단자들만 누를 수 있다 (null이면 제한 없음) */
  lock: string[] | null;
  /** 테스터기: 켜져 있으면 단자를 눌러 빨간·검은 리드를 댄다 */
  probe: { red?: string; black?: string; mode: ProbeMode } | null;

  addComponent(type: ComponentType, at?: Pt): string | null;
  /** 따라 만들기: 완성 그림의 부품을 같은 id·자리·속성으로 놓는다 */
  placeExact(component: AnyComponent): void;
  /** LED와 전류 제한 저항을 한 번에 놓고 이어 준다 (저항값은 배터리 전압으로 자동 계산) */
  addLedModule(): void;
  /** 드래그처럼 여러 번에 걸친 변경을 시작할 때 한 번만 호출해 실행 취소 지점을 만든다 */
  checkpoint(): void;
  /** 기록 없이 이동. 놓을 수 없는 자리면 false */
  moveComponent(id: string, x: number, y: number): boolean;
  rotateComponent(id: string): void;
  removeSelection(): void;
  setProps<T extends ComponentType>(id: string, patch: Partial<PartProperties[T]>, record?: boolean): void;
  clickTerminal(ref: TerminalRef): void;
  cancelPending(): void;
  select(selection: Selection): void;
  undo(): void;
  redo(): void;
  loadDoc(doc: CircuitDoc): void;
  insertProtectionResistor(ledId: string, ohms: number): boolean;
  /** 전선 하나를 끊고 그 사이에 부품을 직렬로 끼워 넣는다 (배터리 쪽 → 부품 → 반대쪽) */
  insertSeries(componentId: string, wireId: string): boolean;
  /** 극성 부품의 두 단자 연결을 맞바꾸고 그림도 180° 돌린다 */
  flipPolarity(componentId: string): void;
  setView(view: View): void;
  toggleGuideLines(): void;
  setGuideLines(on: boolean): void;
  setLock(terminals: string[] | null): void;
  toggleProbe(on?: boolean): void;
  setProbeMode(mode: ProbeMode): void;
  /** 빨간 리드 → 검은 리드 순서로 대고, 둘 다 대 있으면 빨간 리드부터 다시 */
  probeAt(terminal: string): void;
  toast(text: string, tone?: Toast["tone"]): void;
  dismissToast(id: number): void;
}

let toastSeq = 0;

export const useEditor = create<EditorState>()(
  persist(
    (set, get) => {
      /** 현재 문서를 기록에 남기고 새 문서로 교체 */
      const commit = (next: CircuitDoc) =>
        set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), s.doc], future: [], doc: next }));

      const updateComponent = (doc: CircuitDoc, id: string, fn: (c: AnyComponent) => AnyComponent): CircuitDoc => ({
        ...doc,
        components: doc.components.map((c) => (c.id === id ? fn(c) : c)),
      });

      return {
        doc: emptyDoc(),
        past: [],
        future: [],
        selection: null,
        pending: null,
        view: "build",
        toasts: [],
        guideLines: true,
        lock: null,
        probe: null,

        addComponent(type, at) {
          const { doc } = get();
          const [nx, ny] = at ?? flowPosition(doc.components);
          const spot = findFreeSpot(doc.components, type, 0, nx, ny);
          if (!spot) {
            get().toast("회로판에 빈 자리가 없어요");
            return null;
          }
          const component = {
            id: nextId(doc.components, type),
            type,
            x: spot[0],
            y: spot[1],
            rot: 0,
            properties: structuredClone(CATALOG[type].defaults),
          } as AnyComponent;
          commit({ ...doc, components: [...doc.components, component] });
          set({ selection: { kind: "component", id: component.id } });
          return component.id;
        },

        placeExact(component) {
          const { doc } = get();
          if (doc.components.some((c) => c.id === component.id)) return;
          const spot = canPlace(doc.components, component)
            ? [component.x, component.y]
            : findFreeSpot(doc.components, component.type, component.rot, component.x, component.y);
          if (!spot) {
            get().toast("회로판에 빈 자리가 없어요");
            return;
          }
          commit({ ...doc, components: [...doc.components, { ...structuredClone(component), x: spot[0], y: spot[1] }] });
        },

        addLedModule() {
          const { doc } = get();
          const supply = Math.max(0, ...doc.components.map((c) => (c.type === "battery" ? c.properties.voltage : 0))) || 9;
          const ohms = suggestLedResistor(supply, "red") ?? 100;
          const [nx, ny] = flowPosition(doc.components);
          const rSpot = findFreeSpot(doc.components, "resistor", 0, nx, ny);
          if (!rSpot) return;
          const resistor = { id: nextId(doc.components, "resistor"), type: "resistor", x: rSpot[0], y: rSpot[1], rot: 0, properties: { resistance: ohms } } as AnyComponent;
          const lSpot = findFreeSpot([...doc.components, resistor], "led", 0, rSpot[0] + 8, rSpot[1] + 1);
          if (!lSpot) return;
          const led = { id: nextId(doc.components, "led"), type: "led", x: lSpot[0], y: lSpot[1], rot: 0, properties: { color: "red" } } as AnyComponent;
          commit({
            ...doc,
            components: [...doc.components, resistor, led],
            wires: [...doc.wires, { id: newWireId(), from: { component: resistor.id, terminal: "2" }, to: { component: led.id, terminal: "A" } }],
          });
          set({ selection: { kind: "component", id: resistor.id } });
        },

        checkpoint() {
          set((s) => ({ past: [...s.past.slice(-HISTORY_LIMIT + 1), s.doc], future: [] }));
        },

        moveComponent(id, x, y) {
          const { doc } = get();
          const c = doc.components.find((c) => c.id === id);
          if (!c || (c.x === x && c.y === y)) return false;
          if (!canPlace(doc.components, { ...c, x, y }, id)) return false;
          set({ doc: updateComponent(doc, id, (c) => ({ ...c, x, y })) });
          return true;
        },

        rotateComponent(id) {
          const { doc } = get();
          const c = doc.components.find((c) => c.id === id);
          if (!c) return;
          const rot = ((c.rot + 1) % 4) as Rotation;
          if (!canPlace(doc.components, { ...c, rot }, id)) {
            get().toast("주변 공간이 좁아 회전할 수 없어요");
            return;
          }
          commit(updateComponent(doc, id, (c) => ({ ...c, rot })));
        },

        removeSelection() {
          const { doc, selection } = get();
          if (!selection) return;
          if (selection.kind === "wire") {
            commit({ ...doc, wires: doc.wires.filter((w) => w.id !== selection.id) });
          } else {
            commit({
              ...doc,
              components: doc.components.filter((c) => c.id !== selection.id),
              wires: doc.wires.filter((w) => w.from.component !== selection.id && w.to.component !== selection.id),
            });
          }
          set({ selection: null, pending: null });
        },

        setProps(id, patch, record = true) {
          const { doc } = get();
          const next = updateComponent(doc, id, (c) => ({ ...c, properties: { ...c.properties, ...patch } }) as AnyComponent);
          if (record) commit(next);
          else set({ doc: next });
        },

        clickTerminal(ref) {
          const { pending, doc, lock } = get();
          if (lock && !lock.includes(`${ref.component}:${ref.terminal}`) && !(pending && sameTerminal(pending, ref))) {
            get().toast("지금은 반짝이는 단자를 눌러요 ✨");
            return;
          }
          if (!pending) {
            set({ pending: ref });
            return;
          }
          if (sameTerminal(pending, ref)) {
            set({ pending: null });
            return;
          }
          const exists = doc.wires.some(
            (w) => (sameTerminal(w.from, pending) && sameTerminal(w.to, ref)) || (sameTerminal(w.from, ref) && sameTerminal(w.to, pending)),
          );
          if (!exists) commit({ ...doc, wires: [...doc.wires, { id: newWireId(), from: pending, to: ref }] });
          set({ pending: null });
        },

        cancelPending() {
          set({ pending: null });
        },

        select(selection) {
          set({ selection });
        },

        undo() {
          const { past, doc, future } = get();
          if (past.length === 0) return;
          set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future], selection: null, pending: null });
        },

        redo() {
          const { past, doc, future } = get();
          if (future.length === 0) return;
          set({ doc: future[0], past: [...past, doc], future: future.slice(1), selection: null, pending: null });
        },

        loadDoc(doc) {
          commit(structuredClone(doc));
          set((s) => ({ selection: null, pending: null, probe: s.probe ? { mode: s.probe.mode } : null }));
        },

        insertProtectionResistor(ledId, ohms) {
          const { doc } = get();
          const led = doc.components.find((c) => c.id === ledId);
          const wire = doc.wires.find(
            (w) =>
              (w.from.component === ledId && w.from.terminal === "A") || (w.to.component === ledId && w.to.terminal === "A"),
          );
          if (!led || !wire) return false;
          const other = wire.from.component === ledId && wire.from.terminal === "A" ? wire.to : wire.from;
          const [ax, ay] = terminalPoint(led, "A");
          const spot = findFreeSpot(doc.components, "resistor", led.rot, ax - 4, ay);
          if (!spot) return false;
          const resistor = {
            id: nextId(doc.components, "resistor"),
            type: "resistor",
            x: spot[0],
            y: spot[1],
            rot: led.rot,
            properties: { resistance: ohms },
          } as AnyComponent;
          commit({
            ...doc,
            components: [...doc.components, resistor],
            wires: [
              ...doc.wires.filter((w) => w.id !== wire.id),
              { id: newWireId(), from: other, to: { component: resistor.id, terminal: "1" } },
              { id: newWireId(), from: { component: resistor.id, terminal: "2" }, to: { component: ledId, terminal: "A" } },
            ],
          });
          return true;
        },

        insertSeries(componentId, wireId) {
          const { doc } = get();
          const part = doc.components.find((c) => c.id === componentId);
          const wire = doc.wires.find((w) => w.id === wireId);
          if (!part || !wire) return false;
          const [inT, outT] = CATALOG[part.type].terminals;
          // 배터리 + 단자가 있는 쪽을 출발점으로 삼는다
          const fromBattery = doc.components.some((c) => c.type === "battery" && c.id === wire.to.component && wire.to.terminal === "+");
          const [start, end] = fromBattery ? [wire.to, wire.from] : [wire.from, wire.to];
          commit({
            ...doc,
            wires: [
              ...doc.wires.filter((w) => w.id !== wireId),
              { id: newWireId(), from: start, to: { component: componentId, terminal: inT } },
              { id: newWireId(), from: { component: componentId, terminal: outT }, to: end },
            ],
          });
          return true;
        },

        flipPolarity(componentId) {
          const { doc } = get();
          const part = doc.components.find((c) => c.id === componentId);
          if (!part) return;
          const [a, b] = CATALOG[part.type].terminals;
          const swap = (ref: TerminalRef): TerminalRef =>
            ref.component !== componentId ? ref : { component: componentId, terminal: ref.terminal === a ? b : ref.terminal === b ? a : ref.terminal };
          const rot = ((part.rot + 2) % 4) as Rotation;
          commit({
            components: doc.components.map((c) => (c.id === componentId ? ({ ...c, rot } as AnyComponent) : c)),
            wires: doc.wires.map((w) => ({ ...w, from: swap(w.from), to: swap(w.to) })),
            schemaVersion: doc.schemaVersion,
          });
        },

        setView(view) {
          set({ view, pending: null });
        },

        toggleGuideLines() {
          set((s) => ({ guideLines: !s.guideLines }));
        },

        setGuideLines(guideLines) {
          set({ guideLines });
        },

        setLock(lock) {
          set({ lock });
        },

        toggleProbe(on) {
          set((s) => ({ probe: (on ?? !s.probe) ? (s.probe ?? { mode: "V" }) : null, pending: null }));
        },

        setProbeMode(mode) {
          set((s) => ({ probe: s.probe ? { ...s.probe, mode } : { mode } }));
        },

        probeAt(terminal) {
          set((s) => {
            const mode = s.probe?.mode ?? "V";
            return { probe: !s.probe?.red || s.probe.black ? { mode, red: terminal } : { ...s.probe, mode, black: terminal } };
          });
        },

        toast(text, tone = "info") {
          const id = ++toastSeq;
          // 알림은 한 번에 하나만: 새 알림이 이전 알림을 대체한다
          set({ toasts: [{ id, text, tone }] });
          setTimeout(() => get().dismissToast(id), 3000);
        },

        dismissToast(id) {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        },
      };
    },
    {
      name: "voltaic:autosave",
      version: 2,
      // v1은 64×36 회로판이었다. 줄어든 회로판 밖에 있는 부품은 안쪽 빈자리로 옮긴다
      migrate: (persisted, version) => {
        const state = persisted as { doc: CircuitDoc };
        if (version < 2 && state?.doc) {
          const placed: AnyComponent[] = [];
          for (const c of state.doc.components) {
            const spot = canPlace(placed, c) ? [c.x, c.y] : findFreeSpot(placed, c.type, c.rot, c.x, c.y);
            if (spot) placed.push({ ...c, x: spot[0], y: spot[1] });
          }
          const ids = new Set(placed.map((c) => c.id));
          state.doc = {
            ...state.doc,
            components: placed,
            wires: state.doc.wires.filter((w) => ids.has(w.from.component) && ids.has(w.to.component)),
          };
        }
        return state as unknown as EditorState;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ doc: s.doc, guideLines: s.guideLines }),
    },
  ),
);

/** 클릭으로 추가한 부품은 마지막 부품 오른쪽에 놓아 왼쪽→오른쪽으로 회로가 자라게 한다 */
function flowPosition(components: AnyComponent[]): Pt {
  const last = components.at(-1);
  if (!last) return [BOARD.cols * 0.3, BOARD.rows * 0.6];
  const r = rectOf(last);
  const nx = r.x1 + 5;
  return nx < BOARD.cols - 4 ? [nx, (r.y0 + r.y1) / 2] : [BOARD.cols / 2, BOARD.rows / 2];
}

function sameTerminal(a: TerminalRef, b: TerminalRef) {
  return a.component === b.component && a.terminal === b.terminal;
}

/** R1, R2 … 처럼 비어 있는 가장 작은 번호 */
function nextId(components: AnyComponent[], type: ComponentType) {
  const prefix = CATALOG[type].prefix;
  const used = new Set(components.map((c) => c.id));
  for (let n = 1; ; n++) if (!used.has(`${prefix}${n}`)) return `${prefix}${n}`;
}

function newWireId(): Wire["id"] {
  return `w_${Math.random().toString(36).slice(2, 10)}`;
}
