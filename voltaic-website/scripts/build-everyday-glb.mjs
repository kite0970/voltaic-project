/**
 * 생활 사물 완성품 GLB(초인종, 책상 스탠드, 회전 진열대)를 코드로 만든다.
 *
 * 규격: 단위 mm (1 unit = 1 mm), Y-up, 바닥 Y = 0, 바닥 가운데가 원점.
 * 노드: Shell(겉껍데기 조각들)과 Inside(건전지, 스위치, 부저/모터/LED, 빨강과 검정 전선)를 따로 묶는다.
 *   Shell의 각 조각에는 분해도에서 떨어질 방향을 userData.explode = [x, y, z] (가장 긴 변 = 1)로 적는다.
 * 재질: Volume. 1 디자인 시스템 색만 쓴다 (흰색, 연회색, 카본 잉크, 웜 레몬, 신호 빨강).
 *
 * 실행: node scripts/build-everyday-glb.mjs
 * 손풍기는 3d-only 브랜치의 handFan.glb(김수연 자체 모델링)를 그대로 쓴다.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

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
 * 초인종: 둥근 모서리 벽부착 케이스 + 가운데 볼록한 누름 버튼 + 위쪽 부저 그릴
 * 앞면이 +Z, 64 × 110 × 30 mm
 * ================================================================ */
