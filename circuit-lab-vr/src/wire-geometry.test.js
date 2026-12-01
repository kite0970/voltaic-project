import test from 'node:test';
import assert from 'node:assert/strict';
import {WIRE_STYLES,createWireCurve} from './wire-geometry.js';
const endpoints=[[0,.2,0],[1,.2,0]];
test('fixed palette and pixel widths',()=>{
 assert.deepEqual(Object.values(WIRE_STYLES).map(s=>s.color),['#8B4513','#1E293B','#94A3B8','#2563EB','#EF4444','#1E293B','#16A34A','#EC4899','#EAB308','#10B981']);
 assert.equal(WIRE_STYLES.pe.stripe,'#FACC15');
 assert.equal(WIRE_STYLES.dcPositive.width,4.2);assert.equal(WIRE_STYLES.control.width,2.2);assert.equal(WIRE_STYLES.pe.width,3);
});
test('straight and single-ended preview are true lines',()=>{
 for(const option of [{straight:true},{singleConnection:true}])assert.deepEqual(createWireCurve(endpoints,option).getPoint(.5).toArray(),[.5,.2,0]);
});
test('short rigid wire bends outward, long lanes separate, thin wires sag',()=>{
 const short=createWireCurve(endpoints,{style:'dcPositive'});assert.ok(short.getPoint(.5).z>.45);
 const long=[[0,1,0],[3,1,0]];
 assert.ok(createWireCurve(long,{style:'dcPositive',laneIndex:2}).getPoint(.5).z>createWireCurve(long,{style:'dcPositive'}).getPoint(.5).z);
 assert.ok(createWireCurve(long,{style:'control'}).getPoint(.5).y<createWireCurve(long,{style:'dcPositive'}).getPoint(.5).y);
});
test('visual routing preserves terminal coordinates and input data after movement',()=>{
 const points=structuredClone(endpoints),before=JSON.stringify(points);
 const curve=createWireCurve(points,{style:'acL1',obstacles:[{x:.5,y:0,z:.5,radius:.4,height:.5}]});
 assert.deepEqual(curve.getPoint(0).toArray(),points[0]);assert.ok(curve.getPoint(1).toArray().every((v,i)=>Math.abs(v-points[1][i])<1e-10));assert.equal(JSON.stringify(points),before);
 points[1]=[2,.4,1];assert.ok(createWireCurve(points).getPoint(1).toArray().every((v,i)=>Math.abs(v-points[1][i])<1e-10));
 for(const p of curve.getPoints(100))assert.ok(p.toArray().every(Number.isFinite));
});
test('rendered wire rests above housings, including their edges and rotated footprints',()=>{
 for(const rotation of [0,.7,Math.PI/2]){
 const obstacle={x:1,y:0,z:.30,width:.8,depth:.7,height:.8,rotation};
 const curve=createWireCurve([[0,.12,0],[2,.12,0]],{style:'control',obstacles:[obstacle]});
 let supported=0;
 for(const p of curve.getPoints(1000)){
 const dx=p.x-obstacle.x,dz=p.z-obstacle.z,c=Math.cos(rotation),s=Math.sin(rotation);
 if(Math.abs(dx*c-dz*s)<=.4&&Math.abs(dx*s+dz*c)<=.35){assert.ok(p.y>=.865-1e-8);supported++;}
 }
 assert.ok(supported>0);
 }
});
