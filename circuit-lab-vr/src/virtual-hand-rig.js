import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const VIRTUAL_HAND_SCALE = 0.15;
export const VIRTUAL_HAND_PALM_OFFSET_Z = 0.075;
export const VIRTUAL_HAND_ROLL_RAD = 0.35;

const MESH_FINGER_CURL_AXIS = new THREE.Vector3(1, 0, 0);
const MESH_THUMB_OPP_AXIS = new THREE.Vector3(0.42, -0.84, 0.34).normalize();
const MESH_THUMB_FLEX_AXIS = new THREE.Vector3(0.24, -0.89, 0.39).normalize();

const JOINT_RULES = [
  { key: 'indexBase', pattern: /INDEX_BASE_joint/, axis: 'curl' },
  { key: 'indexMid', pattern: /INDEX_MID_joint/, axis: 'curl' },
  { key: 'indexTop', pattern: /INDEX_TOP_joint/, axis: 'curl' },
  { key: 'middleBase', pattern: /MIDDLE_F_BASE_joint/, axis: 'curl' },
  { key: 'middleMid', pattern: /MIDDLE_F_MID_joint/, axis: 'curl' },
  { key: 'middleTop', pattern: /MIDDLE_F_TOP_joint/, axis: 'curl' },
  { key: 'ringBase', pattern: /RING_BASE_joint/, axis: 'curl' },
  { key: 'ringMid', pattern: /RING_MID_joint/, axis: 'curl' },
  { key: 'ringTop', pattern: /RING_TOP_joint/, axis: 'curl' },
  { key: 'pinkyBase', pattern: /PINK_BASE_joint/, axis: 'curl' },
  { key: 'pinkyMid', pattern: /PINK_MID_joint/, axis: 'curl' },
  { key: 'pinkyTop', pattern: /PINK_TOP_joint/, axis: 'curl' },
  { key: 'thumbBase', pattern: /THUMB_BASE_joint/, axis: 'thumbOpp' },
  { key: 'thumbMid', pattern: /THUMB_MID_joint/, axis: 'thumbFlex' },
  { key: 'thumbTop', pattern: /THUMB_TOP_joint/, axis: 'thumbFlex' },
];

const _deltaQuat = new THREE.Quaternion();
const _rollQuat = new THREE.Quaternion();
const _baseQuat = new THREE.Quaternion();

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

// Untwisted bind pose of vr_gloved_hands_static.glb (right-hand mesh):
//   +X = thumb side, +Y = wrist -> fingertips, +Z = back of hand -> palm
// Map into WebXR controller space (+X right, +Y up, -Z forward):
//   +X -> -X (thumb inward), +Y -> -Z (fingers forward), +Z -> -Y (palm down)
// Determinant = +1 (pure proper rotation). Left hand mirrors model X via scale (-S, S, S)
// and applies opposite ergonomic roll so both thumbs tilt slightly up-inward.
export function buildHandVisualOrientation(side = 'right') {
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, -1, 0)
  );
  _baseQuat.setFromRotationMatrix(basis);
  const roll = side === 'left' ? VIRTUAL_HAND_ROLL_RAD : -VIRTUAL_HAND_ROLL_RAD;
  _rollQuat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll);
  return _rollQuat.clone().multiply(_baseQuat);
}

export function buildHandVisualScale(side = 'right', scale = VIRTUAL_HAND_SCALE) {
  return new THREE.Vector3(side === 'left' ? -scale : scale, scale, scale);
}

// Restore every SkinnedMesh skeleton to its exact inverse-bind pose and extract
// per-joint local bend axes so finger articulation never inherits Maya JointOrient flips.
export function initializeHandSkeletonRig(model) {
  const skinnedMeshes = [];
  model.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.skeleton) {
      skinnedMeshes.push(obj);
    }
  });

  const boneAxisLookup = new Map();
  for (const mesh of skinnedMeshes) {
    mesh.skeleton.pose();
    const { bones, boneInverses } = mesh.skeleton;
    for (let i = 0; i < bones.length; i++) {
      const bone = bones[i];
      const inv = boneInverses[i];
      if (!bone || !inv) continue;
      const bindWorld = inv.clone().invert();
      const invRot = new THREE.Matrix3().setFromMatrix4(bindWorld).invert();
      boneAxisLookup.set(bone, {
        curl: MESH_FINGER_CURL_AXIS.clone().applyMatrix3(invRot).normalize(),
        thumbOpp: MESH_THUMB_OPP_AXIS.clone().applyMatrix3(invRot).normalize(),
        thumbFlex: MESH_THUMB_FLEX_AXIS.clone().applyMatrix3(invRot).normalize(),
      });
    }
  }

  model.updateWorldMatrix(true, true);

  const joints = {};
  for (const rule of JOINT_RULES) {
    let found = null;
    model.traverse((obj) => {
      if (!found && obj.isBone && rule.pattern.test(obj.name)) found = obj;
    });
    if (!found) continue;
    const axes = boneAxisLookup.get(found);
    joints[rule.key] = {
      bone: found,
      bindQuat: found.quaternion.clone(),
      axis: axes ? axes[rule.axis].clone() : new THREE.Vector3(0, 1, 0),
    };
  }

  const findBone = (pattern) => {
    let found = null;
    model.traverse((obj) => {
      if (!found && obj.isBone && pattern.test(obj.name)) found = obj;
    });
    return found;
  };

  return {
    joints,
    state: { pinch: 0, grip: 0, point: 0 },
    pinchPoints: {
      index: findBone(/INDEX_UP_TOP_joint/),
      thumb: findBone(/THUMB_UP_TOP_joint/),
    },
    wrist:
      model.getObjectByName('_rootJoint') ||
      model.getObjectByName('_rootJoint_1') ||
      model.getObjectByName('Root_joint_01') ||
      model.getObjectByName('Root_joint_023'),
  };
}

