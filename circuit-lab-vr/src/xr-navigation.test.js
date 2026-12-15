import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { teleportHeadFacing, turnAroundHead, vrRigScaleForMode, vrWorldScaleForMode, vrWorldY, vrRigY, calibrateVrFloorOffset, createFloorCalibrator, alignRigToPoseXZ, DEFAULT_STANDING_EYE_Y } from './xr-navigation.js';
import { DEFAULT_VR_RIG_SCALE, VR_SCALE_VERSION, normalizeXRInput } from './input-config.js';
import { localGrabPosition } from './interaction.js';

test('teleportHeadFacing places the tracked head at the table and looks toward it', () => {
  const rig = new THREE.Group();
  const camera = new THREE.PerspectiveCamera();
  rig.add(camera);
  camera.position.set(0, 1.6, 0);
  rig.position.set(-3, 0, 1);
  rig.updateMatrixWorld(true);
  teleportHeadFacing(rig, camera, [2.2, 0, 0.65], [2.2, 1, -1.25]);
  const head = camera.getWorldPosition(new THREE.Vector3());
  const view = camera.getWorldDirection(new THREE.Vector3());
  const target = new THREE.Vector3(2.2, 1, -1.25).sub(head).setY(0).normalize();
  view.y = 0;
  view.normalize();
  assert.ok(Math.abs(head.x - 2.2) < 1e-6);
  assert.ok(Math.abs(head.z - 0.65) < 1e-6);
  assert.ok(view.dot(target) > 0.99);
});

test('vrRigScaleForMode and vrWorldScaleForMode scale immersive-vr bench while keeping immersive-ar at 1:1', () => {
  assert.equal(vrRigScaleForMode('immersive-vr', 2.0), 2.0);
  assert.equal(vrRigScaleForMode('immersive-vr', 9), 3);
  assert.equal(vrRigScaleForMode('immersive-vr', 0.2), 1);
  assert.equal(vrRigScaleForMode('immersive-ar', 2.0), 1);
  assert.equal(vrRigScaleForMode(null, 2.0), 1);
  assert.ok(Math.abs(vrWorldScaleForMode('immersive-vr', 2.0) - 0.16) < 1e-9);
  assert.ok(Math.abs(vrWorldScaleForMode('immersive-ar', 2.0) - 0.32) < 1e-9);
  // Stale unversioned localStorage entries reset to DEFAULT_VR_RIG_SCALE
  assert.equal(normalizeXRInput({ vrScale: 1 }).vrScale, DEFAULT_VR_RIG_SCALE);
  // Explicitly saved versioned entries are preserved
  assert.equal(normalizeXRInput({ vrScale: 2.6, vrScaleVersion: VR_SCALE_VERSION }).vrScale, 2.6);
});

test('vrWorldY keeps breadboard and wires strictly above the 0.8325m ESD mat across all VR scales', () => {
  const ESD_MAT_TOP = 0.8325;
  assert.equal(vrWorldY({ benchHeight: 0.82, worldScale: 0.32, mode: null }), 0.82);
  assert.equal(vrWorldY({ benchHeight: 0.82, worldScale: 0.32, mode: 'immersive-ar' }), 0.82);
  assert.equal(vrWorldY({ benchHeight: 0.82, worldScale: 0.16, mode: 'immersive-vr', floor: false }), -0.65);

  for (const vrScale of [1.0, 1.5, 2.0, 2.5, 3.0]) {
    const ws = vrWorldScaleForMode('immersive-vr', vrScale);
    const wy = vrWorldY({ benchHeight: 0.82, worldScale: ws, mode: 'immersive-vr', floor: true });
    const matWireWorldY = wy + 0.046 * ws;
    const breadboardTopWorldY = wy + 0.055 * ws;
    const breadboardWireWorldY = wy + 0.076 * ws;
    assert.ok(matWireWorldY > ESD_MAT_TOP + 0.002, `vrScale=${vrScale}: mat wire ${matWireWorldY} should clear ESD mat ${ESD_MAT_TOP}`);
    assert.ok(breadboardTopWorldY > ESD_MAT_TOP + 0.004, `vrScale=${vrScale}: breadboard top ${breadboardTopWorldY} should clear ESD mat`);
    assert.ok(breadboardWireWorldY > breadboardTopWorldY + 0.002, `vrScale=${vrScale}: breadboard wire should sit above breadboard top`);
  }
});

test('vrRigY keeps user feet standing flush on the lab floor (y=0) in local-floor VR', () => {
  assert.equal(vrRigY({ heightOffset: 0, floor: true }), 0);
  assert.equal(vrRigY({ heightOffset: 0.1, floor: true }), 0.1);
  assert.equal(vrRigY({ heightOffset: 0, floor: false }), 1.6);
  assert.equal(vrRigY({ heightOffset: 0, floor: true, autoFloorOffset: 1.58 }), 1.58);
});

