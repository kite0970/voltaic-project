#!/usr/bin/env node
/**
 * Volume. 1 통합 정적 빌드 검증 및 GitHub Pages(gh-pages) 동기화 스크립트.
 *
 * 사용법:
 *   node scripts/deploy-gh-pages.mjs --verify-only
 *   node scripts/deploy-gh-pages.mjs --sync-worktree /path/to/voltaic-gh-pages
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "out");

const REQUIRED_FILES = [
  "index.html",
  "parts/index.html",
  "build/index.html",
  "learn/index.html",
  "learn/lessons/index.html",
  "safety/index.html",
  "check/index.html",
  "exam/index.html",
  "me/index.html",
  "exam/sequence_01.png",
  "exam/internal_wiring.png",
  "exam/exam-01-18.pdf",
  "parts/home/flashlight.png",
  "parts/cds.png",
  "parts/capacitor.png",
  "parts/ammeter.png",
  "parts/relay.png",
  "parts/servo.png",
  "models/battery_9v.glb",
  "models/doorLockStand.glb",
  "models_everyday/flashlight.glb",
  "voltaic-lab/voltaic-complete.html",
  "voltaic-lab/index.html",
  "voltaic-lab/mission.html",
  "voltaic-lab/portal-bar.css",
  "voltaic-lab/portal-bar.js",
  "voltaic-lab/exam/sequence_01.png",
  "voltaic-lab/model-viewer.min.js",
  "voltaic-lab/draco/draco_decoder.wasm",
];

function verifyOut() {
  if (!fs.existsSync(outDir)) {
    throw new Error(`정적 출력 폴더가 없습니다: ${outDir} (먼저 npm run build:pages 실행 필요)`);
  }
  const missing = REQUIRED_FILES.filter((rel) => !fs.existsSync(path.join(outDir, rel)));
  if (missing.length) {
    throw new Error(`누락된 필수 파일 (${missing.length}건):\n  - ${missing.join("\n  - ")}`);
  }

  const glbs = fs.readdirSync(path.join(outDir, "voltaic-lab/models_compressed")).filter((f) => f.endsWith(".glb"));
  if (glbs.length < 51) {
    throw new Error(`voltaic-lab/models_compressed GLB 수가 부족합니다: ${glbs.length} (기대: 51)`);
  }

  // 포털 링크 및 브랜드 표기 확인
  const homeHtml = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  if (!homeHtml.includes("/voltaic-lab/voltaic-complete.html")) {
    throw new Error("홈 HTML에 2D 랩 포털 링크(/voltaic-lab/voltaic-complete.html)가 없습니다.");
  }
  const labHtml = fs.readFileSync(path.join(outDir, "voltaic-lab/voltaic-complete.html"), "utf8");
  if (!labHtml.includes("./portal-bar.js") || !labHtml.includes("Volume. 1")) {
    throw new Error("voltaic-lab/voltaic-complete.html에 portal-bar 또는 Volume. 1 타이틀이 없습니다.");
  }

  console.log(`✓ 정적 빌드 무결성 통과: 필수 파일 ${REQUIRED_FILES.length}건 + 2D 랩 GLB ${glbs.length}종 확인`);
}

function syncWorktree(targetDir) {
  const resolved = path.resolve(targetDir);
  if (!fs.existsSync(resolved)) {
    throw new Error(`대상 worktree 폴더가 없습니다: ${resolved}`);
  }
  const preserve = new Set([".git", "vr", ".nojekyll"]);
  for (const entry of fs.readdirSync(resolved)) {
    if (preserve.has(entry)) continue;
    fs.rmSync(path.join(resolved, entry), { recursive: true, force: true });
  }
  for (const entry of fs.readdirSync(outDir)) {
    if (preserve.has(entry)) continue;
    fs.cpSync(path.join(outDir, entry), path.join(resolved, entry), { recursive: true });
  }
  fs.writeFileSync(path.join(resolved, ".nojekyll"), "");
  console.log(`✓ ${resolved} 동기화 완료 (보존: .git, vr/, .nojekyll)`);
}

const args = process.argv.slice(2);
verifyOut();

const syncIdx = args.indexOf("--sync-worktree");
if (syncIdx >= 0) {
  const target = args[syncIdx + 1];
  if (!target) throw new Error("--sync-worktree 뒤에 경로를 지정하세요.");
  syncWorktree(target);
}
