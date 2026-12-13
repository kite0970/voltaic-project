/**
 * 생활 사물 완성품 GLB(초인종, 손전등, 모스 전신기, 로봇청소기, 책상 스탠드)를 코드로 만든다.
 *
 * 규격: 단위 mm (1 unit = 1 mm), Y-up, 바닥 Y = 0, 바닥 가운데가 원점.
 * 노드: Shell(겉껍데기 조각들)과 Inside(건전지, 스위치, 부저/모터/LED, 빨강과 검정 전선)를 따로 묶는다.
 *   Shell의 각 조각에는 분해도에서 떨어질 방향을 userData.explode = [x, y, z] (가장 긴 변 = 1)로 적는다.
 *   Inside 안에서 회로 부품 그룹 이름은 회로 부품 번호(BT1, SW1, PB1, R1, LED1, BZ1, M1)와 같다.
 *   4단계에서 이 자리를 부품을 끼워 넣을 자리(가이드)로 쓴다.
 * 재질: 책상 스탠드는 디자인 시스템 색(M), 나머지는 실제 제품에 가까운 색(R)을 쓴다.
 * 루트의 userData.keepUp이 true이면 4단계에서 눕히지 않고 놓인 그대로 연다.
 *
 * 실행: node scripts/build-everyday-glb.mjs
 * 손풍기는 3d-only 브랜치의 handFan.glb(김수연 자체 모델링)를 그대로 쓴다.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// GLTFExporter가 binary로 내보낼 때 쓰는 FileReader를 Node에 맞춰 둔다
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onload?.({ target: this });
      this.onloadend?.({ target: this });
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buf).toString("base64")}`;
      this.onload?.({ target: this });
      this.onloadend?.({ target: this });
    });
  }
};

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "models_everyday");

/* ---------- 재질 (디자인 시스템 색) ---------- */
const M = {
  white: new THREE.MeshStandardMaterial({ name: "CaseWhite", color: "#ffffff", roughness: 0.82, metalness: 0 }),
  light: new THREE.MeshStandardMaterial({ name: "CaseLight", color: "#ecece8", roughness: 0.86, metalness: 0 }),
  paper: new THREE.MeshStandardMaterial({ name: "CasePaper", color: "#f4f4f2", roughness: 0.9, metalness: 0 }),
  ink: new THREE.MeshStandardMaterial({ name: "Ink", color: "#111110", roughness: 0.7, metalness: 0 }),
  lemon: new THREE.MeshStandardMaterial({ name: "AccentLemon", color: "#f7f249", roughness: 0.55, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ name: "Metal", color: "#c9c9c3", roughness: 0.32, metalness: 0.8 }),
  red: new THREE.MeshStandardMaterial({ name: "WireRed", color: "#ff3333", roughness: 0.5, metalness: 0 }),
  black: new THREE.MeshStandardMaterial({ name: "WireBlack", color: "#111110", roughness: 0.5, metalness: 0 }),
  led: new THREE.MeshStandardMaterial({ name: "LedLens", color: "#fcf9c4", roughness: 0.2, metalness: 0, emissive: "#000000" }),
  board: new THREE.MeshStandardMaterial({ name: "Board", color: "#656561", roughness: 0.75, metalness: 0 }),
};

/* ---------- 도형 도우미 ---------- */
const mesh = (name, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(x, y, z);
  return m;
};
const group = (name, kids = [], explode) => {
  const g = new THREE.Group();
  g.name = name;
  kids.forEach((k) => g.add(k));
  if (explode) g.userData.explode = explode;
  return g;
};

