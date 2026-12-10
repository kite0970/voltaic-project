import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { teleportHeadFacing } from './xr-navigation.js';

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
