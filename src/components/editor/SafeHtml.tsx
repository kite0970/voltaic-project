"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as THREE from "three";

export interface SafeHtmlProps {
  position?: [number, number, number];
  center?: boolean;
  distanceFactor?: number;
  zIndexRange?: [number, number];
  className?: string;
  children?: ReactNode;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function projectToScreen(obj: THREE.Object3D, camera: THREE.Camera, width: number, height: number): [number, number] {
  const pos = _v1.setFromMatrixPosition(obj.matrixWorld);
  pos.project(camera);
  return [(pos.x * 0.5 + 0.5) * width, (-pos.y * 0.5 + 0.5) * height];
}

function isBehindCamera(obj: THREE.Object3D, camera: THREE.Camera): boolean {
  const objectPos = _v1.setFromMatrixPosition(obj.matrixWorld);
  const cameraPos = _v2.setFromMatrixPosition(camera.matrixWorld);
  const delta = objectPos.sub(cameraPos);
  const camDir = camera.getWorldDirection(_v3);
  return delta.angleTo(camDir) > Math.PI / 2;
}

function computeDistanceScale(obj: THREE.Object3D, camera: THREE.Camera): number {
  if (camera instanceof THREE.OrthographicCamera) {
    return camera.zoom;
  }
  if (camera instanceof THREE.PerspectiveCamera) {
    const objectPos = _v1.setFromMatrixPosition(obj.matrixWorld);
    const cameraPos = _v2.setFromMatrixPosition(camera.matrixWorld);
    const vFov = (camera.fov * Math.PI) / 180;
    const dist = objectPos.distanceTo(cameraPos);
    const scaleFov = 2 * Math.tan(vFov / 2) * dist;
    return scaleFov > 1e-6 ? 1 / scaleFov : 1;
  }
  return 1;
}

function computeZIndex(obj: THREE.Object3D, camera: THREE.Camera, zIndexRange: [number, number]): number | undefined {
  if (camera instanceof THREE.PerspectiveCamera || camera instanceof THREE.OrthographicCamera) {
    const objectPos = _v1.setFromMatrixPosition(obj.matrixWorld);
    const cameraPos = _v2.setFromMatrixPosition(camera.matrixWorld);
    const dist = objectPos.distanceTo(cameraPos);
    const span = camera.far - camera.near;
    if (Math.abs(span) < 1e-6) return zIndexRange[0];
    const slope = (zIndexRange[1] - zIndexRange[0]) / span;
    const intercept = zIndexRange[1] - slope * camera.far;
    return Math.round(slope * dist + intercept);
  }
  return undefined;
}

/**
 * React 19 + R3F 9 환경에서 `@react-three/drei` `<Html>`이 `useLayoutEffect` cleanup 중
 * `root.unmount()`를 동기 호출하며 발생하는
 * "Attempted to synchronously unmount a root while React was already rendering" 오류를 방지한다.
 * DOM 요소는 즉시 제거하되 `root.unmount()`만 다음 태스크로 지연해 안전하게 정리한다.
 */
export function SafeHtml({
  position = [0, 0, 0],
  center = false,
  distanceFactor,
  zIndexRange = [16777271, 0],
  className,
  children,
}: SafeHtmlProps) {
  const { gl, camera, size, scene } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const elRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<Root | null>(null);
  const mountedRef = useRef(false);

  useLayoutEffect(() => {
    const target = gl.domElement.parentNode;
    const group = groupRef.current;
    if (!target || !group) return;

    const el = document.createElement("div");
    el.style.cssText = "position:absolute;top:0;left:0;transform-origin:0 0;overflow:visible;";
    scene.updateMatrixWorld();
    group.updateWorldMatrix(true, false);
    const [x, y] = projectToScreen(group, camera, size.width, size.height);
    const scale = distanceFactor === undefined ? 1 : computeDistanceScale(group, camera) * distanceFactor;
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    el.style.display = isBehindCamera(group, camera) ? "none" : "block";
    target.appendChild(el);

    const root = createRoot(el);
    elRef.current = el;
    rootRef.current = root;
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      elRef.current = null;
      rootRef.current = null;
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
      // React 19 렌더/커밋 사이클과 겹치지 않도록 다음 태스크에서 안전하게 언마운트
      setTimeout(() => {
        root.unmount();
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  useEffect(() => {
    if (!mountedRef.current || !rootRef.current) return;
    rootRef.current.render(
      <div
        className={className}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transform: center ? "translate3d(-50%,-50%,0)" : "none",
        }}
      >
        {children}
      </div>,
    );
  }, [center, children, className]);

  useFrame(() => {
    const group = groupRef.current;
    const el = elRef.current;
    if (!group || !el) return;

    camera.updateMatrixWorld();
    group.updateWorldMatrix(true, false);

    const behind = isBehindCamera(group, camera);
    el.style.display = behind ? "none" : "block";
    if (behind) return;

    const [x, y] = projectToScreen(group, camera, size.width, size.height);
    const scale = distanceFactor === undefined ? 1 : computeDistanceScale(group, camera) * distanceFactor;
    el.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;

    const z = computeZIndex(group, camera, zIndexRange);
    if (z !== undefined) {
      el.style.zIndex = String(z);
    }
  });

  return <group ref={groupRef} position={position} />;
}
