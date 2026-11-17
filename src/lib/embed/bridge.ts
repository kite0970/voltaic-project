import { type BomRow, buildBom } from "@/lib/bom";
import type { SimulationResult } from "@/lib/circuit/simulate";
import type { AnyComponent, CircuitDoc, ComponentType, PartProperties, TerminalRef } from "@/lib/circuit/types";
import { decodeCircuit, encodeCircuit, isCircuitDoc } from "@/lib/community";
import { type Selection, emptyDoc, useEditor } from "@/store/editor";

/**
 * 외부 웹사이트(부모 iframe 또는 팝업 opener)에서 VOLTAIC 3D 회로 페이지로 보낼 수 있는 명령 메시지
 */
export type VoltaicInboundMessage =
  | { type: "voltaic:load-doc"; doc: CircuitDoc }
  | { type: "voltaic:load-code"; code: string }
  | { type: "voltaic:add-component"; componentType: ComponentType; x?: number; y?: number }
  | { type: "voltaic:connect"; from: TerminalRef; to: TerminalRef }
  | { type: "voltaic:set-props"; id: string; properties: Record<string, unknown> }
  | { type: "voltaic:set-view"; view: "build" | "3d" | "schematic" }
  | { type: "voltaic:clear" }
  | { type: "voltaic:request-state" };

/**
 * VOLTAIC 3D 회로 페이지에서 외부 웹사이트로 발신하는 이벤트 메시지
 */
export type VoltaicOutboundMessage =
  | { type: "voltaic:ready"; version: "1.0"; view: "build" | "3d" | "schematic" }
  | {
      type: "voltaic:circuit-change";
      doc: CircuitDoc;
      code: string;
      result: SimulationResult;
      bom: BomRow[];
    }
  | { type: "voltaic:selection-change"; selection: Selection; component?: AnyComponent }
  | { type: "voltaic:terminal-click"; component: string; terminal: string };

export interface EmbedOptions {
  /** 허용할 부모 origin (기본값 "*" — 모든 외부 웹사이트 허용) */
  targetOrigin?: string;
}

/** 외부 웹사이트(window.parent 또는 window.opener)로 이벤트를 전송한다 */
export function postToHost(message: VoltaicOutboundMessage, targetOrigin = "*"): void {
  if (typeof window === "undefined") return;
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(message, targetOrigin);
    }
    if (window.opener && window.opener !== window) {
      window.opener.postMessage(message, targetOrigin);
    }
  } catch {
    // Cross-origin restriction fallback
  }
}

/** 외부 웹사이트로부터 들어오는 postMessage 명령을 수신해 에디터 스토어를 조작한다 */
export function attachVoltaicBridge(
  getResult: () => SimulationResult,
  options: EmbedOptions = {},
): () => void {
  if (typeof window === "undefined") return () => {};
  const targetOrigin = options.targetOrigin || "*";

  const sendCurrentState = () => {
    const { doc } = useEditor.getState();
    const result = getResult();
    postToHost(
      {
        type: "voltaic:circuit-change",
        doc,
        code: encodeCircuit(doc),
        result,
        bom: buildBom(doc, result),
      },
      targetOrigin,
    );
  };

  const onMessage = (event: MessageEvent) => {
    if (targetOrigin !== "*" && event.origin !== targetOrigin) return;
    const data = event.data as Partial<VoltaicInboundMessage> | null;
    if (!data || typeof data !== "object" || typeof data.type !== "string" || !data.type.startsWith("voltaic:")) {
      return;
    }

    const store = useEditor.getState();
    switch (data.type) {
      case "voltaic:load-doc":
        if (isCircuitDoc(data.doc)) {
          store.loadDoc(data.doc);
        }
        break;
      case "voltaic:load-code":
        if (typeof data.code === "string") {
          const decoded = decodeCircuit(data.code);
          if (decoded) store.loadDoc(decoded);
        }
        break;
      case "voltaic:add-component":
        if (data.componentType) {
          const at =
            typeof data.x === "number" && typeof data.y === "number"
              ? ([data.x, data.y] as [number, number])
              : undefined;
          store.addComponent(data.componentType, at);
        }
        break;
      case "voltaic:connect":
        if (data.from && data.to) {
          store.cancelPending();
          store.clickTerminal(data.from);
          store.clickTerminal(data.to);
        }
        break;
      case "voltaic:set-props":
        if (typeof data.id === "string" && data.properties && typeof data.properties === "object") {
          store.setProps(data.id, data.properties as Partial<PartProperties[ComponentType]>);
        }
        break;
      case "voltaic:set-view":
        if (data.view === "build" || data.view === "3d" || data.view === "schematic") {
          store.setView(data.view);
        }
        break;
      case "voltaic:clear":
        store.loadDoc(emptyDoc());
        break;
      case "voltaic:request-state":
        sendCurrentState();
        break;
    }
  };

  window.addEventListener("message", onMessage);
  postToHost({ type: "voltaic:ready", version: "1.0", view: useEditor.getState().view }, targetOrigin);

  return () => {
    window.removeEventListener("message", onMessage);
  };
}

/** 현재 회로를 외부 웹사이트에 공유하거나 iframe으로 임베드할 수 있는 URL을 생성한다 */
export function buildEmbedUrl(doc: CircuitDoc, opts?: { embed?: boolean; readonly?: boolean; origin?: string }): string {
  const base = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const params = new URLSearchParams();
  if (opts?.embed !== false) params.set("embed", "1");
  if (opts?.readonly) params.set("readonly", "1");
  if (opts?.origin) params.set("origin", opts.origin);
  const code = encodeCircuit(doc);
  if (doc.components.length > 0) params.set("c", code);
  const qs = params.toString();
  return `${base}/3d${qs ? `?${qs}` : ""}`;
}