function doorbell() {
  const W = 64;
  const H = 110;
  const yc = H / 2;
  const back = mesh("BackPlate", roundedPlate(W, H, 7, 12), M.light, 0, yc, 0);
  // 벽 나사 구멍 자국
  const holes = [-1, 1].map((s, i) => mesh(`WallScrew${i}`, cylZ(2.4, 0.6, 20), M.metal, 0, yc + s * 44, 7.2));
  const backPiece = group("BackPlate", [back, ...holes], [0, 0, -0.42]);

  const cover = mesh("CoverBody", roundedPlate(W - 2, H - 2, 22, 11, 2.4), M.white, 0, yc, 7);
  // 부저 그릴: 가로로 긴 슬롯 5줄
  const slots = Array.from({ length: 5 }, (_, i) => mesh(`GrilleSlot${i + 1}`, new THREE.BoxGeometry(30 - Math.abs(i - 2) * 5, 2.2, 1.2), M.ink, 0, 86 + i * 4.2, 29.2));
  const ring = mesh("ButtonRing", new THREE.TorusGeometry(15.5, 2, 16, 64), M.light, 0, 50, 29.2);
  const nameplate = mesh("NamePlate", roundedPlate(34, 9, 1.4, 2, 0.4), M.light, 0, 18, 28.6);
  const coverPiece = group("FrontCover", [cover, ...slots, ring, nameplate], [0, 0, 0.32]);

  const domeGeo = new THREE.SphereGeometry(13, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  domeGeo.scale(1, 1, 0.45);
  const dome = mesh("ButtonDome", domeGeo, M.lemon, 0, 50, 29.2);
  const skirt = mesh("ButtonSkirt", cylZ(13, 3, 48), M.lemon, 0, 50, 28.6);
  const buttonPiece = group("PushButton", [dome, skirt], [0, 0, 0.62]);

  const shell = group("Shell", [backPiece, coverPiece, buttonPiece]);

  // 안쪽: 9V 건전지(아래), 누름 스위치(버튼 뒤), 부저(그릴 뒤), 전선
  const bat = battery9v("Battery9V", [-2, 21, 17]);
  const pcb = mesh("SwitchBoard", new THREE.BoxGeometry(22, 22, 1.6), M.board, 0, 50, 15);
  const tact = mesh("PushSwitch", new THREE.BoxGeometry(12, 12, 5), M.ink, 0, 50, 18.4);
  const plunger = mesh("PushPlunger", cylZ(3, 3, 16), M.metal, 0, 50, 22);
  const buzzer = mesh("Buzzer", cylZ(11, 8, 48), M.ink, 0, 92, 15);
  const buzzerTop = mesh("BuzzerHole", cylZ(2, 1, 12), M.metal, 0, 92, 19.2);
  const red1 = wire("WireRed1", [[23, 21, 12.5], [26, 30, 12], [22, 42, 12], [9, 46, 14]], M.red);
  const red2 = wire("WireRed2", [[6, 58, 14], [14, 70, 12], [10, 86, 12]], M.red);
  const blk = wire("WireBlack1", [[-9, 90, 12], [-24, 80, 11], [-26, 40, 11], [-20, 28, 12], [23, 22, 21]], M.black);
  const inside = group("Inside", [bat, pcb, tact, plunger, buzzer, buzzerTop, red1, red2, blk]);
  return group("Doorbell", [shell, inside]);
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
 * 회전 진열대: 낮은 원형 받침 + 위에서 도는 원판 + 앞쪽 LED 창
 * ================================================================ */
function turntable() {
  const bottom = mesh("BaseBottom", cylY(62, 4, 72), M.light, 0, 2, 0);
  const bottomPiece = group("BaseBottom", [bottom], [0, -0.14, 0]);

  const wall = new THREE.LatheGeometry(
    [
      [62, 0],
      [62, 20],
      [60, 22],
      [18, 22],
      [18, 20.4],
      [59, 20.4],
      [60.4, 19],
      [60.4, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    72,
  );
  const housing = mesh("Housing", wall, M.white, 0, 4, 0);
  const win = mesh("LedWindow", roundedPlate(16, 7, 1.6, 2, 0.4), M.ink, 0, 14, 60.6);
  const swSlot = mesh("SwitchSlot", new THREE.BoxGeometry(2, 6, 14), M.ink, 61.5, 14, 0);
  const swKnob = mesh("SwitchKnob", new THREE.BoxGeometry(3, 4.5, 4.5), M.lemon, 62.6, 14, 3);
  const housingPiece = group("Housing", [housing, win, swSlot, swKnob], [0, 0.12, 0]);

  const platter = mesh("PlatterDisc", cylY(56, 5, 72), M.white, 0, 0, 0);
  const ringTop = mesh("PlatterRing", new THREE.TorusGeometry(50, 1.4, 10, 72).rotateX(Math.PI / 2), M.lemon, 0, 2.6, 0);
  const mat = mesh("PlatterMat", cylY(44, 0.8, 72), M.paper, 0, 2.8, 0);
  const spindle = mesh("Spindle", cylY(5, 4, 24), M.ink, 0, 4.4, 0);
  const platterPiece = group("Platter", [platter, ringTop, mat, spindle], [0, 0.4, 0]);
  platterPiece.position.set(0, 29, 0);

  const shell = group("Shell", [bottomPiece, housingPiece, platterPiece]);

  const pack = batteryPack6v("Battery6V", [-14, 12, -14]);
  const motor = mesh("MotorCan", cylY(12, 18, 32), M.metal, 24, 15, -12);
  const motorCap = mesh("MotorCap", cylY(12.2, 3, 32), M.ink, 24, 24.5, -12);
  const gear = mesh("DriveGear", cylY(9, 3, 24), M.paper, 24, 27, -12);
  const ring = mesh("PlatterGearRing", new THREE.TorusGeometry(34, 1.6, 8, 64).rotateX(Math.PI / 2), M.paper, 0, 26, 0);
  const sw = slideSwitch("Switch", [52, 14, 0], [0, Math.PI / 2, Math.PI / 2]);
  const r = resistor("Resistor", [16, 9, 40]);
  const l = led("LED1", [0, 12, 54], [Math.PI / 2, 0, 0]);
  const red1 = wire("WireRed1", [[15, 13, -14], [40, 12, -4], [50, 12, 0]], M.red);
  const red2 = wire("WireRed2", [[52, 12, 6], [44, 10, 30], [27, 9, 40]], M.red);
  const red3 = wire("WireRed3", [[5, 9, 40], [1, 10, 48], [1, 11, 52]], M.red);
  const blk1 = wire("WireBlack1", [[-1, 11, 52], [-30, 10, 34], [-44, 10, 6], [-43, 12, -14]], M.black);
  const red4 = wire("WireRed4", [[44, 12, 4], [30, 10, -2], [24, 9, -12]], M.red);
  const blk3 = wire("WireBlack3", [[18, 8, -22], [-6, 6, -30], [-40, 8, -20]], M.black);
  const inside = group("Inside", [pack, motor, motorCap, gear, ring, sw, r, l, red1, red2, red3, red4, blk1, blk3]);
  return group("Turntable", [shell, inside]);
}

async function save(root, file) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const glb = await new GLTFExporter().parseAsync(root, { binary: true });
  writeFileSync(join(OUT, file), Buffer.from(glb));
  console.log(`${file}: ${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} mm, Y min ${box.min.y.toFixed(1)}`);
}

await save(doorbell(), "doorbell.glb");
await save(deskLamp(), "deskLamp.glb");
await save(turntable(), "turntable.glb");
