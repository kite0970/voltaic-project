import test from 'node:test';
import assert from 'node:assert/strict';
import {createSmartLock,lockModules,lockWires,lockPoint} from './smart-lock-config.js';
import {routeSmartLockWires,SMART_LOCK_SURFACE_Y,SMART_LOCK_PAD_CLEARANCE} from './smart-lock-routing.js';
import {inspectWireCurve,segmentHitsOBB3D,WIRE_STYLES} from './wire-geometry.js';

test('smart-lock first power and ground leads clear parts and sit flush on the ESD desk mat',()=>{
 const data={...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos],rotation:0})),wires:lockWires.slice(0,2).map(w=>[...w])};
 const routed=routeSmartLockWires(data);
 assert.equal(routed.failedWire,null);
 assert.equal(routed.routes.length,2);
 const checks=routed.routes.map((curve,index)=>{
  const [a,b]=data.wires[index];
  assert.ok(curve.getPoint(0).distanceTo(new (curve.getPoint(0).constructor)(...lockPoint(data,a)))<1e-8);
  assert.ok(curve.getPoint(1).distanceTo(new (curve.getPoint(1).constructor)(...lockPoint(data,b)))<1e-8);
  const mid=curve.getPoint(.5);
  assert.ok(mid.y>=SMART_LOCK_SURFACE_Y&&mid.y<=.055,`expected desk-flush smart-lock wire y in [${SMART_LOCK_SURFACE_Y}, 0.055], got ${mid.y.toFixed(4)}`);
  return inspectWireCurve(curve,routed.obstacles,[a.split(':')[0],b.split(':')[0]],SMART_LOCK_SURFACE_Y,.021,.035,{padClearance:SMART_LOCK_PAD_CLEARANCE});
 });
 assert.deepEqual(checks.map(result=>result.collisions.length),[0,0]);
});

test('all 32 smart-lock practice connections route without part or pad collisions in the default layout',()=>{
 const data={...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos],rotation:0})),wires:lockWires.map(w=>[...w])};
 const routed=routeSmartLockWires(data);
 assert.equal(routed.failedWire,null);
 assert.equal(routed.routes.length,32);
 let highestPoint=0;
 for(let i=0;i<routed.routes.length;i++){
  const [a,b]=data.wires[i],ids=[a.split(':')[0],b.split(':')[0]],style=/:(GND)$/.test(a)||/:(GND)$/.test(b)?'dcNegative':/:(5V|3V3|VCC|VIN)$/.test(a)||/:(5V|3V3|VCC|VIN)$/.test(b)?'dcPositive':'control',radius=Math.max(.018,WIRE_STYLES[style].width/200);
  const result=inspectWireCurve(routed.routes[i],routed.obstacles,ids,SMART_LOCK_SURFACE_Y,radius,.01,{padClearance:SMART_LOCK_PAD_CLEARANCE});
  assert.equal(result.collisions.length,0,`${a} → ${b}`);
  const pts=routed.routes[i].getPoints(200),startPt=pts[0],endPt=pts.at(-1);
  for(const o of routed.obstacles){
   for(let k=1;k<pts.length;k++){
    const nearStart=pts[k].distanceTo(startPt)<=.12||(pts[k-1].distanceTo(startPt)<=.12&&Math.hypot(pts[k].x-startPt.x,pts[k].z-startPt.z)<=.03);
    const nearEnd=pts[k].distanceTo(endPt)<=.12||(pts[k-1].distanceTo(endPt)<=.12&&Math.hypot(pts[k].x-endPt.x,pts[k].z-endPt.z)<=.03);
    if(ids.includes(o.id)&&(nearStart||nearEnd))continue;
    assert.equal(segmentHitsOBB3D(pts[k-1],pts[k],o,-.01),false,`${a} → ${b} penetrated 3D OBB of ${o.id}`);
   }
  }
  const routeY=pts.map(point=>point.y);
  highestPoint=Math.max(highestPoint,...routeY);
 }
 assert.ok(highestPoint<1.7,`wire bundle accumulated excessive height: ${highestPoint.toFixed(3)} m`);
});

test('all 32 dressed smart-lock routes use strict 90-degree orthogonal segments with zero diagonals',()=>{
 const data={...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos],rotation:0})),wires:lockWires.map(w=>[...w])};
 const routed=routeSmartLockWires(data,{dressed:true});
 assert.equal(routed.failedWire,null);
 assert.equal(routed.routes.length,32);
 let diagonalCount=0,totalTurns=0;
 for(let i=0;i<routed.routes.length;i++){
  const wp=routed.routes[i].waypoints;
  assert.ok(wp&&wp.length>=2,`missing waypoints for ${data.wires[i].join(' -> ')}`);
  for(let k=1;k<wp.length;k++){
   const dx=Math.abs(wp[k].x-wp[k-1].x),dy=Math.abs(wp[k].y-wp[k-1].y),dz=Math.abs(wp[k].z-wp[k-1].z);
   if(dy>.01&&dx<.005&&dz<.005)continue;
   if(dx>.005&&dz>.005)diagonalCount++;
  }
  totalTurns+=Math.max(0,wp.length-2);
 }
 assert.equal(diagonalCount,0,'dressed smart-lock wires must have zero 45-degree diagonal segments');
 assert.ok(totalTurns/routed.routes.length<=10,`expected compact 90-degree routes (avg turns <= 10), got ${(totalTurns/routed.routes.length).toFixed(2)}`);
});
