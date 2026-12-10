import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WIRE_STYLES,createWireCurve,wireObstacle,inspectWireCurve,orientedBoundsSize,computeGLBCollider,segmentHitsOBB3D,recordWireCells} from './wire-geometry.js';

function insideRotatedFootprint(p,o,margin=0){
 const c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0),dx=p.x-o.x,dz=p.z-o.z;
 return Math.abs(dx*c-dz*s)<o.width/2+margin&&Math.abs(dx*s+dz*c)<o.depth/2+margin;
}

test('fixed palette and screen stroke widths remain unchanged',()=>{
 assert.deepEqual(Object.values(WIRE_STYLES).map(s=>s.color),['#8B4513','#1E293B','#94A3B8','#2563EB','#EF4444','#1E293B','#16A34A','#EC4899','#EAB308','#10B981']);
 assert.equal(WIRE_STYLES.pe.stripe,'#FACC15');assert.equal(WIRE_STYLES.dcPositive.width,4.2);assert.equal(WIRE_STYLES.control.width,2.2);assert.equal(WIRE_STYLES.pe.width,3);
});

test('preview and explicit straight wires preserve exact terminal points',()=>{
 const points=[[0,.2,0],[1,.2,0]];
 for(const option of [{straight:true},{singleConnection:true}]){const c=createWireCurve(points,option);assert.deepEqual(c.getPoint(.5).toArray(),[.5,.2,0]);}
 const c=createWireCurve(points,{style:'control',surfaceY:.08});assert.deepEqual(c.getPoint(0).toArray(),points[0]);assert.deepEqual(c.getPoint(1).toArray(),points[1]);
});

test('wireObstacle treats a part position as its base and retains yaw and id',()=>{
 assert.deepEqual(wireObstacle([1,.1,2],[.8,.6,.4],.5,'arduino'),{id:'arduino',x:1,y:.4,z:2,width:.8,height:.6,depth:.4,rotation:.5});
});

test('GLB collider retains displayed bounds and aligns its base with the rendered part',()=>{
 assert.ok(Math.abs(orientedBoundsSize([.2,.8,.3],[-Math.PI/2,0,0])[1]-.3)<1e-8);
 assert.deepEqual(wireObstacle([1,.4,2],[.2,.3,.4],0,'glb'),{id:'glb',x:1,y:.55,z:2,width:.2,height:.3,depth:.4,rotation:0});
});

test('sampled final curve routes around inflated rotated housings and stays above the pad',()=>{
 for(const rotation of [0,.63,Math.PI/2]){
  const obstacle={id:'board',x:1,y:.48,z:0,width:.72,height:.8,depth:.62,rotation};
  const points=[[0,.20,0],[2,.20,0]],curve=createWireCurve(points,{style:'control',obstacles:[obstacle],surfaceY:.08,clearance:.035});
  assert.ok(curve,'unsafe direct fallback must never be returned');
  assert.equal(inspectWireCurve(curve,[obstacle],[],.08,.018,.035).collisions.length,0);
  const samples=curve.getPoints(500);assert.deepEqual(samples[0].toArray(),points[0]);assert.deepEqual(samples.at(-1).toArray(),points[1]);
  assert.ok(samples.some(p=>Math.abs(p.z)>.30||Math.abs(p.x-1)>.42),'route should visibly detour around the board');
  for(const p of samples.slice(30,-30)){assert.ok(p.y>=.08+.018+.035-1e-6,'wire must clear the pad plane');assert.equal(insideRotatedFootprint(p,obstacle,.018+.035),false,'wire radius and clearance may not penetrate the housing');}
 }
});

test('no path through an enclosing collider returns null instead of rendering an unsafe line',()=>{
 const wall={id:'wall',x:0,y:.5,z:0,width:30,height:1,depth:30,rotation:0};
 assert.equal(createWireCurve([[-1,.2,0],[1,.2,0]],{obstacles:[wall],surfaceY:.08}),null);
});

