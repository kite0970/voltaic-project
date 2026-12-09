import test from 'node:test';
import assert from 'node:assert/strict';
import {createSmartLock,lockModules,lockWires,lockPoint} from './smart-lock-config.js';
import {routeSmartLockWires} from './smart-lock-routing.js';
import {inspectWireCurve,WIRE_STYLES} from './wire-geometry.js';

test('smart-lock first power and ground leads clear parts and the pad in the default layout',()=>{
 const data={...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos],rotation:0})),wires:lockWires.slice(0,2).map(w=>[...w])};
 const routed=routeSmartLockWires(data);
 assert.equal(routed.failedWire,null);
 assert.equal(routed.routes.length,2);
 const checks=routed.routes.map((curve,index)=>{
  const [a,b]=data.wires[index];
  return inspectWireCurve(curve,routed.obstacles,[a.split(':')[0],b.split(':')[0]],.08,.021,.035);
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
  const result=inspectWireCurve(routed.routes[i],routed.obstacles,ids,.08,radius,.01);
  assert.equal(result.collisions.length,0,`${a} → ${b}`);
  const routeY=routed.routes[i].getPoints(200).map(point=>point.y);
  highestPoint=Math.max(highestPoint,...routeY);
 }
 assert.ok(highestPoint<1.7,`wire bundle accumulated excessive height: ${highestPoint.toFixed(3)} m`);
});
