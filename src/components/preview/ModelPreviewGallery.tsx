"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  PREVIEW_MODELS,
  PREVIEW_MODEL_GROUPS,
  type PreviewModelGroup,
  type PreviewModelItem,
} from "@/lib/previewModels";

const TARGET_SIZE = 2.2;

class ModelErrorBoundary extends Component<
  { resetKey: string; onError: (message: string | null) => void; children: ReactNode },
  { hasError: boolean }
> {
  state: { hasError: boolean } = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error.message || "모델을 불러오지 못했습니다.");
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
      this.props.onError(null);
    }
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function NormalizedGlbModel({
  url,
  autoRotate,
  onReady,
}: {
  url: string;
  autoRotate: boolean;
  onReady: (centerY: number) => void;
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const { scene, scale, offset, centerY } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 1e-4);
    const s = TARGET_SIZE / maxDim;
    const ox = -center.x * s;
    const oy = -box.min.y * s;
    const oz = -center.z * s;
    const cy = (size.y * s) / 2;

    return { scene: clone, scale: s, offset: [ox, oy, oz] as [number, number, number], centerY: cy };
  }, [gltf.scene]);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = 0;
    }
    onReady(centerY);
  }, [centerY, onReady, url]);

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <group ref={groupRef}>
      <group position={offset} scale={scale}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

function CameraAutoFrame({
  centerY,
  resetSignal,
  controlsRef,
}: {
  centerY: number;
  resetSignal: string;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(2.55, Math.max(1.35, centerY + 1.05), 2.85);
    camera.lookAt(0, centerY, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, centerY, 0);
      controlsRef.current.update();
    }
  }, [camera, centerY, controlsRef, resetSignal]);

  return null;
}

