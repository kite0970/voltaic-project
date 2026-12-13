import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  VIRTUAL_HAND_SCALE,
  attachGlovedHandVisual,
  applyVirtualHandPose,
  buildHandVisualOrientation,
  buildHandVisualScale,
  initializeHandSkeletonRig,
  positionHandByPinchPoint,
  readControllerHandTargets,
  selectHandAssetSource,
} from './virtual-hand-rig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GLB_PATH = path.resolve(__dirname, '../public/models_vr_props/vr_gloved_hands_static.glb');

function buildHandNodeFromGLB(skinIndex = 0) {
  const buf = fs.readFileSync(GLB_PATH);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const binStart = 20 + jsonLen + 8;

  const readMat4Accessor = (idx) => {
    const acc = gltf.accessors[idx];
    const bv = gltf.bufferViews[acc.bufferView];
    const offset = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const out = [];
    for (let i = 0; i < acc.count; i++) {
      const m = [];
      for (let c = 0; c < 16; c++) m.push(buf.readFloatLE(offset + (i * 16 + c) * 4));
      out.push(new THREE.Matrix4().fromArray(m));
    }
    return out;
  };

  const skin = gltf.skins[skinIndex];
  const jointSet = new Set(skin.joints);
  const objs = gltf.nodes.map((n, i) => {
    const o = jointSet.has(i) ? new THREE.Bone() : new THREE.Object3D();
    o.name = n.name || '';
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    return o;
  });
  gltf.nodes.forEach((n, i) => (n.children || []).forEach((c) => objs[i].add(objs[c])));

  const meshNodeIdx = skinIndex === 0 ? 10 : 110;
  const skinnedMesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial());
  skinnedMesh.name = objs[meshNodeIdx].name;
  objs[meshNodeIdx].parent.add(skinnedMesh);
  objs[meshNodeIdx].parent.remove(objs[meshNodeIdx]);

  const bones = skin.joints.map((i) => objs[i]);
  const inverses = readMat4Accessor(skin.inverseBindMatrices);
  const skeleton = new THREE.Skeleton(bones, inverses);
  skinnedMesh.bind(skeleton, new THREE.Matrix4());

  const rootIdx = skinIndex === 0 ? 5 : 58;
  return { root: objs[rootIdx], skinnedMesh, bones, inverses };
}

test('initializeHandSkeletonRig restores exact zero-twist bind pose on both GLB hands', () => {
  for (const skinIndex of [0, 1]) {
    const { root, skinnedMesh, bones, inverses } = buildHandNodeFromGLB(skinIndex);
    root.parent?.remove(root);
    root.position.set(0, 0, 0);
    root.quaternion.identity();
    root.scale.set(1, 1, 1);

    const rig = initializeHandSkeletonRig(root);
    assert.equal(Object.keys(rig.joints).length, 15, 'all 15 articulated finger joints found');

    const meshWorldInv = skinnedMesh.matrixWorld.clone().invert();
    for (let i = 0; i < bones.length; i++) {
      const skinMat = meshWorldInv.clone().multiply(bones[i].matrixWorld).multiply(inverses[i]);
      for (let k = 0; k < 16; k++) {
        const expected = k % 5 === 0 ? 1 : 0;
        assert.ok(
          Math.abs(skinMat.elements[k] - expected) < 1e-5,
          `skin ${skinIndex} bone ${bones[i].name} element ${k} deviated from identity`
        );
      }
    }
  }
});

test('right and left hands orient fingers forward (-Z) with symmetrically inward thumbs', () => {
  for (const [side, skinIndex, expectedThumbSignX] of [
    ['right', 0, -1],
    ['left', 1, 1],
  ]) {
    const { root } = buildHandNodeFromGLB(skinIndex);
    const hand = new THREE.Group();
    hand.userData = { pinchPoints: { index: new THREE.Object3D(), thumb: new THREE.Object3D() } };
    attachGlovedHandVisual(hand, root, side);
    hand.updateWorldMatrix(true, true);

    const visualScale = buildHandVisualScale(side);
    assert.equal(Math.abs(visualScale.x), VIRTUAL_HAND_SCALE);
    assert.equal(Math.sign(visualScale.x), side === 'left' ? -1 : 1);
    assert.equal(visualScale.y, VIRTUAL_HAND_SCALE);
    assert.equal(visualScale.z, VIRTUAL_HAND_SCALE);

    const orient = buildHandVisualOrientation(side);
    assert.ok(Math.abs(orient.length() - 1) < 1e-6);

    const palm = hand.userData.rig.wrist.getWorldPosition(new THREE.Vector3());
    const idx = hand.userData.pinchPoints.index.getWorldPosition(new THREE.Vector3());
    const thb = hand.userData.pinchPoints.thumb.getWorldPosition(new THREE.Vector3());

    // Fingers reach forward along -Z relative to wrist
    assert.ok(idx.z < palm.z - 0.15, `${side} index tip should extend forward along -Z`);
    // Thumb sits inward relative to wrist (negative X for right hand, positive X for left hand)
    assert.equal(Math.sign(thb.x - palm.x), expectedThumbSignX, `${side} thumb should sit inward`);
  }
});