test('endpoint part contact is allowed only at the terminals, then the route clears both parts',()=>{
 const parts=[{id:'left',x:0,y:.30,z:0,width:.62,height:.6,depth:.44,rotation:0},{id:'right',x:2,y:.30,z:0,width:.62,height:.6,depth:.44,rotation:0}];
 const a=[.39,.12,0],b=[1.61,.12,0],curve=createWireCurve([a,b],{obstacles:parts,endpointIds:['left','right'],surfaceY:.08});
 assert.deepEqual(curve.getPoint(0).toArray(),a);assert.deepEqual(curve.getPoint(1).toArray(),b);
 const points=curve.getPoints(500);assert.ok(points.some(p=>p.x>.5&&p.x<1.5));
 for(const p of points.slice(40,-40))for(const part of parts)assert.equal(insideRotatedFootprint(p,part,.06),false);
});

test('crossing routes get a local height separation without lifting every wire uniformly',()=>{
 const prior=Array.from({length:81},(_,i)=>[-1+i*.025,.20,0]);
 const curve=createWireCurve([[0,.20,-1],[0,.20,1]],{surfaceY:.08,crossingPaths:[prior]});
 const center=curve.getPoint(.5),near=curve.getPoint(.35),end=curve.getPoint(.02);
 assert.ok(center.y>.27,'crossing wire rises above the existing wire');
 assert.ok(Math.abs(near.y-.20)<.08,'lift is localized near the crossing');
 assert.ok(Math.abs(end.y-.20)<.01,'terminal endpoint remains attached');
});

test('smart-lock style crossing allowance does not bypass part or pad collision checks',()=>{
 const prior=[[-1,.254,0],[1,.254,0]];
 const options={surfaceY:.08,crossingPaths:[prior],crossingClearance:0,crossingZone:.21,allowWireCrossings:true};
 const crossing=createWireCurve([[0,.20,-1],[0,.20,1]],options);
 assert.ok(crossing,'insulated wire crossings must not block a connection');
 const wall={id:'wall',x:0,y:.5,z:0,width:30,height:1,depth:30,rotation:0};
 assert.equal(createWireCurve([[-1,.2,0],[1,.2,0]],{...options,obstacles:[wall],crossingPaths:[]}),null,'the crossing allowance must retain obstacle rejection');
});

test('route padding fallback finds a physically clear narrow component corridor',()=>{
 const walls=[{id:'left',x:-1.45,y:.5,z:0,width:2.8,height:1,depth:10,rotation:0},{id:'right',x:1.45,y:.5,z:0,width:2.8,height:1,depth:10,rotation:0}],points=[[0,.2,-1],[0,.2,1]];
 assert.equal(createWireCurve(points,{obstacles:walls,clearance:.01,routePadding:.04,surfaceY:.08}),null,'the legacy extra padding closes this physically clear corridor');
 const curve=createWireCurve(points,{obstacles:walls,clearance:.01,routePadding:.015,surfaceY:.08});
 assert.ok(curve,'a lower search margin can route the cable through the real clearance');
 assert.equal(inspectWireCurve(curve,walls,[],.08,.018,.01).collisions.length,0,'the final wire-radius and clearance check still applies');
});

test('rerouting after an obstacle move preserves finite output and endpoint connection data',()=>{
 const source=[[0,.2,0],[2,.2,0]],obstacle={id:'sensor',x:1,y:.35,z:0,width:.5,height:.5,depth:.5,rotation:0};
 const first=createWireCurve(source,{obstacles:[obstacle],endpointIds:['a','b']});const old=first.getPoints(100).map(p=>p.toArray());
 obstacle.x=1;obstacle.z=.7;const moved=createWireCurve(source,{obstacles:[obstacle],endpointIds:['a','b']});
 assert.notDeepEqual(moved.getPoints(100).map(p=>p.toArray()),old);assert.ok(moved.getPoints(240).every(p=>p.toArray().every(Number.isFinite)));
});