export default function ModelPreviewGallery() {
  const [group, setGroup] = useState<"all" | PreviewModelGroup>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(PREVIEW_MODELS[0].id);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lightBg, setLightBg] = useState(false);
  const [centerY, setCenterY] = useState(0.7);
  const [readyUrl, setReadyUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PREVIEW_MODELS.filter((item) => {
      if (group !== "all" && item.group !== group) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.file.toLowerCase().includes(q);
    });
  }, [group, query]);

  const current: PreviewModelItem = useMemo(() => {
    return (
      filtered.find((item) => item.id === selectedId) ??
      filtered[0] ??
      PREVIEW_MODELS.find((item) => item.id === selectedId) ??
      PREVIEW_MODELS[0]
    );
  }, [filtered, selectedId]);

  const currentIndex = filtered.findIndex((item) => item.id === current.id);

  const stepSelection = useCallback(
    (delta: number) => {
      if (filtered.length === 0) return;
      const idx = filtered.findIndex((item) => item.id === current.id);
      const base = idx === -1 ? 0 : idx;
      const next = (base + delta + filtered.length) % filtered.length;
      setSelectedId(filtered[next].id);
    },
    [current.id, filtered],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepSelection(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepSelection(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepSelection]);

  const groupCounts = useMemo(() => {
    return {
      all: PREVIEW_MODELS.length,
      parts: PREVIEW_MODELS.filter((m) => m.group === "parts").length,
      doorlock: PREVIEW_MODELS.filter((m) => m.group === "doorlock").length,
      vrProps: PREVIEW_MODELS.filter((m) => m.group === "vrProps").length,
      printables: PREVIEW_MODELS.filter((m) => m.group === "printables").length,
      everyday: PREVIEW_MODELS.filter((m) => m.group === "everyday").length,
    };
  }, []);

  const handleModelReady = useCallback(
    (cy: number) => {
      setCenterY(cy);
      setReadyUrl(current.url);
      setLoadError(null);
    },
    [current.url],
  );

  const isLoading = readyUrl !== current.url && !loadError;

  const formatDims = (item: PreviewModelItem) => {
    const [x, y, z] = item.dims;
    return `${x} × ${y} × ${z} ${item.unit}`;
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100 md:flex-row">
      {/* 왼쪽: 간단한 부품 목록 */}
      <aside className="flex h-64 w-full shrink-0 flex-col border-b border-slate-800 bg-slate-900 md:h-full md:w-80 md:border-r md:border-b-0">
        <div className="border-b border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-sm font-black tracking-tight text-white">VOLTAIC 3D 부품 미리보기</h1>
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300">
              {PREVIEW_MODELS.length}종
            </span>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="부품 이름 또는 파일명 검색…"
            className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />

          <div className="mt-2.5 flex flex-wrap gap-1">
            {PREVIEW_MODEL_GROUPS.map((g) => {
              const active = group === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroup(g.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                    active
                      ? "bg-sky-500 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  {g.label} {groupCounts[g.id]}
                </button>
              );
            })}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2" aria-label="개선된 3D 모델 목록">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-slate-500">검색 결과가 없습니다.</p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item) => {
                const selected = item.id === current.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full rounded-lg px-3 py-2 text-left transition ${
                        selected
                          ? "bg-sky-500/20 text-white ring-1 ring-sky-400/60"
                          : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <div className="truncate text-xs font-bold">{item.name}</div>
                      <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="truncate font-mono">{item.file}</span>
                        <span className="ml-2 shrink-0 font-mono">{item.kb.toFixed(0)} KB</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </aside>

      {/* 오른쪽: 3D 스튜디오 뷰포트 */}
      <main className="relative flex min-h-0 flex-1 flex-col">
        {/* 상단 간단 툴바 */}
        <div className="pointer-events-none absolute top-4 right-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2">
          <div
            className={`pointer-events-auto rounded-xl border px-3.5 py-2 shadow-lg backdrop-blur ${
              lightBg
                ? "border-slate-300/80 bg-white/85 text-slate-900"
                : "border-slate-700/80 bg-slate-900/85 text-slate-100"
            }`}
          >
            <div className="text-sm font-black leading-tight">{current.name}</div>
            <div className={`mt-0.5 font-mono text-[11px] ${lightBg ? "text-slate-500" : "text-slate-400"}`}>
              {current.file}
              {currentIndex >= 0 && ` · ${currentIndex + 1} / ${filtered.length}`}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepSelection(-1)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 py-1.5 text-xs font-bold text-slate-200 shadow backdrop-blur transition hover:bg-slate-800"
              title="이전 부품 (←)"
            >
              ← 이전
            </button>
            <button
              type="button"
              onClick={() => stepSelection(1)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 py-1.5 text-xs font-bold text-slate-200 shadow backdrop-blur transition hover:bg-slate-800"
              title="다음 부품 (→)"
            >
              다음 →
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold shadow backdrop-blur transition ${
                autoRotate
                  ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                  : "border-slate-700/80 bg-slate-900/85 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {autoRotate ? "회전 중" : "회전 정지"}
            </button>
            <button
              type="button"
              onClick={() => setLightBg((v) => !v)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 py-1.5 text-xs font-bold text-slate-200 shadow backdrop-blur transition hover:bg-slate-800"
            >
              {lightBg ? "다크 배경" : "밝은 배경"}
            </button>
          </div>
        </div>

        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [2.55, 1.8, 2.85], fov: 38, near: 0.05, far: 100 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        >
          <color attach="background" args={[lightBg ? "#e2e8f0" : "#0f172a"]} />

          {/* 오프라인 로컬 스튜디오 환경광 */}
          <Environment resolution={256}>
            <group rotation={[-Math.PI / 3, 0, 1]}>
              <Lightformer form="rect" intensity={2.4} position={[0, 5, -2]} scale={[8, 4, 1]} color="#ffffff" />
              <Lightformer form="rect" intensity={1.6} position={[5, 2, 4]} scale={[5, 4, 1]} color="#e0f2fe" />
              <Lightformer form="rect" intensity={1.2} position={[-5, 2, 2]} scale={[5, 4, 1]} color="#fef3c7" />
              <Lightformer form="ring" intensity={0.9} position={[0, -4, 0]} scale={8} color="#94a3b8" />
            </group>
          </Environment>

          <ambientLight intensity={0.35} />
          <directionalLight position={[4, 6, 4]} intensity={1.35} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-4, 3, -3]} intensity={0.45} color="#cbd5e1" />

          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            minDistance={0.7}
            maxDistance={10}
          />

          <CameraAutoFrame centerY={centerY} resetSignal={current.id} controlsRef={controlsRef} />

          <ModelErrorBoundary resetKey={current.url} onError={setLoadError}>
            <Suspense fallback={null}>
              <NormalizedGlbModel
                key={current.url}
                url={current.url}
                autoRotate={autoRotate}
                onReady={handleModelReady}
              />
            </Suspense>
          </ModelErrorBoundary>

          <ContactShadows
            position={[0, -0.002, 0]}
            opacity={lightBg ? 0.35 : 0.55}
            scale={6}
            blur={2.2}
            far={3}
          />
          <gridHelper
            args={[6, 12, lightBg ? "#94a3b8" : "#334155", lightBg ? "#cbd5e1" : "#1e293b"]}
            position={[0, -0.004, 0]}
          />
        </Canvas>

        {/* 일반 DOM 오버레이로 로딩/오류 표시 (React 19 <Html> 동기 언마운트 오류 방지) */}
        {isLoading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="rounded-xl border border-slate-700/70 bg-slate-900/90 px-4 py-2 text-xs font-semibold text-slate-200 shadow-lg backdrop-blur">
              모델 불러오는 중…
            </div>
          </div>
        )}
        {loadError && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="rounded-xl border border-rose-500/40 bg-slate-900/90 px-4 py-3 text-center text-xs text-rose-200 shadow-lg">
              모델 로드 실패: {loadError}
            </div>
          </div>
        )}

        {/* 하단 간단 정보 표시 */}
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-10 flex flex-wrap items-end justify-between gap-2">
          <div
            className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] backdrop-blur ${
              lightBg
                ? "border-slate-300/80 bg-white/80 text-slate-700"
                : "border-slate-700/80 bg-slate-900/80 text-slate-300"
            }`}
          >
            치수 {formatDims(current)} · {current.tris.toLocaleString()} tris · {current.kb.toFixed(1)} KB
          </div>
          <div
            className={`rounded-xl border px-3 py-1.5 text-[11px] backdrop-blur ${
              lightBg
                ? "border-slate-300/80 bg-white/80 text-slate-600"
                : "border-slate-700/80 bg-slate-900/80 text-slate-400"
            }`}
          >
            드래그: 회전 · 휠: 확대/축소 · 우클릭: 이동 · ←/→: 부품 전환
          </div>
        </div>
      </main>
    </div>
  );
}