/** XY 둥근 사각형을 +Z로 밀어낸 판 (앞면 모서리를 살짝 둥글린다) */
function roundedPlate(w, h, d, r, bevel = 1.2) {
  const s = new THREE.Shape();
  const x = -w / 2 + bevel;
  const y = -h / 2 + bevel;
  const W = w - bevel * 2;
  const H = h - bevel * 2;
  const rr = Math.max(0.5, r - bevel);
  s.moveTo(x + rr, y);
  s.lineTo(x + W - rr, y);
  s.quadraticCurveTo(x + W, y, x + W, y + rr);
  s.lineTo(x + W, y + H - rr);
  s.quadraticCurveTo(x + W, y + H, x + W - rr, y + H);
  s.lineTo(x + rr, y + H);
  s.quadraticCurveTo(x, y + H, x, y + H - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, bevel);
  return g;
}
/** 세로(Y) 원기둥 */
const cylY = (r, h, seg = 48, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg);
/** 앞(Z) 방향 원기둥 */
const cylZ = (r, h, seg = 48) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2);
/** 전선: 점을 지나는 둥근 관 */
const wire = (name, pts, mat, r = 0.9) => mesh(name, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal", 0.2), Math.max(24, pts.length * 16), r, 8, false), mat);

/** 9V 건전지: 긴 변이 axis 방향, 위쪽 끝에 단자 두 개 */
function battery9v(name, pos, axis = "x") {
  const body = mesh("Body", new THREE.BoxGeometry(48, 26, 17), M.ink);
  const label = mesh("Label", new THREE.BoxGeometry(30, 26.2, 17.2), M.lemon, -4, 0, 0);
  const t1 = mesh("TermPlus", cylY(3, 3, 16).rotateZ(-Math.PI / 2), M.metal, 25.5, 0, -4.5);
  const t2 = mesh("TermMinus", cylY(4, 3, 6).rotateZ(-Math.PI / 2), M.metal, 25.5, 0, 4.5);
  const g = group(name, [body, label, t1, t2]);
  if (axis === "y") g.rotation.z = Math.PI / 2;
  g.position.set(...pos);
  return g;
}
/** AA 건전지 4개 묶음 (6V) */
function batteryPack6v(name, pos) {
  const holder = mesh("Holder", new THREE.BoxGeometry(58, 15, 62), M.ink);
  const cells = [-21, -7, 7, 21].map((x, i) => mesh(`Cell${i + 1}`, cylY(6.9, 50, 24).rotateX(Math.PI / 2), i % 2 ? M.lemon : M.metal, x, 5, 0));
  const g = group(name, [holder, ...cells]);
  g.position.set(...pos);
  return g;
}
/** 저항: 몸통 + 색띠 + 다리 */
function resistor(name, pos, rotY = 0) {
  const body = mesh("Body", cylY(2.2, 10, 16).rotateZ(Math.PI / 2), M.paper);
  const bands = [-3, -1, 1].map((x, i) => mesh(`Band${i}`, cylY(2.3, 0.9, 16).rotateZ(Math.PI / 2), i === 1 ? M.red : M.ink, x, 0, 0));
  const legs = mesh("Legs", cylY(0.35, 22, 8).rotateZ(Math.PI / 2), M.metal);
  const g = group(name, [body, ...bands, legs]);
  g.position.set(...pos);
  g.rotation.y = rotY;
  return g;
}
/** 5mm LED: 렌즈 + 다리 두 개 */
function led(name, pos, rot = [0, 0, 0]) {
  const lens = mesh("Lens", new THREE.CapsuleGeometry(2.5, 3, 4, 16), M.led, 0, 5, 0);
  lens.name = `${name}_Lens`;
  const rim = mesh("Rim", cylY(2.9, 1, 16), M.led, 0, 2.6, 0);
  const a = mesh("LegA", cylY(0.3, 6, 6), M.metal, -1.2, -1, 0);
  const b = mesh("LegB", cylY(0.3, 7, 6), M.metal, 1.2, -1.5, 0);
  const g = group(name, [lens, rim, a, b]);
  g.position.set(...pos);
  g.rotation.set(...rot);
  return g;
}
/** 밀기 스위치 */
function slideSwitch(name, pos, rot = [0, 0, 0]) {
  const body = mesh("Body", new THREE.BoxGeometry(14, 7, 6), M.ink);
  const knob = mesh("Knob", new THREE.BoxGeometry(4, 5, 4), M.lemon, 2.5, 5.5, 0);
  const g = group(name, [body, knob]);
  g.position.set(...pos);
  g.rotation.set(...rot);
  return g;
}

/* ================================================================
 * 책상 스탠드: 묵직한 원형 받침대 + 꺾이는 가는 팔 + 전등 갓
 * ================================================================ */
function deskLamp() {
  const basePlate = mesh("BasePlate", cylY(56, 6, 72), M.light, 0, 3, 0);
  const feet = mesh("BaseFoot", new THREE.TorusGeometry(50, 1.2, 8, 72).rotateX(Math.PI / 2), M.ink, 0, 1.2, 0);
  const plate = group("BasePlate", [basePlate, feet], [0, -0.16, 0]);

  const domeGeo = new THREE.LatheGeometry(
    [
      [53, 0],
      [54, 2],
      [54, 10],
      [50, 16],
      [36, 19.5],
      [0, 20],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    72,
  );
  const cover = mesh("BaseCover", domeGeo, M.white, 0, 6, 0);
  const swPad = mesh("SwitchPad", cylY(7, 2.4, 32), M.lemon, 26, 25.4, 22);
  const coverPiece = group("BaseCover", [cover, swPad], [0, 0.1, 0]);

  // 팔: 받침 → 팔꿈치 → 갓
  const p0 = new THREE.Vector3(-18, 26, -8);
  const p1 = new THREE.Vector3(-6, 150, -8);
  const p2 = new THREE.Vector3(66, 196, -8);
  const rod = (name, a, b, r = 3.2) => {
    const len = a.distanceTo(b);
    const m = mesh(name, cylY(r, len, 20), M.light);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return m;
  };
  const hinge = (name, at) => mesh(name, cylZ(6.5, 12, 32), M.ink, at.x, at.y, at.z);
  const armPiece = group("Arm", [rod("ArmLower", p0, p1), rod("ArmUpper", p1, p2), hinge("HingeBase", p0), hinge("HingeElbow", p1), hinge("HingeHead", p2)], [0, 0.26, 0]);

  // 갓: 아래로 열린 원뿔, 바깥은 흰색, 테두리는 레몬
  const shadeGeo = new THREE.LatheGeometry(
    [
      [10, 0],
      [13, 4],
      [30, 34],
      [34, 40],
    ].map(([x, y]) => new THREE.Vector2(x, -y)),
    64,
  );
  const shadeMat = M.white.clone();
  shadeMat.side = THREE.DoubleSide;
  shadeMat.name = "ShadeWhite";
  const shade = mesh("ShadeShell", shadeGeo, shadeMat);
  const rim = mesh("ShadeRim", new THREE.TorusGeometry(34, 1.6, 12, 64).rotateX(Math.PI / 2), M.lemon, 0, -40, 0);
  const cap = mesh("ShadeCap", cylY(11, 6, 32), M.ink, 0, 2, 0);
  const shadeGroup = group("Shade", [shade, rim, cap], [0.16, 0.42, 0]);
  shadeGroup.position.set(80, 194, -8);
  shadeGroup.rotation.z = -0.32;

  const shell = group("Shell", [plate, coverPiece, armPiece, shadeGroup]);

  // 안쪽: 받침대 속 건전지와 스위치, 저항 둘, 갓 속 LED 둘, 팔을 따라 올라가는 전선
  const bat = battery9v("Battery9V", [-8, 17, 10]);
  const sw = slideSwitch("Switch", [26, 20, 22]);
  const r1 = resistor("Resistor1", [-30, 12, -24], 0.2);
  const r2 = resistor("Resistor2", [-30, 12, -32], 0.2);
  const ledBoard = mesh("LedBoard", cylY(14, 1.6, 32), M.board, 0, -6, 0);
  const l1 = led("LED1", [-6, -8, 0], [Math.PI, 0, 0]);
  const l2 = led("LED2", [6, -8, 0], [Math.PI, 0, 0]);
  const ledGroup = group("ShadeLeds", [ledBoard, l1, l2]);
  ledGroup.position.copy(shadeGroup.position);
  ledGroup.rotation.copy(shadeGroup.rotation);
  const up = (dx) => [
    [-18 + dx, 24, -4],
    [-12 + dx, 90, -3.4],
    [-6 + dx, 150, -3.4],
    [30 + dx, 174, -3.4],
    [66, 192, -3.4],
    [76, 186, -6],
  ];
  const red = wire("WireRedArm", up(1.4), M.red, 0.8);
  const blk = wire("WireBlackArm", up(-1.4), M.black, 0.8);
  const red2 = wire("WireRedBase", [[16, 17, 10], [24, 18, 18]], M.red, 0.8);
  const red3 = wire("WireRedRes", [[30, 18, 22], [10, 14, -20], [-24, 13, -24]], M.red, 0.8);
  const blk2 = wire("WireBlackBase", [[16, 17, 4], [0, 15, -10], [-18, 22, -6]], M.black, 0.8);
  const inside = group("Inside", [bat, sw, r1, r2, ledGroup, red, blk, red2, red3, blk2]);
  return group("DeskLamp", [shell, inside]);
}

/* ================================================================
 * 실제 제품에 가까운 재질 (노랑 포인트 없이)
 * ================================================================ */
const std = (name, color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });
const R = {
  abs: std("AbsWhite", "#f1f0ec", 0.46),
  absGrey: std("AbsGrey", "#cdcdc9", 0.55),
  absIn: std("AbsInner", "#dcdbd6", 0.7, 0, { side: THREE.DoubleSide }),
  absWhite2: std("AbsWhiteShell", "#f3f2ee", 0.42, 0, { side: THREE.DoubleSide }),
  dark: std("DarkGrey", "#3b3d41", 0.5, 0, { side: THREE.DoubleSide }),
  black: std("BlackPlastic", "#1a1a1c", 0.42),
  gloss: std("GlossBlack", "#0b0b0d", 0.1, 0.15),
  rubber: std("Rubber", "#222224", 0.95),
  chrome: std("Chrome", "#e2e4e7", 0.12, 1, { side: THREE.DoubleSide }),
  steel: std("Steel", "#b4b8be", 0.32, 0.9),
  anod: std("Anodized", "#2c2f34", 0.36, 0.7, { side: THREE.DoubleSide }),
  brass: std("Brass", "#b98c3c", 0.3, 0.9),
  wood: std("Walnut", "#6c4327", 0.58),
  woodDark: std("WalnutDark", "#4b2d19", 0.7),
  enamel: std("Enamel", "#2e4137", 0.36, 0.2, { side: THREE.DoubleSide }),
  pcb: std("Pcb", "#1d5a36", 0.55),
  chip: std("Chip", "#141416", 0.4),
  glass: std("LensGlass", "#e3edf2", 0.04, 0, { transparent: true, opacity: 0.3 }),
  frost: std("Frosted", "#eceeee", 0.35, 0, { transparent: true, opacity: 0.82 }),
  smoke: std("Smoke", "#3b3f45", 0.15, 0, { transparent: true, opacity: 0.7 }),
  ledWhite: std("LedLensWhite", "#f3f3ee", 0.18),
  ledRed: std("LedLensRed", "#d8443b", 0.16),
  ledBlue: std("LedLensBlue", "#a8cbee", 0.2),
  wireRed: std("CableRed", "#c92b2b", 0.45),
  wireBlack: std("CableBlack", "#151515", 0.45),
  batt: std("BatteryLabel", "#25324a", 0.4),
  cell: std("CellLabel", "#3a3f47", 0.4),
  resBody: std("ResistorBody", "#d8c49c", 0.6),
};
const BAND = { yellow: "#e3bd2a", violet: "#6c3fa2", brown: "#6b3a1e", red: "#c8312b", gold: "#c9a447", black: "#151515" };
const bandMat = Object.fromEntries(Object.entries(BAND).map(([k, c]) => [k, std(`Band_${k}`, c, 0.5)]));

const rbox = (w, h, d, r = 1.2, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const cylX = (r, h, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg).rotateZ(Math.PI / 2);
/** X축 둘레로 돌린 단면. prof = [[반지름, x], ...]. phi 구간으로 반쪽만 만들 수 있다 */
const latheX = (prof, phiStart = 0, phiLen = Math.PI * 2, seg = 72) => new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg, phiStart, phiLen).rotateZ(-Math.PI / 2);
/** Y축 둘레로 돌린 단면. prof = [[반지름, y], ...] */
const latheY = (prof, phiStart = 0, phiLen = Math.PI * 2, seg = 96) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);
const place = (g, pos, rot = [0, 0, 0]) => {
  g.position.set(...pos);
  g.rotation.set(...rot);
  return g;
};

