"use client";

import { useBounds } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

/** 모델이 다 불러와진 뒤에 카메라를 다시 맞춘다. 첫 접속에서 화면이 엉뚱하게 확대되는 것을 막는다. */
export function Refit() {
  const api = useBounds();
  const n = useRef(0);
  useFrame(() => {
    n.current++;
    if (n.current === 15 || n.current === 60) api.refresh().clip().fit();
  });
  return null;
}