test('calibrateVrFloorOffset lifts near-zero or seated poses to standing eye height while keeping calibrated standing users at 1:1', () => {
  // Calibrated standing local-floor: exact 1:1 (offset = 0)
  assert.equal(calibrateVrFloorOffset(1.62), 0);
  assert.equal(calibrateVrFloorOffset(1.40), 0);
  assert.equal(calibrateVrFloorOffset(1.90), 0);

  // Near-zero / local-space fallback / uncalibrated floor: lifted cleanly to standing eye height
  assert.equal(calibrateVrFloorOffset(0), DEFAULT_STANDING_EYE_Y);
  assert.ok(Math.abs((0.15 + calibrateVrFloorOffset(0.15)) - DEFAULT_STANDING_EYE_Y) < 1e-4);
  assert.ok(Math.abs((-0.4 + calibrateVrFloorOffset(-0.4)) - DEFAULT_STANDING_EYE_Y) < 1e-4);

  // Seated user (~1.05m): lifted to comfortable standing eye height above the 82cm workbench
  assert.ok(Math.abs((1.05 + calibrateVrFloorOffset(1.05)) - DEFAULT_STANDING_EYE_Y) < 1e-4);

  // Floor far below user (> 2.15m): brought back to standing eye height
  assert.ok(Math.abs((2.6 + calibrateVrFloorOffset(2.6)) - DEFAULT_STANDING_EYE_Y) < 1e-4);
});

test('createFloorCalibrator settles cleanly, preserves physical crouching, and recovers from sudden recenter jumps', () => {
  // Case 1: Tracking starts at 0 for 2 frames then wakes up to 1.62m standing
  const cal1 = createFloorCalibrator();
  assert.equal(cal1.update(0).offset, DEFAULT_STANDING_EYE_Y);
  assert.equal(cal1.update(0).settled, false);
  for (let i = 0; i < 6; i++) cal1.update(1.62);
  assert.equal(cal1.settled, true);
  assert.equal(cal1.offset, 0);

  // Smooth crouching after settle keeps offset locked at 0
  for (let y = 1.60; y >= 0.85; y -= 0.05) {
    const res = cal1.update(y);
    assert.equal(res.offset, 0);
  }

  // Sudden Quest recenter jump from 0.85 -> 0.0 triggers automatic recalibration
  const jumpRes = cal1.update(0);
  assert.equal(jumpRes.recalibrated, true);
  assert.equal(jumpRes.offset, DEFAULT_STANDING_EYE_Y);

  // Case 2: Headset persistently reports 0.0m (local fallback / boundaryless)
  const cal2 = createFloorCalibrator({ settleFrames: 10 });
  for (let i = 0; i < 10; i++) cal2.update(0);
  assert.equal(cal2.settled, true);
  assert.equal(cal2.offset, DEFAULT_STANDING_EYE_Y);
});

test('alignRigToPoseXZ places tracked head at target XZ regardless of playspace offset and yaw', () => {
  const rig = new THREE.Group();
  rig.position.set(0.4, 1.58, 0.9);
  rig.rotation.y = Math.PI / 4;
  const localPose = { x: 0.35, y: 0.02, z: -0.55 };
  alignRigToPoseXZ(rig, localPose, [0, 0, -0.2]);
  rig.updateMatrixWorld(true);
  const worldHead = new THREE.Vector3(localPose.x, localPose.y, localPose.z).applyMatrix4(rig.matrixWorld);
  assert.ok(Math.abs(worldHead.x - 0) < 1e-6);
  assert.ok(Math.abs(worldHead.z - (-0.2)) < 1e-6);
});

test('world-scaled bench preserves grab target distance and head-anchored turn/teleport at 1:1 floor scale', () => {
  const rig = new THREE.Group();
  rig.scale.setScalar(1);
  rig.position.set(0, vrRigY({ floor: true }), 0);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0.15, 1.6, 0.2);
  const controller = new THREE.Object3D();
  controller.position.set(0.2, 1.1, -0.1);
  rig.add(camera, controller);
  rig.updateMatrixWorld(true);

  const beforeHead = camera.getWorldPosition(new THREE.Vector3());
  turnAroundHead(rig, camera, Math.PI / 6);
  const afterTurn = camera.getWorldPosition(new THREE.Vector3());
  assert.ok(beforeHead.distanceTo(afterTurn) < 1e-6);

  const ws = vrWorldScaleForMode('immersive-vr', 2.0);
  const worldMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(0, 0.82, -1.25),
    new THREE.Quaternion(),
    new THREE.Vector3(ws, ws, ws)
  );
  controller.updateWorldMatrix(true, false);
  const worldHitDist = 0.8;
  const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(controller.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const expectedWorld = origin.clone().addScaledVector(forward, worldHitDist);
  const expectedLocal = expectedWorld.clone().applyMatrix4(worldMatrix.clone().invert());
  const actualLocal = localGrabPosition(controller.matrixWorld, worldHitDist, worldMatrix);
  assert.ok(actualLocal.distanceTo(expectedLocal) < 1e-6);
});