/* ---------- 실제 부품 모양 (Inside용). 이름은 회로 부품 번호 ---------- */
/** 9V 건전지: 긴 변 x 46, 높이 y 24, 두께 z 16. +x 끝에 스냅 단자 */
function bat9(name, pos, rot) {
  const body = mesh("Body", rbox(44, 24, 16, 1.6), R.black, -1, 0, 0);
  const label = mesh("Label", rbox(30, 24.4, 16.4, 1.8), R.batt, -5, 0, 0);
  const cap = mesh("Cap", rbox(2.4, 22, 14, 0.8), R.steel, 22, 0, 0);
  const tp = mesh("TermPlus", cylX(3, 3.5, 20), R.steel, 24.5, 0, -4.5);
  const tm = mesh("TermMinus", cylX(4, 3.5, 6), R.steel, 24.5, 0, 4.5);
  return place(group(name, [body, label, cap, tp, tm]), pos, rot);
}
/** AA 4개 홀더(6V): 58 × 15 × 62 */
function pack6(name, pos, rot) {
  const holder = mesh("Holder", rbox(58, 9, 62, 1.5), R.black, 0, -3, 0);
  const cells = [-21, -7, 7, 21].flatMap((x, i) => [
    mesh(`Cell${i + 1}`, new THREE.CylinderGeometry(6.9, 6.9, 48, 28).rotateX(Math.PI / 2), R.cell, x, 3, 0),
    mesh(`CellCap${i + 1}`, new THREE.CylinderGeometry(6.9, 6.9, 2, 28).rotateX(Math.PI / 2), R.steel, x, 3, i % 2 ? 25 : -25),
  ]);
  return place(group(name, [holder, ...cells]), pos, rot);
}
/** 누름 스위치(택트): 12 × 12, 위로 누른다 */
function tact(name, pos, rot) {
  const base = mesh("Base", rbox(12, 3.6, 12, 0.6), R.black, 0, 1.8, 0);
  const frame = mesh("Frame", new THREE.BoxGeometry(12.2, 0.5, 12.2), R.steel, 0, 3.8, 0);
  const plunger = mesh("Plunger", new THREE.CylinderGeometry(3.4, 3.4, 3.6, 28), R.black, 0, 5.6, 0);
  const legs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => mesh("Leg", new THREE.BoxGeometry(0.8, 3, 0.4), R.steel, sx * 6.2, -1, sz * 4.5)));
  return place(group(name, [base, frame, plunger, ...legs]), pos, rot);
}
/** 밀기 스위치: 15 × 6 × 6 금속 몸통 + 검정 손잡이 */
function slide(name, pos, rot) {
  const shell = mesh("Shell", rbox(15, 6, 6, 0.4), R.steel, 0, 3, 0);
  const knob = mesh("Knob", rbox(4, 4, 3, 0.5), R.black, 2.5, 7.5, 0);
  const legs = [-4, 0, 4].map((x) => mesh("Leg", new THREE.BoxGeometry(0.8, 3.5, 0.4), R.steel, x, -1.7, 0));
  return place(group(name, [shell, knob, ...legs]), pos, rot);
}
/** 5mm LED: 렌즈가 +y */
function ledR(name, pos, rot, lens = R.ledWhite) {
  const l = mesh("Lens", new THREE.CapsuleGeometry(2.5, 3.4, 6, 20), lens, 0, 5.2, 0);
  const rim = mesh("Rim", new THREE.CylinderGeometry(2.9, 2.9, 1, 20), lens, 0, 2.6, 0);
  const a = mesh("LegA", new THREE.CylinderGeometry(0.3, 0.3, 6, 6), R.steel, -1.2, -1, 0);
  const b = mesh("LegB", new THREE.CylinderGeometry(0.3, 0.3, 7.5, 6), R.steel, 1.2, -1.6, 0);
  return place(group(name, [l, rim, a, b]), pos, rot);
}
/** 저항: x 방향, 색띠 */
function resR(name, pos, rot, bands) {
  const body = mesh("Body", new THREE.CapsuleGeometry(2.3, 6.4, 6, 18).rotateZ(Math.PI / 2), R.resBody);
  const bs = bands.map((c, i) => mesh(`Band${i}`, cylX(2.42, 0.9, 18), bandMat[c], -3 + i * 1.8 + (i === bands.length - 1 ? 1.4 : 0), 0, 0));
  const legs = mesh("Legs", cylX(0.32, 24, 8), R.steel);
  return place(group(name, [body, ...bs, legs]), pos, rot);
}
/** 부저: 위(+y)로 소리 구멍 */
function buzzerR(name, pos, rot) {
  const body = mesh("Body", new THREE.CylinderGeometry(11, 11, 9, 40), R.black, 0, 4.5, 0);
  const top = mesh("Top", new THREE.CylinderGeometry(10.4, 10.4, 0.4, 40), R.gloss, 0, 9.1, 0);
  const hole = mesh("Hole", new THREE.CylinderGeometry(1.8, 1.8, 0.6, 16), R.steel, 0, 9.3, 0);
  const legs = [-3.8, 3.8].map((x) => mesh("Leg", new THREE.CylinderGeometry(0.35, 0.35, 5, 6), R.steel, x, -2, 0));
  return place(group(name, [body, top, hole, ...legs]), pos, rot);
}
/** DC 모터: 축이 +y */
function motorR(name, pos, rot) {
  const can = mesh("Can", new THREE.CylinderGeometry(12, 12, 24, 36), R.steel, 0, 12, 0);
  const cap = mesh("EndCap", new THREE.CylinderGeometry(11.6, 11.6, 3, 36), R.black, 0, -1.4, 0);
  const boss = mesh("Boss", new THREE.CylinderGeometry(4, 4, 2, 20), R.steel, 0, 25, 0);
  const shaft = mesh("Shaft", new THREE.CylinderGeometry(1, 1, 10, 12), R.brass, 0, 29, 0);
  const tabs = [-5, 5].map((x) => mesh("Tab", new THREE.BoxGeometry(2, 3, 0.4), R.brass, x, -4, 0));
  return place(group(name, [can, cap, boss, shaft, ...tabs]), pos, rot);
}
const cable = (name, pts, red) => wire(name, pts, red ? R.wireRed : R.wireBlack, 0.85);