test('pinch and grip inputs articulate fingers smoothly toward palm and converge pinch tips', () => {
  const { root } = buildHandNodeFromGLB(0);
  const hand = new THREE.Group();
  hand.userData = { pinchPoints: { index: new THREE.Object3D(), thumb: new THREE.Object3D() } };
  attachGlovedHandVisual(hand, root, 'right');
  hand.updateWorldMatrix(true, true);

  const tipDist = () => {
    hand.updateWorldMatrix(true, true);
    const a = hand.userData.pinchPoints.index.getWorldPosition(new THREE.Vector3());
    const b = hand.userData.pinchPoints.thumb.getWorldPosition(new THREE.Vector3());
    return a.distanceTo(b);
  };

  applyVirtualHandPose(hand, { pinch: 0, grip: 0, point: 0 }, 1);
  const openDist = tipDist();
  const openMidZ = hand.userData.rig.joints.middleTop.bone.getWorldPosition(new THREE.Vector3()).z;

  applyVirtualHandPose(hand, { pinch: 1, grip: 0, point: 0 }, 1);
  const pinchDist = tipDist();
  assert.ok(pinchDist < openDist * 0.65, `pinch should bring thumb and index much closer (${pinchDist.toFixed(4)} vs ${openDist.toFixed(4)})`);

  applyVirtualHandPose(hand, { pinch: 0, grip: 1, point: 1 }, 1);
  hand.updateWorldMatrix(true, true);
  const gripMidZ = hand.userData.rig.joints.middleTop.bone.getWorldPosition(new THREE.Vector3()).z;
  // Curling middle finger pulls fingertip back toward palm (+Z relative to forward-extended finger)
  assert.ok(gripMidZ > openMidZ + 0.04, `grip should curl middle fingertip back toward palm (${gripMidZ.toFixed(4)} vs ${openMidZ.toFixed(4)})`);

  // Releasing returns cleanly to open distance
  applyVirtualHandPose(hand, { pinch: 0, grip: 0, point: 0 }, 1);
  assert.ok(Math.abs(tipDist() - openDist) < 1e-5);
});

test('readControllerHandTargets maps analog trigger and grip buttons to pinch, grip, and point', () => {
  const triggerOnly = readControllerHandTargets({ buttons: [{ value: 0.8 }, { value: 0 }] });
  assert.equal(triggerOnly.pinch, 0.8);
  assert.equal(triggerOnly.grip, 0);
  assert.equal(triggerOnly.point, 0);

  const gripOnly = readControllerHandTargets({ buttons: [{ value: 0 }, { value: 0.9 }] });
  assert.equal(gripOnly.pinch, 0);
  assert.equal(gripOnly.grip, 0.9);
  assert.equal(gripOnly.point, 0.9);

  const guidedFallback = readControllerHandTargets(null, { guidedWire: true, grabbing: true });
  assert.equal(guidedFallback.pinch, 1);
  assert.equal(guidedFallback.grip, 1);
  assert.equal(guidedFallback.point, 0);
});

test('positionHandByPinchPoint places thumb-index pinch midpoint directly on target terminal', () => {
  const { root } = buildHandNodeFromGLB(0);
  const hand = new THREE.Group();
  hand.userData = { pinchPoints: { index: new THREE.Object3D(), thumb: new THREE.Object3D() } };
  attachGlovedHandVisual(hand, root, 'right');
  applyVirtualHandPose(hand, { pinch: 1, grip: 0, point: 0 }, 1);

  const target = new THREE.Vector3(0.42, 0.91, -1.18);
  const camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0.25, 0));
  positionHandByPinchPoint(hand, target, camQuat);

  const a = hand.userData.pinchPoints.index.getWorldPosition(new THREE.Vector3());
  const b = hand.userData.pinchPoints.thumb.getWorldPosition(new THREE.Vector3());
  const pinchMid = a.add(b).multiplyScalar(0.5);
  assert.ok(pinchMid.distanceTo(target) < 1e-5, `expected pinch midpoint at target, got err ${pinchMid.distanceTo(target)}`);
});

test('selectHandAssetSource prefers positively-wound mesh and left/right mirroring keeps outward culling consistent', () => {
  const scene = new THREE.Scene();
  const r = new THREE.Group();
  r.name = 'GLOBAL_MAIN_CONTROL_R';
  const r1 = new THREE.Group();
  r1.name = 'GLOBAL_MAIN_CONTROL_R1';
  scene.add(r1, r);
  assert.equal(selectHandAssetSource(scene), r);

  // Verify inverted-winding source flips FrontSide -> BackSide defensively
  const box = new THREE.BoxGeometry(1, 1, 1);
  const idx = box.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const tmp = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = tmp;
  }
  const invRoot = new THREE.Group();
  const invMesh = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ side: THREE.FrontSide }));
  invRoot.add(invMesh);
  const hand = new THREE.Group();
  hand.userData = { pinchPoints: { index: new THREE.Object3D(), thumb: new THREE.Object3D() } };
  attachGlovedHandVisual(hand, invRoot, 'left');
  let attachedMat = null;
  hand.traverse((o) => {
    if (o.isMesh) attachedMat = o.material;
  });
  assert.equal(attachedMat.side, THREE.BackSide);
});
