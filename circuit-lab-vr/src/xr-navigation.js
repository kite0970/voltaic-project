import * as THREE from 'three';
// Rotate around the tracked head rather than around the tracking-space origin.
export function turnAroundHead(rig,camera,angle){rig.updateMatrixWorld(true);const before=camera.getWorldPosition(new THREE.Vector3());rig.rotation.y+=angle;rig.updateMatrixWorld(true);const after=camera.getWorldPosition(new THREE.Vector3());rig.position.x+=before.x-after.x;rig.position.z+=before.z-after.z;rig.updateMatrixWorld(true)}
export function teleportHead(rig,camera,point){rig.updateMatrixWorld(true);const head=camera.getWorldPosition(new THREE.Vector3());rig.position.x+=point[0]-head.x;rig.position.z+=point[2]-head.z;rig.updateMatrixWorld(true)}
export function teleportHeadFacing(rig,camera,point,target){
 const direction=new THREE.Vector3(target[0]-point[0],0,target[2]-point[2]);
 if(direction.lengthSq()>1e-8){
  direction.normalize();
  const desiredYaw=Math.atan2(-direction.x,-direction.z);
  const currentDirection=camera.getWorldDirection(new THREE.Vector3());currentDirection.y=0;
  if(currentDirection.lengthSq()>1e-8){
   currentDirection.normalize();
   const currentYaw=Math.atan2(-currentDirection.x,-currentDirection.z);
   turnAroundHead(rig,camera,desiredYaw-currentYaw);
  }
 }
 teleportHead(rig,camera,point);
}
export function moveRig(rig,camera,stick,dt,speed){const direction=camera.getWorldDirection(new THREE.Vector3());direction.y=0;if(direction.lengthSq()<1e-6)direction.set(0,0,-1);direction.normalize();const right=new THREE.Vector3().crossVectors(direction,new THREE.Vector3(0,1,0));const v=right.multiplyScalar(stick[0]).addScaledVector(direction,-stick[1]);if(v.length()>1)v.normalize();rig.position.addScaledVector(v,Math.min(.05,Math.max(0,dt))*speed);rig.position.x=THREE.MathUtils.clamp(rig.position.x,-4,4);rig.position.z=THREE.MathUtils.clamp(rig.position.z,-6,3)}
export function validTeleport(point){return point&&Math.abs(point[0])<=4&&point[2]>=-6&&point[2]<=3}