/* ================================================================
 * 초인종: 벽에 붙이는 흰색 본체, 회색 뒤판, 스테인리스 버튼, 빛나는 링, 스피커 구멍
 * 앞면이 +Z, 70 × 120 × 28 mm (뒤판 8, 앞 커버 20)
 * ================================================================ */
function doorbell() {
  const W = 70;
  const H = 120;
  const yc = H / 2;
  const back = mesh("BackPlate", roundedPlate(W, H, 8, 12, 1), R.absGrey, 0, yc, 0);
  const wallScrews = [-1, 1].flatMap((s, i) => [
    mesh(`WallScrewSeat${i}`, cylZ(4.2, 0.6, 28), R.absIn, 0, yc + s * 46, 8.1),
    mesh(`WallScrew${i}`, cylZ(2.8, 1.4, 28), R.steel, 0, yc + s * 46, 8.6),
    mesh(`WallScrewSlot${i}`, new THREE.BoxGeometry(4, 0.5, 0.4), R.black, 0, yc + s * 46, 9.4),
  ]);
  const bossList = [
    [-27, 12],
    [27, 12],
    [-27, 108],
    [27, 108],
  ].map(([x, y], i) => mesh(`Boss${i}`, cylZ(2.6, 6, 20), R.absIn, x, y, 11));
  const cableHole = mesh("CableHole", cylZ(3.2, 0.6, 24), R.black, 0, 30, 8.2);
  const backPiece = group("BackPlate", [back, ...wallScrews, ...bossList, cableHole], [0, 0, -0.42]);

  const cover = mesh("CoverBody", roundedPlate(W - 1, H - 1, 20, 11.5, 3), R.abs, 0, yc, 8);
  // 스피커 구멍: 동심원
  const holes = [];
  [
    [0, 1],
    [3.6, 6],
    [7.2, 12],
    [10.8, 18],
  ].forEach(([r, n]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      holes.push(mesh(`SpeakerHole`, cylZ(0.9, 0.8, 12), R.gloss, Math.cos(a) * r, 96 + Math.sin(a) * r, 27.9));
    }
  });
  const speakerPad = mesh("SpeakerPad", cylZ(14, 0.5, 64), R.absGrey, 0, 96, 27.6);
  const ringChrome = mesh("ButtonBezel", new THREE.TorusGeometry(16.5, 1.7, 20, 96), R.chrome, 0, 55, 28);
  const lightRing = mesh("LightRing", new THREE.TorusGeometry(14.2, 0.9, 16, 96), R.ledBlue, 0, 55, 28);
  const label = mesh("NameWindow", roundedPlate(38, 11, 1.2, 2.5, 0.4), R.frost, 0, 22, 27.6);
  const bellDome = new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const bellIcon = [mesh("BellIcon", bellDome, R.dark, -13, 22.4, 28.8), mesh("BellBase", new THREE.BoxGeometry(6.4, 0.8, 0.6), R.dark, -13, 21.9, 28.9), mesh("BellDot", cylZ(0.7, 0.6, 12), R.dark, -13, 20.9, 28.9)];
  const lines = [0, 1].map((i) => mesh("NameLine", new THREE.BoxGeometry(16 - i * 5, 0.8, 0.3), R.absGrey, 4 - i * 2.5, 23.6 - i * 3.2, 28.9));
  const bottomScrew = mesh("BottomScrew", new THREE.CylinderGeometry(1.6, 1.6, 0.6, 20), R.steel, 0, 0.7, 18);
  const coverPiece = group("FrontCover", [cover, speakerPad, ...holes, ringChrome, lightRing, label, ...bellIcon, ...lines, bottomScrew], [0, 0, 0.32]);

  const domeGeo = new THREE.SphereGeometry(12.4, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  domeGeo.scale(1, 1, 0.22);
  const dome = mesh("ButtonFace", domeGeo, R.steel, 0, 55, 29.4);
  const skirt = mesh("ButtonSkirt", cylZ(12.4, 2.4, 64), R.steel, 0, 55, 28.4);
  const dot = mesh("ButtonDot", cylZ(1.6, 0.4, 20), R.dark, 0, 55, 32.2);
  const buttonPiece = group("PushButton", [dome, skirt, dot], [0, 0, 0.62]);

  const shell = group("Shell", [backPiece, coverPiece, buttonPiece]);

  // 안쪽: 9V 건전지(아래), 누름 스위치(버튼 뒤), 부저(스피커 뒤), 기판, 전선
  const board = group("MainBoard", [
    mesh("Pcb", new THREE.BoxGeometry(50, 66, 1.6), R.pcb, 0, 0, 0),
    mesh("Ic", new THREE.BoxGeometry(8, 6, 1.6), R.chip, 15, -16, 1.6),
    mesh("Cap", new THREE.CylinderGeometry(2.5, 2.5, 6, 18).rotateX(Math.PI / 2), R.dark, -16, -18, 3.6),
    mesh("Crystal", rbox(6, 2.4, 2, 0.6), R.steel, 16, 14, 1.8),
  ]);
  board.position.set(0, 70, 10);
  const pb = tact("PB1", [0, 55, 11], [Math.PI / 2, 0, 0]);
  const bz = buzzerR("BZ1", [0, 96, 11], [Math.PI / 2, 0, 0]);
  const bt = bat9("BT1", [0, 22, 17]);
  const w1 = cable("WireRed1", [[24.5, 22, 12.5], [30, 32, 12], [20, 48, 12], [6, 52, 13]], true);
  const w2 = cable("WireRed2", [[5, 59, 13], [12, 76, 12], [6, 92, 13]], true);
  const w3 = cable("WireBlack1", [[-6, 96, 12], [-24, 84, 12], [-29, 40, 12], [-18, 30, 13], [24.5, 22, 21.5]], false);
  const inside = group("Inside", [board, pb, bz, bt, w1, w2, w3]);
  return group("Doorbell", [shell, inside]);
}

