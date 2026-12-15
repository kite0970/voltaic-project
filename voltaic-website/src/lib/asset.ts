/**
 * 정적 빌드(GitHub Pages 서브경로 /voltaic-project)와 로컬 개발(/) 모두에서
 * public/ 에셋 및 연결 사이트 경로가 깨지지 않도록 접두사를 붙여 준다.
 */
const rawBase = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

export const BASE_PATH = rawBase;

export function asset(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}

export const PORTALS = {
  main: {
    label: "Volume. 1 · 학습·실전",
    short: "학습·실전",
    href: "/",
    desc: "부품·회로 연결·도면 읽기·생활 제품 3D 조립 5단계",
  },
  lab: {
    label: "2D 랩 · 21개 미션",
    short: "2D 랩·미션",
    href: asset("/voltaic-lab/voltaic-complete.html"),
    desc: "2D Circuit Lab, 난이도별 21개 미션, 55종 부품 라이브러리",
  },
  lab3d: {
    label: "3D 부품 뷰어",
    short: "3D 부품",
    href: asset("/voltaic-lab/index.html"),
    desc: "55종 전자부품 3D 모델 뷰어",
  },
  vr: {
    label: "VR 실험실",
    short: "VR 실험실",
    href: process.env.NEXT_PUBLIC_VR_URL || asset("/vr/"),
    desc: "WebXR 3D/VR 전자회로 실험실",
  },
} as const;
