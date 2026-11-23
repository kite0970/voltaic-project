import{createInputActions}from'./input-actions';
import{useEffect}from'react';
import{useThree}from'@react-three/fiber';
import * as THREE from'three';
import{nearestBreadboardHole}from'./breadboard';
import{visibleAction}from'./interaction';

// Handle terminal gestures before camera controls. A tap still uses click–click wiring.
export function DesktopWiring({api,world}){
 const{gl,camera,scene}=useThree();
 useEffect(()=>{
  const input=createInputActions(api);const canvas=gl.domElement,ray=new THREE.Raycaster();let gesture=null,suppressUntil=0,suppressPoint=null;
  const swallow=e=>{e.preventDefault();e.stopImmediatePropagation()};
  function target(e,exclude,starting=false){
   const rect=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
   for(const hit of ray.intersectObjects(scene.children,true)){const action=visibleAction(hit.object)?.action;if(action?.kind==='breadboard'&&world.current){const h=nearestBreadboardHole(world.current.worldToLocal(hit.point.clone()));if(h&&h.id!==exclude)return{id:h.id,world:world.current.localToWorld(new THREE.Vector3(h.x,h.y,h.z))};}if(action?.kind==='terminal'&&action.id!==exclude)return{id:action.id,world:hit.point.clone()};if(starting&&action?.kind==='part'){let nearby=null,best=14;scene.traverse(object=>{const a=object.userData?.xrAction;if(a?.kind!=='terminal'||!a.id.startsWith(action.id+':')||!visibleAction(object)||a.id===exclude)return;const position=object.getWorldPosition(new THREE.Vector3()),p=position.clone().project(camera),d=Math.hypot(rect.left+(p.x+1)*rect.width/2-e.clientX,rect.top+(1-p.y)*rect.height/2-e.clientY);if(p.z>=-1&&p.z<=1&&d<best){best=d;nearby={id:a.id,world:position}}});return nearby;}if(starting&&action)return null;}if(starting)return null;
   let best=null,distance=20;
   scene.traverse(object=>{if(object.userData?.xrAction?.kind!=='terminal'||!visibleAction(object)||object.userData.xrAction.id===exclude)return;const position=object.getWorldPosition(new THREE.Vector3()),p=position.clone().project(camera);if(p.z< -1||p.z>1)return;const d=Math.hypot(rect.left+(p.x+1)*rect.width/2-e.clientX,rect.top+(1-p.y)*rect.height/2-e.clientY);if(d<distance){distance=d;best={id:object.userData.xrAction.id,world:position}}});return best;
  }
  function down(e){if(gl.xr.isPresenting||e.button!==0||api.current.meter||api.current.tool==='delete')return;const hit=target(e,null,true);if(!hit)return;swallow(e);gesture={id:hit.id,x:e.clientX,y:e.clientY,pointer:e.pointerId,drag:false,height:hit.world.y};canvas.setPointerCapture(e.pointerId);}
  function move(e){if(!gesture||e.pointerId!==gesture.pointer)return;swallow(e);if(!gesture.drag&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<6)return;if(!gesture.drag){gesture.drag=true;input.beginWire(gesture.id)}const hit=target(e,gesture.id);let p=hit?.world;if(!p)p=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-gesture.height),new THREE.Vector3());if(p&&world.current)input.previewWire(world.current.worldToLocal(p.clone()).toArray(),hit?.id||null);}
  function up(e){if(!gesture||e.pointerId!==gesture.pointer)return;swallow(e);const old=gesture;gesture=null;suppressUntil=performance.now()+400;suppressPoint=[e.clientX,e.clientY];if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(old.drag){const hit=target(e,old.id);input.finishWire(old.id,hit?.id||null)}else input.terminal(old.id);}
  function cancel(e){if(!gesture)return;swallow(e);const old=gesture;gesture=null;if(canvas.hasPointerCapture(old.pointer))canvas.releasePointerCapture(old.pointer);if(old.drag)input.finishWire(old.id,null);suppressUntil=performance.now()+400;suppressPoint=[e.clientX,e.clientY];}
  const click=e=>{if(performance.now()<suppressUntil&&suppressPoint&&Math.hypot(e.clientX-suppressPoint[0],e.clientY-suppressPoint[1])<3)swallow(e)};
  for(const[name,handler]of[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['click',click]])canvas.addEventListener(name,handler,true);
  return()=>{for(const[name,handler]of[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['click',click]])canvas.removeEventListener(name,handler,true)};
 },[gl,camera,scene,api,world]);return null;
}