/* ================================================================
 * 손전등: 검은 아노다이징 몸통을 위아래 반쪽으로 나눈 하우징 + 크롬 베젤과 렌즈 + 고무 꼬리 캡
 * 길이가 X(+X가 앞), 중심선 높이 24, 147 × 49 × 49 mm. 눕히지 않고 위 반쪽을 들어 연다.
 * ================================================================ */
function flashlight() {
  const CY = 26;
  const gap = 0.09;
  const lower = [gap, Math.PI - gap * 2];
  const upper = [Math.PI + gap, Math.PI - gap * 2];
  // 몸통과 머리 단면 (안팎 두께 1.5)
  const prof = [
    [15.5, -66],
    [17, -66],
    [17, 36],
    [18, 39],
    [24, 58],
    [24.5, 61],
    [23, 61],
    [22.5, 58],
    [16.5, 40],
    [15.5, 36],
    [15.5, -66],
  ];
  const half = (name, [a, b], mat) => mesh(name, latheX(prof, a, b), mat, 0, CY, 0);
  const ridges = (side) =>
    Array.from({ length: 7 }, (_, i) => {
      const x = -58 + i * 6.5;
      return mesh(`Grip${i}`, latheX([[17, x], [17.9, x + 1], [17.9, x + 3], [17, x + 4]], side[0], side[1], 64), R.anod, 0, CY, 0);
    });
  // 아래 반쪽: 건전지 받침 리브와 LED 받침이 들어 있다
  const ribs = [-62, -12, 8, 32].map((x, i) => mesh(`Rib${i}`, latheX([[11, x], [15.5, x], [15.5, x + 1.6], [11, x + 1.6]], lower[0], lower[1], 48), R.dark, 0, CY, 0));
  const lowerPiece = group("LowerHousing", [half("BodyLower", lower, R.anod), ...ridges(lower), ...ribs], [0, -0.36, 0]);

  const boot = mesh("SwitchBoot", rbox(16, 5, 11, 2.2), R.rubber, -4, CY + 17.2, 0);
  const bootRing = mesh("SwitchBezel", rbox(19, 2.6, 14, 1.2), R.steel, -4, CY + 16.4, 0);
  const lanyard = mesh("ClipRail", rbox(30, 2.4, 5, 1), R.steel, -40, CY + 17.4, 0);
  const upperPiece = group("UpperCover", [half("BodyUpper", upper, R.anod), ...ridges(upper), bootRing, boot, lanyard], [0, 0.46, 0]);

  // 베젤: 크롬 링 + 렌즈 + 반사판
  const bezel = mesh("Bezel", latheX([[23, 60], [25.2, 60], [25.6, 63], [25.6, 70], [22, 70]], 0, Math.PI * 2, 96), R.chrome, 0, CY, 0);
  const crown = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return mesh("Crown", rbox(3, 2.2, 5, 0.6), R.chrome, 70.6, CY + Math.cos(a) * 24, Math.sin(a) * 24);
  });
  const lens = mesh("Lens", cylX(22.4, 1.6, 64), R.glass, 68.6, CY, 0);
  const reflector = mesh("Reflector", latheX([[5, 47], [12, 55], [18.5, 62], [22, 67.5]], 0, Math.PI * 2, 64), R.chrome, 0, CY, 0);
  const bezelPiece = group("Bezel", [bezel, ...crown, lens, reflector], [0.58, 0.04, 0]);

  const tail = mesh("TailCap", latheX([[15.6, -66], [17.6, -66], [17.6, -76], [16, -78], [0, -78]], 0, Math.PI * 2, 64), R.anod, 0, CY, 0);
  const tailBtn = mesh("TailButton", cylX(8, 1.6, 40), R.rubber, -78.4, CY, 0);
  const tailPiece = group("TailCap", [tail, tailBtn], [-0.5, 0.04, 0]);

  const shell = group("Shell", [lowerPiece, upperPiece, bezelPiece, tailPiece]);

  // 안쪽: 9V 건전지, 밀기 스위치(고무 버튼 아래), 저항, LED와 받침 기판
  const bt = bat9("BT1", [-37, CY, 0]);
  const sw = slide("SW1", [-4, CY + 8, 0]);
  const r1 = resR("R1", [18, CY - 3, 0], [0, 0, 0], ["yellow", "violet", "brown", "gold"]);
  const ledBoard = mesh("LedBoard", cylX(12, 1.6, 40), R.pcb, 45, CY, 0);
  const led = ledR("LED1", [47, CY, 0], [0, 0, -Math.PI / 2], R.ledWhite);
  const w1 = cable("WireRed1", [[-12, CY, -4.5], [-10, CY + 6, -4], [-8, CY + 9, -2]], true);
  const w2 = cable("WireRed2", [[0, CY + 9, 0], [6, CY + 4, -3], [7, CY - 3, -2]], true);
  const w3 = cable("WireRed3", [[29, CY - 3, 0], [38, CY - 2, -2], [46, CY - 1.2, -1]], true);
  const w4 = cable("WireBlack1", [[46, CY + 1.2, 1], [38, CY - 8, 6], [0, CY - 11, 7], [-12, CY, 4.5]], false);
  const inside = group("Inside", [bt, sw, r1, ledBoard, led, w1, w2, w3, w4]);
  const root = group("Flashlight", [shell, inside]);
  root.userData.keepUp = true;
  return root;
}

