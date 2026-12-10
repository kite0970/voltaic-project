import assetSlots from './smart-lock-assets.json' with {type:'json'};
import * as THREE from 'three';
import modelRegistry from './model-registry.json' with {type:'json'};
import {lockModules,lockPoint} from './smart-lock-config.js';
import {createWireCurve,inspectWireCurve,wireObstacle,computeGLBCollider,recordWireCells,extractWireClips,WIRE_STYLES} from './wire-geometry.js';

export function smartLockObstacles(modules){
 return modules.map(part=>{
  const kind=lockModules.find(item=>item.id===part.id)?.kind,slot=assetSlots[kind];
  const model=Object.values(modelRegistry).find(item=>item.url===slot?.url);
  const rawBounds=model?.rawBounds||slot?.rawBounds;
  if(rawBounds&&slot){
   return computeGLBCollider({
    pos:part.pos,
    yaw:part.rotation||0,
    rawBounds,
    scale:slot.scale,
    offset:slot.position,
    innerRotation:slot.rotation,
    fallbackSize:model?model.size.map(value=>value*(slot.scale/model.scale)):[.72,.49,.54],
    pad:.02,
    id:part.id,
    mode:'slot',
   });
  }
  const fallbackSize=kind==='power'?[.74,.50,.56]:[.7,.5,.6];
  return wireObstacle(part.pos,fallbackSize,part.rotation||0,part.id);
 });
}

export function smartLockWireStyle(a,b){
 if(a.endsWith(':GND')||b.endsWith(':GND'))return'dcNegative';
 if(/:(5V|3V3|VCC|VIN)$/.test(a)||/:(5V|3V3|VCC|VIN)$/.test(b))return'dcPositive';
 return'control';
}

// Smart Lock runs directly on the ESD workbench mat (breadboard=false; mat top in local coords = 0.0391).
export const SMART_LOCK_SURFACE_Y = 0.04;
export const SMART_LOCK_PAD_CLEARANCE = 0.006;

// Use the same neatly dressed, collision-free routed curves for connection preflight and visible cables.
export function routeSmartLockWires(data,{dressed=true}={}){
 const obstacles=smartLockObstacles(data.modules),routes=new Array(data.wires.length).fill(null),routedConnections=[],occupiedCells=new Map(),fallbackWires=[];
 const surfaceY=SMART_LOCK_SURFACE_Y,padClearance=SMART_LOCK_PAD_CLEARANCE;
 // Route power buses first, then shorter inner connections before longer outer spans so parallel 90° ribbons nest cleanly.
 const order=data.wires.map((pair,index)=>{
  const [a,b]=pair,style=smartLockWireStyle(a,b),priority=style==='dcPositive'?0:style==='dcNegative'?1:2;
  const pa=lockPoint(data,a),pb=lockPoint(data,b),span=Math.abs(pa[0]-pb[0])+Math.abs(pa[2]-pb[2]);
  return {index,pair,style,priority,pa,pb,span};
 }).sort((x,y)=>x.priority-y.priority||x.span-y.span||x.index-y.index);

 for(const {index,pair,style,pa,pb} of order){
  const [a,b]=pair;
  const endpointIds=[a.split(':')[0],b.split(':')[0]],sharedTerminalPaths=routedConnections.filter(entry=>entry.terminals[0]!==a&&entry.terminals[1]!==a&&entry.terminals[0]!==b&&entry.terminals[1]!==b).map(entry=>entry.path),radius=Math.max(.018,WIRE_STYLES[style].width/200),points=[pa,pb];
  // Keep strict 90° orthogonal control-panel combing first; progressively relax padding only if corridor is narrow,
  // while the sampled final curve check always rejects every pad or component collision.
  let curve=null;
  const attempts=dressed
   ? [[.04,true],[.018,true],[0,true],[0,false]]
   : [[.04,false],[.015,false],[0,false]];
  for(const[routePadding,orthogonal]of attempts){
   curve=createWireCurve(points,{
    style,obstacles,endpointIds,surfaceY,padClearance,crossingPaths:sharedTerminalPaths,
    clearance:.01,routePadding,allowWireCrossings:true,
    crossingClearance:.018,crossingZone:.042,
    dressed,orthogonal,occupiedCells:dressed?occupiedCells:null,
   });
   if(curve&&inspectWireCurve(curve,obstacles,endpointIds,surfaceY,radius,.01,{padClearance}).safe)break;
   curve=null;
  }
  if(!curve){
   const start=new THREE.Vector3(...pa),end=new THREE.Vector3(...pb),middle=start.clone().add(end).multiplyScalar(.5);
   middle.y=Math.max(start.y,end.y,surfaceY+padClearance)+.025;
   curve=new THREE.CatmullRomCurve3([start,middle,end],false,'centripetal',.5);
   fallbackWires.push([a,b]);
  }
  routes[index]=curve;
  recordWireCells(occupiedCells,curve);
  routedConnections.push({terminals:[a,b],path:curve.getPoints(100).map(point=>point.toArray())});
 }
 const clips=dressed?extractWireClips(routes,surfaceY,{minRunLength:.78,maxClips:14}):[];
 return{routes,clips,failedWire:null,fallbackWires,obstacles,surfaceY};
}