export function selectHandAssetSource(scene) {
  if (!scene) return null;
  // GLOBAL_MAIN_CONTROL_R has clean positive-winding geometry; GLOBAL_MAIN_CONTROL_R1
  // in the GLB is an identical right-hand mesh with inverted triangle winding from
  // a [-1,-1,-1] export scale. Mirroring GLOBAL_MAIN_CONTROL_R for the left hand
  // keeps triangle winding and outward shading identical on both hands.
  return (
    scene.getObjectByName('GLOBAL_MAIN_CONTROL_R') ||
    scene.getObjectByName('GLOBAL_MAIN_CONTROL_R1')
  );
}

function estimateGeometrySignedVolume(geometry) {
  const pos = geometry?.attributes?.position;
  if (!pos || pos.count < 3) return 0;
  const idx = geometry.index;
  const triCount = Math.floor((idx ? idx.count : pos.count) / 3);
  if (triCount <= 0) return 0;
  const step = Math.max(1, Math.floor(triCount / 400));
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();
  let vol = 0;
  for (let t = 0; t < triCount; t += step) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);
    vol += a.dot(cross) / 6;
  }
  return vol;
}

export function attachGlovedHandVisual(
  hand,
  source,
  side = 'right',
  { scale = VIRTUAL_HAND_SCALE, palmOffsetZ = VIRTUAL_HAND_PALM_OFFSET_Z } = {}
) {
  const model = cloneSkinned(source);
  const visual = new THREE.Group();
  model.position.set(0, 0, 0);
  model.quaternion.identity();
  model.scale.set(1, 1, 1);

  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const invertedWinding = estimateGeometrySignedVolume(obj.geometry) < 0;
      const prepareMaterial = (m) => {
        const cloned = m.clone();
        if (invertedWinding && cloned.side === THREE.FrontSide) {
          cloned.side = THREE.BackSide;
        }
        return cloned;
      };
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(prepareMaterial);
      } else if (obj.material) {
        obj.material = prepareMaterial(obj.material);
      }
    }
  });

  const rig = initializeHandSkeletonRig(model);
  visual.add(model);
  visual.quaternion.copy(buildHandVisualOrientation(side));
  visual.scale.copy(buildHandVisualScale(side, scale));
  visual.position.set(0, 0, palmOffsetZ);
  hand.add(visual);

  model.updateWorldMatrix(true, true);
  if (rig.wrist) {
    const anchor = model.worldToLocal(rig.wrist.getWorldPosition(new THREE.Vector3()));
    model.position.sub(anchor);
    model.updateWorldMatrix(true, true);
  }

  hand.userData.visual = visual;
  hand.userData.rig = rig;
  if (rig.pinchPoints.index) hand.userData.pinchPoints.index = rig.pinchPoints.index;
  if (rig.pinchPoints.thumb) hand.userData.pinchPoints.thumb = rig.pinchPoints.thumb;
  hand.userData.modelReady = true;
  hand.userData.side = side;

  applyVirtualHandPose(hand, { pinch: 0, grip: 0, point: 0 }, 1);
  return rig;
}