/* ================================================================
 * 모스 전신기: 호두나무 받침 + 짙은 녹색 에나멜 덮개 + 황동 전건(누름 손잡이) + 크롬 스피커 그릴과 빨간 표시등
 * 170 × 72 × 100 mm, 앞이 +Z
 * ================================================================ */
function telegraph() {
  const BY = 17; // 받침 윗면
  const plinth = mesh("Plinth", rbox(170, 14, 100, 3, 4), R.wood, 0, 3 + 7, 0);
  const edge = mesh("PlinthEdge", rbox(166, 2, 96, 0.8), R.woodDark, 0, 3.6, 0);
  const feet = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => mesh("Foot", new THREE.CylinderGeometry(5, 5, 3, 24), R.rubber, sx * 72, 1.5, sz * 40)));
  const posts = [-72, -58].flatMap((x, i) => [
    mesh(`PostBase${i}`, new THREE.CylinderGeometry(4, 4.4, 2, 24), R.brass, x, BY + 1, 40),
    mesh(`Post${i}`, new THREE.CylinderGeometry(2.4, 2.4, 9, 16), R.brass, x, BY + 6, 40),
    mesh(`PostNut${i}`, new THREE.CylinderGeometry(4.4, 4.4, 3, 6), R.brass, x, BY + 9, 40),
    mesh(`PostCap${i}`, new THREE.CylinderGeometry(3.4, 3.4, 2, 24), i ? R.black : R.ledRed.clone(), x, BY + 11.5, 40),
  ]);
  posts.filter((m) => m.name === "PostCap0").forEach((m) => (m.material.name = "PostRed"));
  const plate = mesh("NamePlate", rbox(44, 7, 0.8, 0.3), R.brass, 20, 10, 50.2);
  const plateScrews = [-20, 20].map((x) => mesh("PlateScrew", cylZ(0.9, 0.6, 12), R.steel, 20 + x, 10, 50.7));
  const basePiece = group("BaseBoard", [plinth, edge, ...feet, ...posts, plate, ...plateScrews], [0, -0.3, 0]);

  // 덮개: 속이 빈 상자 (위판과 네 벽)
  const CW = 150;
  const CD = 80;
  const CH = 32;
  const t = 2.6;
  const cx = 10;
  const cz = -8;
  const top = mesh("CoverTop", rbox(CW, t, CD, 1.2), R.enamel, cx, BY + CH - t / 2, cz);
  const walls = [
    mesh("WallFront", rbox(CW, CH - t, t, 0.8), R.enamel, cx, BY + (CH - t) / 2, cz + CD / 2 - t / 2),
    mesh("WallBack", rbox(CW, CH - t, t, 0.8), R.enamel, cx, BY + (CH - t) / 2, cz - CD / 2 + t / 2),
    mesh("WallLeft", rbox(t, CH - t, CD, 0.8), R.enamel, cx - CW / 2 + t / 2, BY + (CH - t) / 2, cz),
    mesh("WallRight", rbox(t, CH - t, CD, 0.8), R.enamel, cx + CW / 2 - t / 2, BY + (CH - t) / 2, cz),
  ];
  const TY = BY + CH; // 덮개 윗면
  const grilleRing = mesh("GrilleRing", new THREE.TorusGeometry(13, 1.6, 16, 80).rotateX(Math.PI / 2), R.chrome, 52, TY + 0.4, 4);
  const grilleDisc = mesh("GrilleDisc", new THREE.CylinderGeometry(12, 12, 0.6, 64), R.black, 52, TY + 0.2, 4);
  const grilleBars = Array.from({ length: 7 }, (_, i) => {
    const z = -9 + i * 3;
    const w = 2 * Math.sqrt(Math.max(0, 144 - z * z)) - 1;
    return mesh("GrilleBar", rbox(w, 0.8, 1.2, 0.3), R.chrome, 52, TY + 0.7, 4 + z);
  });
  const jewelBezel = mesh("JewelBezel", new THREE.CylinderGeometry(6.4, 7, 4, 36), R.chrome, 52, TY + 2, -26);
  const jewelGeo = new THREE.SphereGeometry(5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const jewel = mesh("JewelLens", jewelGeo, R.ledRed, 52, TY + 4, -26);
  const coverPlate = mesh("CoverPlate", rbox(36, 6, 0.7, 0.3), R.brass, 52, BY + 16, cz + CD / 2 + 0.3);
  const coverScrews = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => mesh("CoverScrew", new THREE.CylinderGeometry(1.8, 1.8, 0.8, 20), R.steel, cx + sx * (CW / 2 - 7), TY + 0.4, cz + sz * (CD / 2 - 7))));
  const coverPiece = group("TopCover", [top, ...walls, grilleRing, grilleDisc, ...grilleBars, jewelBezel, jewel, coverPlate, ...coverScrews], [0, 0.34, 0]);

  // 전건: 황동 받침판, 축 기둥 두 개, 앞으로 뻗은 레버와 검은 손잡이, 뒤쪽 스프링
  const KX = -30;
  const kb = mesh("KeyBase", rbox(30, 3, 66, 1), R.brass, KX, TY + 1.5, -6);
  const trun = [-1, 1].flatMap((s) => [
    mesh("Trunnion", rbox(4, 12, 6, 0.8), R.brass, KX + s * 11, TY + 9, -22),
    mesh("TrunnionScrew", cylX(2, 4, 16), R.steel, KX + s * 14, TY + 12, -22),
  ]);
  const spring = Array.from({ length: 6 }, (_, i) => mesh("Spring", new THREE.TorusGeometry(2.6, 0.45, 8, 24).rotateX(Math.PI / 2), R.steel, KX, TY + 4 + i * 1.3, -34));
  const contact = [mesh("ContactPost", new THREE.CylinderGeometry(2.2, 2.2, 7, 16), R.brass, KX, TY + 6.5, 14), mesh("ContactTip", new THREE.CylinderGeometry(1.4, 1.4, 1, 16), R.steel, KX, TY + 10.4, 14)];
  // 레버: 축(z = -22, y = TY + 12)을 중심으로 돈다
  const arm = mesh("Arm", rbox(6, 4, 76, 1.2), R.brass, 0, 0, 10);
  const armScrew = mesh("AdjustScrew", new THREE.CylinderGeometry(1.6, 1.6, 8, 16), R.steel, 0, 3, -12);
  const armNut = mesh("AdjustNut", new THREE.CylinderGeometry(3, 3, 2, 6), R.brass, 0, 2.6, -12);
  const stem = mesh("KnobStem", new THREE.CylinderGeometry(2, 2, 6, 16), R.brass, 0, 4, 40);
  const skirt = mesh("KnobSkirt", new THREE.CylinderGeometry(11, 11, 1.4, 48), R.black, 0, 7, 40);
  const knob = mesh("Knob", new THREE.CylinderGeometry(8.4, 9, 6, 48), R.black, 0, 10.6, 40);
  const knobTop = mesh("KnobTop", new THREE.SphereGeometry(8.4, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.25, 1), R.black, 0, 13.6, 40);
  const lever = group("KeyLever", [arm, armScrew, armNut, stem, skirt, knob, knobTop]);
  lever.position.set(KX, TY + 12, -22);
  const keyPiece = group("MorseKey", [kb, ...trun, ...spring, ...contact, lever], [0, 0.62, 0]);

  const shell = group("Shell", [basePiece, coverPiece, keyPiece]);

  // 안쪽 (받침 위): 9V 건전지, 누름 스위치(전건 아래), 부저(그릴 아래), 저항, LED(표시등 아래)
  const bt = bat9("BT1", [-40, BY + 8, -30], [Math.PI / 2, 0, 0]);
  const pb = tact("PB1", [KX, BY + 1, 12]);
  const bz = buzzerR("BZ1", [52, BY, 4]);
  const r1 = resR("R1", [18, BY + 2.4, -26], [0, 0, 0], ["yellow", "violet", "brown", "gold"]);
  const led = ledR("LED1", [52, BY + 2, -26], [0, 0, 0], R.ledRed);
  const w = [
    cable("WireRed1", [[-15.5, BY + 8, -35], [-22, BY + 3, -8], [-34, BY + 3, 12]], true),
    cable("WireRed2", [[-26, BY + 3, 12], [10, BY + 2, 10], [44, BY + 2, 6]], true),
    cable("WireRed3", [[-24, BY + 3, 14], [0, BY + 2, -14], [6, BY + 2.4, -26]], true),
    cable("WireRed4", [[30, BY + 2.4, -26], [40, BY + 2, -27], [51, BY + 1, -26]], true),
    cable("WireBlack1", [[60, BY + 2, 4], [70, BY + 2, -10], [60, BY + 1, -34], [0, BY + 2, -40], [-15.5, BY + 8, -25.5]], false),
    cable("WireBlack2", [[53, BY + 1, -26], [56, BY + 1, -32]], false),
  ];
  const inside = group("Inside", [bt, pb, bz, r1, led, ...w]);
  const root = group("Telegraph", [shell, inside]);
  root.userData.keepUp = true;
  return root;
}

