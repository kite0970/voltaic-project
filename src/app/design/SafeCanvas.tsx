"use client";

import { Canvas as FiberCanvas } from "@react-three/fiber";
import { Component, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";

/** 3D를 못 그리는 브라우저(WebGL 꺼짐)에서도 페이지 전체가 멈추지 않게 감싼다. */
let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return webgl;
}

function Fallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-surface-sunken p-4 text-center text-caption text-ink-3">
      이 브라우저에서는 3D 화면을 그릴 수 없습니다
    </div>
  );
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}

const noop = () => () => {};

export function Canvas(props: ComponentProps<typeof FiberCanvas>) {
  const ok = useSyncExternalStore(noop, hasWebGL, () => true);
  if (!ok) return <Fallback />;
  return (
    <Guard>
      <FiberCanvas {...props} />
    </Guard>
  );
}