export function readControllerHandTargets(gamepad, fallback = {}) {
  const buttons = gamepad?.buttons || [];
  const triggerBtn = buttons[0];
  const gripBtn = buttons[1];
  const triggerVal = triggerBtn ? clamp01(triggerBtn.value || (triggerBtn.pressed ? 1 : 0)) : 0;
  const gripVal = gripBtn ? clamp01(gripBtn.value || (gripBtn.pressed ? 1 : 0)) : 0;

  const pinch = clamp01(
    Math.max(
      triggerVal,
      fallback.pinch || 0,
      fallback.guidedWire ? 1 : 0,
      fallback.nearWire ? 0.45 : 0,
      fallback.targeting ? 0.35 : 0
    )
  );
  const grip = clamp01(Math.max(gripVal, fallback.grabbing ? 1 : 0, fallback.grip || 0));
  const point = clamp01(grip > 0.25 && pinch < 0.2 ? grip : 0);

  return { pinch, grip, point };
}

function setJointAngle(joints, key, radians) {
  const entry = joints[key];
  if (!entry) return;
  _deltaQuat.setFromAxisAngle(entry.axis, radians);
  entry.bone.quaternion.copy(entry.bindQuat).multiply(_deltaQuat);
}

export function applyVirtualHandPose(hand, target = 0, dt = 1 / 60) {
  const rig = hand?.userData?.rig;
  if (!rig?.joints) return;

  const normalized =
    typeof target === 'number'
      ? { pinch: clamp01(target), grip: 0, point: 0 }
      : {
          pinch: clamp01(target?.pinch),
          grip: clamp01(target?.grip),
          point: clamp01(target?.point),
        };

  const alpha = dt >= 1 ? 1 : 1 - Math.exp(-Math.max(0, dt) * 18);
  rig.state.pinch += (normalized.pinch - rig.state.pinch) * alpha;
  rig.state.grip += (normalized.grip - rig.state.grip) * alpha;
  rig.state.point += (normalized.point - rig.state.point) * alpha;

  const { pinch, grip, point } = rig.state;
  // Subtle natural resting curl so an idle hand looks relaxed rather than rigid.
  const idle = 0.14;
  const indexFactor = clamp01(Math.max(pinch * 0.82, grip * (1 - point * 0.85)));
  const threeFingerFactor = clamp01(Math.max(grip, pinch * 0.38));
  const thumbOppFactor = clamp01(Math.max(pinch * 0.56, grip * 0.88));
  const thumbFlexFactor = clamp01(Math.max(pinch * 0.72, grip * 0.82));

  const j = rig.joints;

  // Index finger (pinch curls tip to meet thumb; grip curls full finger into palm)
  setJointAngle(j, 'indexBase', idle * 0.9 + indexFactor * 0.82 + grip * (1 - point) * 0.25);
  setJointAngle(j, 'indexMid', idle * 1.1 + indexFactor * 1.05 + grip * (1 - point) * 0.2);
  setJointAngle(j, 'indexTop', idle * 0.8 + indexFactor * 0.72);

  // Middle, ring, pinky (driven primarily by grip/squeeze, softly follow during pinch)
  for (const [prefix, offset] of [
    ['middle', 0.03],
    ['ring', 0.08],
    ['pinky', 0.14],
  ]) {
    const f = clamp01(threeFingerFactor + offset * (1 - threeFingerFactor));
    setJointAngle(j, prefix + 'Base', idle + f * 1.08);
    setJointAngle(j, prefix + 'Mid', idle * 1.2 + f * 1.25);
    setJointAngle(j, prefix + 'Top', idle * 0.9 + f * 0.88);
  }

  // Thumb (opposes inward to meet index tip on pinch, wraps cleanly on grip)
  setJointAngle(j, 'thumbBase', 0.06 + thumbOppFactor * 0.58);
  setJointAngle(j, 'thumbMid', 0.05 + thumbFlexFactor * 0.45);
  setJointAngle(j, 'thumbTop', 0.04 + thumbFlexFactor * 0.48);
}

const _pinchWorldA = new THREE.Vector3();
const _pinchWorldB = new THREE.Vector3();
const _pinchDelta = new THREE.Vector3();

// Place a free-floating preview hand so its thumb-index pinch midpoint lands exactly on worldPoint.
export function positionHandByPinchPoint(hand, worldPoint, worldQuat = null) {
  if (!hand || !worldPoint) return;
  if (worldQuat) hand.quaternion.copy(worldQuat);
  hand.updateWorldMatrix(true, true);
  const pts = hand.userData?.pinchPoints;
  if (!pts?.index || !pts?.thumb) {
    hand.position.copy(worldPoint);
    return;
  }
  pts.index.getWorldPosition(_pinchWorldA);
  pts.thumb.getWorldPosition(_pinchWorldB);
  _pinchDelta.copy(_pinchWorldA).add(_pinchWorldB).multiplyScalar(0.5);
  _pinchDelta.subVectors(worldPoint, _pinchDelta);
  hand.position.add(_pinchDelta);
  hand.updateWorldMatrix(true, true);
}
