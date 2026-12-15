import * as THREE from 'three';
export const DEFAULT_STANDING_EYE_Y = 1.58;
export const MIN_STANDING_EYE_Y = 1.35;
export const MAX_STANDING_EYE_Y = 2.15;
export const VR_ENTRY_Z = -.20;
export const BENCH_MAT_WORLD_OFFSET = .0125;
export const BENCH_MAT_LOCAL_Y = .0391;
export const VR_MAT_CLEARANCE = .004;
// VR-only scale factor so the oversized desktop circuit bench appears true-to-life in immersive-vr
// while keeping immersive-ar (passthrough MR) and desktop at 1:1.
export function vrRigScaleForMode(mode,vrScale=2.0){if(mode!=='immersive-vr')return 1;const n=Number(vrScale);return Number.isFinite(n)?Math.max(1,Math.min(3,n)):2.0}
// Scale the workbench workspace group in VR while keeping the user rig at 1:1 standing on y=0.
export function vrWorldScaleForMode(mode,vrScale=2.0,baseScale=.32){return baseScale/vrRigScaleForMode(mode,vrScale)}
// Keep the workspace mat-contact plane (local y = 0.0391) above the physical ESD mat (benchHeight + 0.0125)
// when worldScale shrinks in immersive-vr, so wires and breadboard never sink beneath the workbench top.
export function vrWorldY({benchHeight=.82,worldScale=.32,mode=null,floor=true}={}){
 if(!floor)return -.65;
 if(mode!=='immersive-vr')return benchHeight;
 const clearance=worldScale<.319?VR_MAT_CLEARANCE:0;
 return Number((benchHeight+BENCH_MAT_WORLD_OFFSET+clearance-BENCH_MAT_LOCAL_Y*worldScale).toFixed(4));
}
// Compensate when Quest local-floor reports eye Y near 0 (boundaryless/local fallback/seated/uncalibrated floor)
// while keeping properly calibrated standing local-floor users at exact 1:1 (offset = 0, feet flush on y=0).
export function calibrateVrFloorOffset(rawEyeY,{targetEyeY=DEFAULT_STANDING_EYE_Y,minEyeY=MIN_STANDING_EYE_Y,maxEyeY=MAX_STANDING_EYE_Y}={}){
 const y=Number(rawEyeY);
 if(!Number.isFinite(y))return 0;
 if(y>=minEyeY&&y<=maxEyeY)return 0;
 return Number((targetEyeY-y).toFixed(4));
}
export function createFloorCalibrator({settleFrames=15,jumpThreshold=.45,targetEyeY=DEFAULT_STANDING_EYE_Y,minEyeY=MIN_STANDING_EYE_Y,maxEyeY=MAX_STANDING_EYE_Y}={}){
 let offset=0,settled=false,samples=0,lastRawEyeY=null,stableCount=0;
 return {
  reset(){offset=0;settled=false;samples=0;lastRawEyeY=null;stableCount=0;},
  get offset(){return offset;},
  get settled(){return settled;},
  update(rawEyeY){
   const y=Number(rawEyeY);
   if(!Number.isFinite(y))return{offset,settled,recalibrated:false,rawEyeY:lastRawEyeY};
   const jumped=lastRawEyeY!==null&&Math.abs(y-lastRawEyeY)>jumpThreshold;
   const stable=lastRawEyeY!==null&&Math.abs(y-lastRawEyeY)<.025;
   samples+=1;
   let recalibrated=false;
   if(!settled||jumped){
    const nextOffset=calibrateVrFloorOffset(y,{targetEyeY,minEyeY,maxEyeY});
    recalibrated=samples===1||jumped||Math.abs(nextOffset-offset)>1e-4;
    offset=nextOffset;
    stableCount=jumped?0:stable?stableCount+1:0;
    if(jumped)settled=false;
    if((stableCount>=4&&Math.abs(y)>.02)||samples>=settleFrames)settled=true;
   }
   lastRawEyeY=y;
   return{offset,settled,recalibrated,rawEyeY:y};
  },
 };
}
// Keep the user's real feet standing flush on the lab floor (y=0) in calibrated local-floor VR,
// and apply autoFloorOffset when Quest reports an uncalibrated/near-zero floor origin.
export function vrRigY({heightOffset=0,floor=true,autoFloorOffset=0}={}){return heightOffset+(floor?autoFloorOffset:1.6)}
// Align the rig horizontally so a tracked local head pose lands exactly on point [x, *, z] in world space.
export function alignRigToPoseXZ(rig,localPosePos,point){
 if(!localPosePos||!point)return;
 rig.updateMatrixWorld(true);
 const head=new THREE.Vector3(localPosePos.x||0,localPosePos.y||0,localPosePos.z||0).applyMatrix4(rig.matrixWorld);
 rig.position.x+=point[0]-head.x;
 rig.position.z+=point[2]-head.z;
 rig.updateMatrixWorld(true);
}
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
