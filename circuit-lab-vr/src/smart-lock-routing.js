import assetSlots from './smart-lock-assets.json' with {type:'json'};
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

// Use the same neatly dressed, collision-free routed curves for connection preflight and visible cables.
export function routeSmartLockWires(data,{dressed=true}={}){
 const obstacles=smartLockObstacles(data.modules),routes=[],routedConnections=[],occupiedCells=new Map();
 for(const[a,b]of data.wires){
  const endpointIds=[a.split(':')[0],b.split(':')[0]],sharedTerminalPaths=routedConnections.filter(entry=>entry.terminals[0]!==a&&entry.terminals[1]!==a&&entry.terminals[0]!==b&&entry.terminals[1]!==b).map(entry=>entry.path),style=smartLockWireStyle(a,b),radius=Math.max(.018,WIRE_STYLES[style].width/200),points=[lockPoint(data,a),lockPoint(data,b)];
  // Keep orthogonal combing margin first; progressively relax padding if corridor is narrow,
  // while the sampled final curve check always rejects every pad or component collision.
  let curve=null;
  const attempts=dressed
   ? [[.04,true],[.015,true],[0,true],[0,false]]
   : [[.04,false],[.015,false],[0,false]];
  for(const[routePadding,orthogonal]of attempts){
   curve=createWireCurve(points,{
    style,obstacles,endpointIds,surfaceY:.08,crossingPaths:sharedTerminalPaths,
    clearance:.01,routePadding,allowWireCrossings:true,
    crossingClearance:Math.max(.055,radius*2+.012),crossingZone:.11,
    dressed,orthogonal,occupiedCells:dressed?occupiedCells:null,
   });
   if(curve&&inspectWireCurve(curve,obstacles,endpointIds,.08,radius,.01).safe)break;
   curve=null;
  }
  if(!curve)return{routes,clips:[],failedWire:[a,b],obstacles};
  routes.push(curve);
  recordWireCells(occupiedCells,curve);
  routedConnections.push({terminals:[a,b],path:curve.getPoints(100).map(point=>point.toArray())});
 }
 const clips=dressed?extractWireClips(routes,.08,{minRunLength:.78,maxClips:14}):[];
 return{routes,clips,failedWire:null,obstacles};
}
