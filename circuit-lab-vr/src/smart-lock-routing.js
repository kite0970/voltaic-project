import assetSlots from './smart-lock-assets.json' with {type:'json'};
import modelRegistry from './model-registry.json' with {type:'json'};
import {lockModules,lockPoint} from './smart-lock-config.js';
import {createWireCurve,inspectWireCurve,wireObstacle,WIRE_STYLES} from './wire-geometry.js';

export function smartLockObstacles(modules){
 return modules.map(part=>{
  const kind=lockModules.find(item=>item.id===part.id)?.kind,slot=assetSlots[kind];
  const model=Object.values(modelRegistry).find(item=>item.url===slot?.url);
  const size=model?model.size.map(value=>value*(slot.scale/model.scale)+.02):[.7,.5,.6];
  return wireObstacle(part.pos,size,part.rotation||0,part.id);
 });
}

export function smartLockWireStyle(a,b){
 if(a.endsWith(':GND')||b.endsWith(':GND'))return'dcNegative';
 if(/:(5V|3V3|VCC|VIN)$/.test(a)||/:(5V|3V3|VCC|VIN)$/.test(b))return'dcPositive';
 return'control';
}

// Use the same routed curves for connection preflight and the visible cables.
export function routeSmartLockWires(data){
 const obstacles=smartLockObstacles(data.modules),routes=[],routedConnections=[];
 for(const[a,b]of data.wires){
  const endpointIds=[a.split(':')[0],b.split(':')[0]],sharedTerminalPaths=routedConnections.filter(entry=>entry.terminals[0]!==a&&entry.terminals[1]!==a&&entry.terminals[0]!==b&&entry.terminals[1]!==b).map(entry=>entry.path),style=smartLockWireStyle(a,b),radius=Math.max(.018,WIRE_STYLES[style].width/200),points=[lockPoint(data,a),lockPoint(data,b)];
  // Keep the conservative smoothing margin first. If that cannot find a route,
  // retry with only the physical wire clearance; the sampled final curve check
  // still rejects every pad or component collision.
  let curve=null;
  for(const routePadding of [.04,.015,0]){
   curve=createWireCurve(points,{style,obstacles,endpointIds,surfaceY:.08,crossingPaths:sharedTerminalPaths,clearance:.01,routePadding,allowWireCrossings:true,crossingClearance:Math.max(.06,radius*2+.01),crossingZone:.11});
   if(curve&&inspectWireCurve(curve,obstacles,endpointIds,.08,radius,.01).safe)break;
   curve=null;
  }
  if(!curve)return{routes,failedWire:[a,b],obstacles};
  routes.push(curve);routedConnections.push({terminals:[a,b],path:curve.getPoints(100).map(point=>point.toArray())});
 }
 return{routes,failedWire:null,obstacles};
}