test('strict 3D OBB check rejects self-body slicing and routes outward around own endpoint housing',()=>{
 const board=wireObstacle([0,.12,0],[1.8,.30,1.2],0,'board');
 // Pin on -Z edge connecting to a point on the opposite +Z side must NOT slice straight across the board!
 const start=new THREE.Vector3(0,.30,-.54),end=new THREE.Vector3(0,.20,1.2);
 const badStraight=new THREE.LineCurve3(start,end);
 const badCheck=inspectWireCurve(badStraight,[board],['board',''],.08,.02,.01);
 assert.equal(badCheck.safe,false,'straight line across own endpoint body must be flagged as self-part-3d');
 assert.ok(badCheck.collisions.some(c=>c.kind==='self-part-3d'));

 const safeCurve=createWireCurve([start,end],{obstacles:[board],endpointIds:['board',''],surfaceY:.08,clearance:.01});
 assert.ok(safeCurve,'router should exit outward over the nearest edge and route around the board');
 const safeCheck=inspectWireCurve(safeCurve,[board],['board',''],.08,.02,.01);
 assert.equal(safeCheck.collisions.length,0);
 const pts=safeCurve.getPoints(160);
 for(let i=1;i<pts.length;i++){
  if(pts[i].distanceTo(start)<=.15&&Math.hypot(pts[i].x-start.x,pts[i].z-start.z)<=.03)continue;
  assert.equal(segmentHitsOBB3D(pts[i-1],pts[i],board,-.01),false,'routed curve must not slice through board interior');
 }
});

test('computeGLBCollider captures off-center rotated GLBs and keeps base flush with pos.y',()=>{
 const col=computeGLBCollider({
  pos:[1,.12,2],
  yaw:0,
  rawBounds:[[-2,-10,-5],[2,10,15]],
  scale:.02,
  offset:[0,.24,.06],
  innerRotation:[-Math.PI/2,0,0],
  pad:.02,
  id:'led-slot',
  mode:'slot',
 });
 assert.ok(Math.abs(col.x-1)<1e-6);
 assert.ok(col.z>2.05,'slot offset in +Z should shift collider center in +Z');
 assert.ok(col.width>.08&&col.height>.38&&col.depth>.38);
});

test('orthogonal dressed routing produces strict 90-degree X/Z segments with zero diagonal runs',()=>{
 const obstacle=wireObstacle([1,.12,0],[.72,.5,.62],0,'mid');
 const curve=createWireCurve([[0,.22,-.4],[2,.22,.4]],{
  style:'control',obstacles:[obstacle],surfaceY:.08,clearance:.035,dressed:true,orthogonal:true,
 });
 assert.ok(curve);
 const wp=curve.waypoints;
 assert.ok(wp.length>=3);
 for(let i=1;i<wp.length;i++){
  const dx=Math.abs(wp[i].x-wp[i-1].x),dy=Math.abs(wp[i].y-wp[i-1].y),dz=Math.abs(wp[i].z-wp[i-1].z);
  if(dy>.01&&dx<.005&&dz<.005)continue;
  assert.ok(dx<.005||dz<.005,`expected strict 90-degree segment, got dx=${dx.toFixed(4)} dz=${dz.toFixed(4)}`);
 }
});

test('directional occupiedCells combs parallel orthogonal wires into adjacent side-by-side lanes',()=>{
 const occupied=new Map();
 const c1=createWireCurve([[-1.4,.18,0],[1.4,.18,0]],{style:'dcPositive',surfaceY:.08,clearance:.02,dressed:true,orthogonal:true,occupiedCells:occupied});
 assert.ok(c1);
 recordWireCells(occupied,c1);
 const c2=createWireCurve([[-1.4,.18,.01],[1.4,.18,.01]],{style:'dcNegative',surfaceY:.08,clearance:.02,dressed:true,orthogonal:true,occupiedCells:occupied});
 assert.ok(c2);
 const sep=Math.abs(c1.getPoint(.5).z-c2.getPoint(.5).z);
 assert.ok(sep>=.04&&sep<=.14,`expected adjacent parallel lane spacing (~0.055m), got ${sep.toFixed(4)}m`);
});