/* ================================================================
 * 로봇청소기: 지름 300 mm 원형. 짙은 회색 바닥 섀시(바퀴, 사이드 브러시, 먼지통) + 흰 윗덮개와 라이다 + 앞 범퍼
 * 306 × 94 × 306 mm, 앞이 +Z
 * ================================================================ */
function robotVacuum() {
  const FY = 9; // 섀시 바닥판 윗면
  const pan = mesh(
    "Pan",
    latheY([
      [0, 4],
      [120, 4],
      [143, 6],
      [149, 12],
      [149, 28],
      [146.5, 28],
      [146.5, 10],
      [0, FY],
    ]),
    R.dark,
  );
  const wheels = [-1, 1].flatMap((s) => [
    mesh("Tire", new THREE.TorusGeometry(15, 4.2, 16, 48).rotateY(Math.PI / 2), R.rubber, s * 112, 19, 0),
    mesh("Hub", cylX(12, 10, 32), R.black, s * 112, 19, 0),
    mesh("HubCap", cylX(5, 11, 24), R.steel, s * 112, 19, 0),
    mesh("WheelWell", rbox(18, 16, 46, 2), R.black, s * 112, FY + 8, 0),
  ]);
  const caster = [mesh("Caster", new THREE.SphereGeometry(6, 24, 16), R.black, 0, 6, 118), mesh("CasterSeat", new THREE.CylinderGeometry(9, 9, 4, 24), R.black, 0, FY + 2, 118)];
  const roller = [mesh("MainBrush", cylX(9, 150, 32), R.rubber, 0, 10, 36), mesh("BrushCover", rbox(162, 6, 30, 2), R.black, 0, FY + 3, 36)];
  const bin = [mesh("DustBin", rbox(118, 20, 52, 4), R.smoke, 0, FY + 10, -100), mesh("BinHandle", rbox(40, 3, 6, 1.2), R.black, 0, FY + 21.5, -78)];
  const ribs = [-60, 60].map((x) => mesh("FloorRib", rbox(2, 6, 80, 0.6), R.black, x, FY + 3, -30));
  // 사이드 브러시 (앞 오른쪽 아래): 축 + 세 갈래 솔
  const brushHub = mesh("BrushHub", new THREE.CylinderGeometry(7, 7, 4, 24), R.black, 0, 0, 0);
  const arms = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    const m = mesh("Bristle", new THREE.CylinderGeometry(1.4, 0.4, 44, 8).rotateZ(Math.PI / 2).translate(22, 0, 0), R.absGrey, 0, -1, 0);
    m.rotation.y = a;
    return m;
  });
  const sideBrush = group("SideBrush", [brushHub, ...arms]);
  sideBrush.position.set(98, 3, 98);
  const chassisPiece = group("Chassis", [pan, ...wheels, ...caster, ...roller, ...bin, ...ribs, sideBrush], [0, -0.3, 0]);

  // 윗덮개: 흰 바깥 + 가운데 짙은 유광 판 + 앞 버튼 두 개 + 라이다
  const top = mesh(
    "TopShell",
    latheY([
      [149, 28],
      [150, 34],
      [149.5, 62],
      [146, 72],
      [138, 78],
      [124, 80],
      [0, 80.4],
    ]),
    R.absWhite2,
  );
  const panel = mesh("GlassPanel", new THREE.CylinderGeometry(104, 106, 1, 96), R.gloss, 0, 80.6, -6);
  const buttons = [-14, 14].flatMap((x, i) => [
    mesh(`Button${i}`, new THREE.CylinderGeometry(6.4, 6.6, 2.4, 32), R.abs, x, 81.4, 98),
    mesh(`ButtonRing${i}`, new THREE.TorusGeometry(7.2, 0.7, 10, 48).rotateX(Math.PI / 2), R.ledWhite, x, 81.3, 98),
    mesh(`ButtonIcon${i}`, i ? new THREE.BoxGeometry(5, 0.4, 1.2) : new THREE.TorusGeometry(2.4, 0.45, 8, 24).rotateX(Math.PI / 2), R.dark, x, 82.8, 98),
  ]);
  const lidarBody = mesh("LidarBody", new THREE.CylinderGeometry(40, 41, 10, 72), R.black, 0, 86, 28);
  const lidarWin = mesh("LidarWindow", new THREE.CylinderGeometry(39.2, 39.2, 5, 72), R.smoke, 0, 92.4, 28);
  const lidarCap = group("LidarCap", [mesh("LidarTop", new THREE.CylinderGeometry(38, 39.4, 2.4, 72), R.gloss, 0, 0, 0), mesh("LidarMark", rbox(16, 0.4, 4, 0.2), R.dark, 0, 1.3, 26)]);
  lidarCap.position.set(0, 96, 28);
  const coverPiece = group("TopCover", [top, panel, ...buttons, lidarBody, lidarWin, lidarCap], [0, 0.36, 0]);

  // 범퍼: 앞쪽 160도 호
  const bumper = mesh(
    "BumperBody",
    latheY(
      [
        [151, 10],
        [153.6, 12],
        [153.6, 58],
        [151, 60],
      ],
      -1.4,
      2.8,
      96,
    ),
    R.dark,
  );
  const strip = mesh("BumperStrip", latheY([[153.7, 30], [154.4, 31], [154.4, 37], [153.7, 38]], -1.4, 2.8, 96), R.rubber);
  const sensor = mesh("FrontSensor", rbox(30, 7, 2, 1), R.smoke, 0, 44, 153.2);
  const bumperPiece = group("Bumper", [bumper, strip, sensor], [0, 0.04, 0.4]);

  const shell = group("Shell", [chassisPiece, coverPiece, bumperPiece]);

  // 안쪽 (섀시 바닥 위): 6V 건전지 묶음, 밀기 스위치, 브러시 모터, 저항, 동작 표시 LED
  const bt = pack6("BT1", [-30, FY + 9, -32]);
  const sw = slide("SW1", [-16, FY + 2, 84]);
  const m1 = motorR("M1", [70, FY + 12, 34], [0, 0, Math.PI / 2]);
  const r1 = resR("R1", [22, FY + 2.4, 70], [0, 0, 0], ["red", "red", "brown", "gold"]);
  const led = ledR("LED1", [14, FY + 2, 96], [0, 0, 0], R.ledWhite);
  const w = [
    cable("WireRed1", [[-12, FY + 8, -1], [-20, FY + 4, 40], [-20, FY + 4, 80]], true),
    cable("WireRed2", [[-12, FY + 4, 84], [20, FY + 4, 60], [55, FY + 6, 40]], true),
    cable("WireRed3", [[-10, FY + 4, 86], [4, FY + 3, 74], [11, FY + 2.4, 70]], true),
    cable("WireRed4", [[33, FY + 2.4, 70], [24, FY + 3, 84], [15, FY + 1, 95]], true),
    cable("WireBlack1", [[60, FY + 14, 46], [60, FY + 4, 10], [8, FY + 6, -20], [-2, FY + 10, -18]], false),
    cable("WireBlack2", [[13, FY + 1, 97], [-40, FY + 4, 60], [-60, FY + 6, 0], [-58, FY + 10, -18]], false),
  ];
  const inside = group("Inside", [bt, sw, m1, r1, led, ...w]);
  const root = group("RobotVacuum", [shell, inside]);
  root.userData.keepUp = true;
  return root;
}

async function save(root, file) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const glb = await new GLTFExporter().parseAsync(root, { binary: true });
  writeFileSync(join(OUT, file), Buffer.from(glb));
  console.log(`${file}: ${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} mm, Y min ${box.min.y.toFixed(1)}`);
}

await save(deskLamp(), "deskLamp.glb");
await save(doorbell(), "doorbell.glb");
await save(flashlight(), "flashlight.glb");
await save(telegraph(), "telegraph.glb");
await save(robotVacuum(), "robotVacuum.glb");
