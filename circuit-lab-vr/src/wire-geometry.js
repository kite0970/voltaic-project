import * as THREE from 'three';

// Stroke widths stay in screen pixels. Routing uses the workshop's local metres.
export const WIRE_PIXELS_PER_UNIT = 100;
export const WIRE_STYLES = {
 acL1:{color:'#8B4513',width:4.2},acL2:{color:'#1E293B',width:4.2},acL3:{color:'#94A3B8',width:4.2},acN:{color:'#2563EB',width:4.2},
 dcPositive:{color:'#EF4444',width:4.2},dcNegative:{color:'#1E293B',width:4.2},
 pe:{color:'#16A34A',stripe:'#FACC15',width:3.0},fe:{color:'#EC4899',width:2.2},control:{color:'#EAB308',width:2.2},signal:{color:'#10B981',width:2.2}
};

export function wireObstacle(position,size,rotation=0,id){
 const height=size?.[1]||.3;
 // Rendered parts use a base-origin position; GLB registry dimensions already include display orientation.
 return {id,x:position[0],y:position[1]+height/2,z:position[2],width:size?.[0]||.7,height,depth:size?.[2]||.5,rotation};
}

/** Convert model-local bounds to an axis-aligned size after the GLB's display rotation. */
export function orientedBoundsSize(size,rotation=[0,0,0]){
 const [x,y,z]=size||[.7,.4,.5],m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)),e=m.elements;
 return [Math.abs(e[0])*x+Math.abs(e[4])*y+Math.abs(e[8])*z,Math.abs(e[1])*x+Math.abs(e[5])*y+Math.abs(e[9])*z,Math.abs(e[2])*x+Math.abs(e[6])*y+Math.abs(e[10])*z];
}

/**
 * Compute an exact 3D world-space OBB collider from a GLB's rawBounds, display transform, and part placement.
 * Handles off-center GLBs (e.g. led, toggleSwitch) accurately so wire routing matches the rendered mesh 1:1.
 * mode='glb': (R(innerRot) * v + offset) * scale   (matches glb-model.jsx)
 * mode='slot': R(innerRot) * (v * scale) + offset  (matches smart-lock-model.jsx)
 */
export function computeGLBCollider({
 pos=[0,0,0],
 yaw=0,
 rawBounds=null,
 scale=1,
 offset=[0,0,0],
 innerRotation=[0,0,0],
 fallbackSize=[.7,.5,.5],
 pad=.02,
 id,
 mode='glb',
}={}){
 if(!rawBounds||rawBounds.length!==2){
  return wireObstacle(pos,fallbackSize.map(v=>v+pad),yaw,id);
 }
 const [bMin,bMax]=rawBounds;
 const euler=new THREE.Euler(...(innerRotation||[0,0,0]));
 const rotMat=new THREE.Matrix4().makeRotationFromEuler(euler);
 const off=offset||[0,0,0];
 const sc=Array.isArray(scale)?scale:[scale,scale,scale];

 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 const v=new THREE.Vector3();
 for(const xi of [0,1])for(const yi of [0,1])for(const zi of [0,1]){
  v.set(xi?bMax[0]:bMin[0],yi?bMax[1]:bMin[1],zi?bMax[2]:bMin[2]);
  if(mode==='slot'){
   v.set(v.x*sc[0],v.y*sc[1],v.z*sc[2]).applyMatrix4(rotMat);
   v.x+=off[0];v.y+=off[1];v.z+=off[2];
  }else{
   v.applyMatrix4(rotMat);
   v.x=(v.x+off[0])*sc[0];v.y=(v.y+off[1])*sc[1];v.z=(v.z+off[2])*sc[2];
  }
  if(v.x<minX)minX=v.x;if(v.x>maxX)maxX=v.x;
  if(v.y<minY)minY=v.y;if(v.y>maxY)maxY=v.y;
  if(v.z<minZ)minZ=v.z;if(v.z>maxZ)maxZ=v.z;
 }
 const w=(maxX-minX)+pad,h=(maxY-minY)+pad,d=(maxZ-minZ)+pad;
 const lcx=(minX+maxX)/2,lcy=minY+h/2,lcz=(minZ+maxZ)/2;
 const c=Math.cos(yaw||0),s=Math.sin(yaw||0);
 return {
  id,
  x:pos[0]+lcx*c+lcz*s,
  y:pos[1]+lcy,
  z:pos[2]-lcx*s+lcz*c,
  width:Math.max(.08,w),
  height:Math.max(.04,h),
  depth:Math.max(.08,d),
  rotation:yaw||0,
 };
}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const vec=p=>p?.isVector3?p.clone():new THREE.Vector3(...p);
const XZ_STEP=.055;
const ORTHO_DIRS=[[1,0,0],[-1,0,1],[0,1,2],[0,-1,3]];
const DIAG_DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]];

class MinHeap{
 constructor(){this.items=[];}
 get size(){return this.items.length;}
 push(node){
  const a=this.items;a.push(node);let i=a.length-1;
  while(i>0){const p=(i-1)>>1;if(a[p].f<=a[i].f)break;[a[p],a[i]]=[a[i],a[p]];i=p;}
 }
 pop(){
  const a=this.items,top=a[0],last=a.pop();
  if(a.length){
   a[0]=last;let i=0;
   for(;;){
    const l=2*i+1,r=l+1;let m=i;
    if(l<a.length&&a[l].f<a[m].f)m=l;
    if(r<a.length&&a[r].f<a[m].f)m=r;
    if(m===i)break;[a[i],a[m]]=[a[m],a[i]];i=m;
   }
  }
  return top;
 }
}

function worldCardinalDir(vx,vz){
 if(Math.abs(vx)>=Math.abs(vz)){
  if(Math.abs(vx)<1e-4)return null;
  return vx>0?0:1;
 }
 if(Math.abs(vz)<1e-4)return null;
 return vz>0?2:3;
}

function inflatedFootprint(o,margin){
 const c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0),halfX=(o.width||.7)/2+margin,halfZ=(o.depth||.5)/2+margin;
 return {o,c,s,halfX,halfZ};
}
function insideFootprint(x,z,foot){
 const dx=x-foot.o.x,dz=z-foot.o.z;
 return Math.abs(dx*foot.c-dz*foot.s)<foot.halfX&&Math.abs(dx*foot.s+dz*foot.c)<foot.halfZ;
}
function segmentHitsFootprint(a,b,foot){
 const local=p=>{const dx=p.x-foot.o.x,dz=p.z-foot.o.z;return{x:dx*foot.c-dz*foot.s,z:dx*foot.s+dz*foot.c}};
 const p=local(a),q=local(b),dx=q.x-p.x,dz=q.z-p.z;let lo=0,hi=1;
 for(const [origin,delta,extent] of [[p.x,dx,foot.halfX],[p.z,dz,foot.halfZ]]){
  if(Math.abs(delta)<1e-10){if(Math.abs(origin)>=extent)return false;continue;}
  let t1=(-extent-origin)/delta,t2=(extent-origin)/delta;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>=hi)return false;
 }
 return hi>0&&lo<1;
}

/** True 3D segment vs rotated OBB (X, Y, Z) slab intersection test. */
export function segmentHitsOBB3D(a,b,o,margin=0){
 const c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0);
 const hx=Math.max(.005,(o.width||.7)/2+margin),hy=Math.max(.005,(o.height||.3)/2+margin),hz=Math.max(.005,(o.depth||.5)/2+margin);
 const toLocal=p=>{
  const dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z;
  return [dx*c-dz*s,dy,dx*s+dz*c];
 };
 const p=toLocal(a),q=toLocal(b);
 let lo=0,hi=1;
 const extents=[hx,hy,hz];
 for(let i=0;i<3;i++){
  const delta=q[i]-p[i],ext=extents[i];
  if(Math.abs(delta)<1e-10){if(Math.abs(p[i])>=ext)return false;continue;}
  let t1=(-ext-p[i])/delta,t2=(ext-p[i])/delta;
  if(t1>t2)[t1,t2]=[t2,t1];
  lo=Math.max(lo,t1);hi=Math.min(hi,t2);
  if(lo>=hi)return false;
 }
 return hi>0&&lo<1;
}

/**
 * Compute outward-only, non-penetrating 3D terminal egress waypoints for a single endpoint.
 * NEVER routes across the interior of its own component body:
 * - Top-header pins on flat PCBs (e.g. Arduino Uno headers): rise vertically above the component's topY first,
 *   cross strictly outward to the nearest outer edge outside the footprint, then drop straight down to deckY.
 * - Outer-edge / side / bottom-lead pins (e.g. resistors, LEDs, switches, RFID, LCD, keypad, power supply):
 *   exit straight outward along the nearest outer face normal (never stabbing upward through an LED dome or switch!),
 *   then descend cleanly down to deckY outside the footprint.
 */
function buildEgressCandidates(pin,obstacle,gridMargin,deckY,toward,orthogonal=true){
 if(!obstacle){
  // Free pin (e.g. breadboard hole or open terminal): brief horizontal strain-relief then drop to deck level.
  // When orthogonal=true, keep the strain-relief strictly aligned to the dominant cardinal axis (±X or ±Z).
  if(orthogonal){
   const dx=toward.x-pin.x,dz=toward.z-pin.z;
   const useX=Math.abs(dx)>=Math.abs(dz);
   const domLen=useX?Math.abs(dx):Math.abs(dz);
   const leadDist=Math.min(.06,domLen*.2);
   if(domLen>1e-5&&Math.abs(pin.y-deckY)>.015&&leadDist>.01){
    const sx=useX?Math.sign(dx):0,sz=useX?0:Math.sign(dz);
    const lead=new THREE.Vector3(pin.x+sx*leadDist,pin.y,pin.z+sz*leadDist);
    const drop=new THREE.Vector3(lead.x,deckY,lead.z);
    return [{exitPoint:drop,chain:[pin.clone(),lead,drop],dirIdx:worldCardinalDir(sx,sz),axisAligned:true}];
   }
   const deckPt=new THREE.Vector3(pin.x,deckY,pin.z);
   return [{exitPoint:deckPt,chain:Math.abs(pin.y-deckY)>.008?[pin.clone(),deckPt]:[pin.clone()],dirIdx:null,axisAligned:true}];
  }
  const dir=new THREE.Vector3(toward.x-pin.x,0,toward.z-pin.z);
  const len=dir.length();
  const leadDist=Math.min(.06,len*.2);
  if(len>1e-5&&Math.abs(pin.y-deckY)>.015&&leadDist>.01){
   dir.normalize();
   const lead=new THREE.Vector3(pin.x+dir.x*leadDist,pin.y,pin.z+dir.z*leadDist);
   const drop=new THREE.Vector3(lead.x,deckY,lead.z);
   return [{exitPoint:drop,chain:[pin.clone(),lead,drop],dirIdx:null,axisAligned:false}];
  }
  const deckPt=new THREE.Vector3(pin.x,deckY,pin.z);
  return [{exitPoint:deckPt,chain:Math.abs(pin.y-deckY)>.008?[pin.clone(),deckPt]:[pin.clone()],dirIdx:null,axisAligned:true}];
 }

 const c=Math.cos(obstacle.rotation||0),s=Math.sin(obstacle.rotation||0);
 const axisAligned=Math.abs(s)<1e-3||Math.abs(c)<1e-3;
 const hx=(obstacle.width||.7)/2,hy=(obstacle.height||.3)/2,hz=(obstacle.depth||.5)/2;
 const minY=obstacle.y-hy,topY=obstacle.y+hy;
 const dx=pin.x-obstacle.x,dz=pin.z-obstacle.z;
 const lx=dx*c-dz*s,lz=dx*s+dz*c;
 const toWorld=(x,y,z)=>new THREE.Vector3(obstacle.x+x*c+z*s,y,obstacle.z-x*s+z*c);

 const outPad=gridMargin+XZ_STEP*.65;
 // Signed distances from pin to each of the 4 outer faces (negative = already outside that face)
 const faces=[
  {id:'posX',dist:hx-lx,outX:hx+outPad,outZ:lz,inward:lx<-.02,wx:c,wz:-s},
  {id:'negX',dist:hx+lx,outX:-(hx+outPad),outZ:lz,inward:lx>.02,wx:-c,wz:s},
  {id:'posZ',dist:hz-lz,outX:lx,outZ:hz+outPad,inward:lz<-.02,wx:s,wz:c},
  {id:'negZ',dist:hz+lz,outX:lx,outZ:-(hz+outPad),inward:lz>.02,wx:-s,wz:-c},
 ];
 // Sort by nearest outer face first (with mild tie-break toward destination ONLY among near-equal faces)
 const tdx=toward.x-obstacle.x,tdz=toward.z-obstacle.z;
 const tlx=tdx*c-tdz*s,tlz=tdx*s+tdz*c;
 faces.sort((f1,f2)=>{
  const diff=f1.dist-f2.dist;
  if(Math.abs(diff)>.04)return diff;
  const d1=Math.hypot(f1.outX-tlx,f1.outZ-tlz),d2=Math.hypot(f2.outX-tlx,f2.outZ-tlz);
  return d1-d2;
 });

 const nearest=faces[0];
 // Top-header pin on a flat PCB/board (e.g. Arduino Uno headers at y=0.31, topY=0.42, recessed 8cm from ±Z edge)
 const isTopHeaderPin=nearest.dist>.045&&pin.y>minY+.06&&(topY-pin.y)<=.22;
 // Tall body overhead (e.g. LED bulb, toggle switch, capacitor, buzzer) -> NEVER rise vertically through the dome!
 const hasTallBodyAbove=(topY-pin.y)>.24&&pin.y<topY-.02;
 const roofY=Math.max(pin.y+.035,topY+Math.max(.026,gridMargin*.35));

 const results=[];
 const faceDirIdx=face=>axisAligned?worldCardinalDir(face.wx,face.wz):null;
 const pushHorizontal=(face)=>{
  // Never shoot horizontally across the center of the body!
  if(face.inward&&face.dist>.04)return;
  const outFlat=toWorld(face.outX,pin.y,face.outZ);
  const outDeck=toWorld(face.outX,deckY,face.outZ);
  const chain=[pin.clone()];
  if(pin.distanceTo(outFlat)>.005)chain.push(outFlat);
  if(outFlat.distanceTo(outDeck)>.008)chain.push(outDeck);
  results.push({exitPoint:outDeck,chain,dirIdx:faceDirIdx(face),axisAligned});
 };
 const pushOverRoof=(face)=>{
  const risePt=toWorld(lx,roofY,lz);
  const overEdge=toWorld(face.outX,roofY,face.outZ);
  const dropDeck=toWorld(face.outX,deckY,face.outZ);
  results.push({exitPoint:dropDeck,chain:[pin.clone(),risePt,overEdge,dropDeck],dirIdx:faceDirIdx(face),axisAligned});
 };

 if(isTopHeaderPin){
  // Primary: vertical riser above board top, straight out nearest face, then drop to deck
  pushOverRoof(nearest);
  for(const face of faces.slice(1,4))pushOverRoof(face);
  pushHorizontal(nearest);
 }else{
  // Primary: straight outward along nearest face(s) that do not cross the center
  for(const face of faces){
   if(face.dist>Math.max(.08,nearest.dist+.09)&&results.length>0)break;
   pushHorizontal(face);
  }
  // Only allow over-roof fallback if the pin is NOT buried under a tall dome/housing
  if(!hasTallBodyAbove){
   for(const face of faces.slice(0,4))pushOverRoof(face);
  }
 }
 // Safety fallback: at least nearest horizontal outward exit
 if(!results.length){
  const outFlat=toWorld(nearest.outX,Math.max(pin.y,deckY),nearest.outZ);
  const outDeck=toWorld(nearest.outX,deckY,nearest.outZ);
  const chain=[pin.clone()];
  if(pin.distanceTo(outFlat)>.005)chain.push(outFlat);
  if(outFlat.distanceTo(outDeck)>.008)chain.push(outDeck);
  results.push({exitPoint:outDeck,chain,dirIdx:faceDirIdx(nearest),axisAligned});
 }
 return results;
}

/**
 * Connect an exact terminal exit point to a snapped grid node using ONLY pure 90° X/Z segments.
 * Prefers continuing along the terminal's egress axis first so wires exit straight out of pins.
 */
function buildOrthogonalConnector(fromPt,gridPt,dirIdx,deckY,feet){
 const dx=Math.abs(gridPt.x-fromPt.x),dz=Math.abs(gridPt.z-fromPt.z);
 if(dx<1e-4||dz<1e-4){
  const hit=feet.some(f=>segmentHitsFootprint({x:fromPt.x,z:fromPt.z},{x:gridPt.x,z:gridPt.z},f));
  return hit?null:[];
 }
 // Prefer extending along the egress axis first (dirIdx 0/1 = X first, 2/3 = Z first)
 const xFirst=new THREE.Vector3(gridPt.x,deckY,fromPt.z);
 const zFirst=new THREE.Vector3(fromPt.x,deckY,gridPt.z);
 const order=(dirIdx===0||dirIdx===1)?[xFirst,zFirst]:[zFirst,xFirst];
 for(const mid of order){
  const hit1=feet.some(f=>segmentHitsFootprint({x:fromPt.x,z:fromPt.z},{x:mid.x,z:mid.z},f));
  if(hit1)continue;
  const hit2=feet.some(f=>segmentHitsFootprint({x:mid.x,z:mid.z},{x:gridPt.x,z:gridPt.z},f));
  if(hit2)continue;
  return [mid];
 }
 return null;
}

/** Remove collinear or near-duplicate points along a flat bench-deck orthogonal polyline. */
function simplifyOrthogonalDeck(pts){
 const clean=[];
 for(const p of pts){
  if(!clean.length||p.distanceTo(clean.at(-1))>1e-4)clean.push(p.clone());
 }
 if(clean.length<=2)return clean;
 const out=[clean[0]];
 for(let i=1;i<clean.length-1;i++){
  const a=out.at(-1),b=clean[i],c=clean[i+1];
  const sameX=Math.abs(a.x-b.x)<1e-4&&Math.abs(b.x-c.x)<1e-4;
  const sameZ=Math.abs(a.z-b.z)<1e-4&&Math.abs(b.z-c.z)<1e-4;
  if(!sameX&&!sameZ)out.push(b);
 }
 out.push(clean.at(-1));
 return out;
}

/**
 * Eliminate tiny grid-snapping micro-doglegs right outside terminal exits when shifting
 * the adjacent straight segment onto the exact pin coordinate is completely unobstructed.
 */
function alignTerminalMicroJogs(deckPts,feet){
 let pts=simplifyOrthogonalDeck(deckPts);
 if(pts.length<4)return pts;
 const clearSeg=(a,b)=>!feet.some(f=>segmentHitsFootprint({x:a.x,z:a.z},{x:b.x,z:b.z},f));

 // Start-side micro-jog cleanup: A -> B -> C -> D (shift C toward A's axis if B->C is tiny)
 if(pts.length>=4){
  const a=pts[0],b=pts[1],c=pts[2],d=pts[3];
  const abZ=Math.abs(a.x-b.x)<1e-4&&Math.abs(b.z-c.z)<1e-4&&Math.abs(c.x-d.x)<1e-4;
  const abX=Math.abs(a.z-b.z)<1e-4&&Math.abs(b.x-c.x)<1e-4&&Math.abs(c.z-d.z)<1e-4;
  if(abZ&&Math.abs(c.x-b.x)<=XZ_STEP*1.15){
   const shiftedD=new THREE.Vector3(a.x,d.y,d.z);
   if(pts.length===4?clearSeg(a,shiftedD)&&clearSeg(shiftedD,d):clearSeg(a,shiftedD)&&clearSeg(shiftedD,pts[4])){
    if(pts.length>4&&Math.abs(d.z-pts[4].z)<1e-4){
     pts=[a,shiftedD,...pts.slice(4)];
     pts=simplifyOrthogonalDeck(pts);
    }
   }
  }else if(abX&&Math.abs(c.z-b.z)<=XZ_STEP*1.15){
   const shiftedD=new THREE.Vector3(d.x,d.y,a.z);
   if(pts.length>4&&Math.abs(d.x-pts[4].x)<1e-4&&clearSeg(a,shiftedD)&&clearSeg(shiftedD,pts[4])){
    pts=[a,shiftedD,...pts.slice(4)];
    pts=simplifyOrthogonalDeck(pts);
   }
  }
 }

 // End-side micro-jog cleanup (symmetric)
 if(pts.length>=4){
  const n=pts.length;
  const a=pts[n-1],b=pts[n-2],c=pts[n-3],d=pts[n-4];
  const abZ=Math.abs(a.x-b.x)<1e-4&&Math.abs(b.z-c.z)<1e-4&&Math.abs(c.x-d.x)<1e-4;
  const abX=Math.abs(a.z-b.z)<1e-4&&Math.abs(b.x-c.x)<1e-4&&Math.abs(c.z-d.z)<1e-4;
  if(abZ&&Math.abs(c.x-b.x)<=XZ_STEP*1.15&&n>4&&Math.abs(d.z-pts[n-5].z)<1e-4){
   const shiftedD=new THREE.Vector3(a.x,d.y,d.z);
   if(clearSeg(pts[n-5],shiftedD)&&clearSeg(shiftedD,a)){
    pts=[...pts.slice(0,n-4),shiftedD,a];
    pts=simplifyOrthogonalDeck(pts);
   }
  }else if(abX&&Math.abs(c.z-b.z)<=XZ_STEP*1.15&&n>4&&Math.abs(d.x-pts[n-5].x)<1e-4){
   const shiftedD=new THREE.Vector3(d.x,d.y,a.z);
   if(clearSeg(pts[n-5],shiftedD)&&clearSeg(shiftedD,a)){
    pts=[...pts.slice(0,n-4),shiftedD,a];
    pts=simplifyOrthogonalDeck(pts);
   }
  }
 }
 return pts;
}

/**
 * Strict 4-direction, direction-aware A* orthogonal router on the flat bench dressing deck (deckY)
 * modeled after electrical control-panel harness wiring:
 * - Zero 45° diagonal moves when orthogonal=true
 * - Direction-aware (x, z, dir) state space with high 90° bend penalty (minimal L/U/Z runs, zero staircasing)
 * - Orientation-aware lane occupation: heavy same-axis overlap repulsion + parallel neighbor bundling affinity
 * - Binary MinHeap + typed arrays for fast 32+ wire batch routing
 */
function searchGridRoute(startEgress,endEgress,obstacles,margin,{orthogonal=true,occupiedCells=null,deckY=.13}={}){
 const from=startEgress.exitPoint,to=endEgress.exitPoint;
 const feet=obstacles.map(o=>inflatedFootprint(o,margin));
 const isBlocked=(x,z)=>feet.some(f=>insideFootprint(x,z,f));
 const boundsFor=range=>({minX:Math.floor((Math.min(from.x,to.x)-range)/XZ_STEP),maxX:Math.ceil((Math.max(from.x,to.x)+range)/XZ_STEP),minZ:Math.floor((Math.min(from.z,to.z)-range)/XZ_STEP),maxZ:Math.ceil((Math.max(from.z,to.z)+range)/XZ_STEP)});

 // If the exit point itself lands inside another component's inflated footprint, reject this egress quickly.
 if(isBlocked(from.x,from.z)||isBlocked(to.x,to.z))return null;

 const startDir=startEgress.dirIdx??null;
 const endInDir=endEgress.dirIdx!=null?(endEgress.dirIdx^1):null;

 for(const range of [1.15,2.3,4.6]){
  const bounds=boundsFor(range);
  const cols=bounds.maxX-bounds.minX+1,rows=bounds.maxZ-bounds.minZ+1;
  const snapOut=(pt,dir)=>{
   const rx=dir===0?Math.ceil(pt.x/XZ_STEP):dir===1?Math.floor(pt.x/XZ_STEP):Math.round(pt.x/XZ_STEP);
   const rz=dir===2?Math.ceil(pt.z/XZ_STEP):dir===3?Math.floor(pt.z/XZ_STEP):Math.round(pt.z/XZ_STEP);
   if(!isBlocked(rx*XZ_STEP,rz*XZ_STEP))return [rx,rz];
   return [Math.round(pt.x/XZ_STEP),Math.round(pt.z/XZ_STEP)];
  };
  const [sx,sz]=orthogonal?snapOut(from,startDir):[Math.round(from.x/XZ_STEP),Math.round(from.z/XZ_STEP)];
  const [ex,ez]=orthogonal?snapOut(to,endEgress.dirIdx??null):[Math.round(to.x/XZ_STEP),Math.round(to.z/XZ_STEP)];
  const nearestFree=(x,z)=>{
   if(!isBlocked(x*XZ_STEP,z*XZ_STEP))return{x,z};
   for(let r=1;r<8;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
    if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;
    const nx=x+dx,nz=z+dz;
    if(nx>=bounds.minX&&nx<=bounds.maxX&&nz>=bounds.minZ&&nz<=bounds.maxZ&&!isBlocked(nx*XZ_STEP,nz*XZ_STEP))return{x:nx,z:nz};
   }
   return null;
  };
  const s0=nearestFree(sx,sz),e0=nearestFree(ex,ez);
  if(!s0||!e0)continue;

  const s0Pt=new THREE.Vector3(s0.x*XZ_STEP,deckY,s0.z*XZ_STEP);
  const e0Pt=new THREE.Vector3(e0.x*XZ_STEP,deckY,e0.z*XZ_STEP);
  let startConn=[],endConn=[];
  if(orthogonal){
   startConn=buildOrthogonalConnector(from,s0Pt,startDir,deckY,feet);
   if(!startConn)continue;
   endConn=buildOrthogonalConnector(to,e0Pt,endEgress.dirIdx??null,deckY,feet);
   if(!endConn)continue;
  }else{
   if(feet.some(f=>segmentHitsFootprint({x:from.x,z:from.z},{x:s0Pt.x,z:s0Pt.z},f)))continue;
   if(feet.some(f=>segmentHitsFootprint({x:to.x,z:to.z},{x:e0Pt.x,z:e0Pt.z},f)))continue;
  }

  let path=null;
  if(orthogonal){
   // Direction-aware 4-neighbor A* using typed arrays + Binary MinHeap
   const TURN_COST=3.2;
   const SAME_AXIS_COST=14.0;
   const PERP_CROSS_COST=2.8;
   const OPEN_STEP=1.12;
   const BUNDLE_STEP=1.0;

   const stateCount=cols*rows*4;
   const gScore=new Float64Array(stateCount).fill(Infinity);
   const prev=new Int32Array(stateCount).fill(-1);
   const closed=new Uint8Array(stateCount);
   const cellState=new Uint8Array(cols*rows); // 0=unknown, 1=free, 2=blocked
   const cellBlocked=(gx,gz)=>{
    const idx=(gz-bounds.minZ)*cols+(gx-bounds.minX);
    let st=cellState[idx];
    if(st===0){
     st=isBlocked(gx*XZ_STEP,gz*XZ_STEP)?2:1;
     cellState[idx]=st;
    }
    return st===2;
   };
   const encode=(gx,gz,d)=>(((gz-bounds.minZ)*cols+(gx-bounds.minX))<<2)|d;
   const h=(gx,gz)=>Math.abs(gx-e0.x)+Math.abs(gz-e0.z);

   const open=new MinHeap();
   const initDirs=startDir!==null?[startDir]:[0,1,2,3];
   for(const d of initDirs){
    const s=encode(s0.x,s0.z,d);
    gScore[s]=0;
    open.push({s,x:s0.x,z:s0.z,d,g:0,f:h(s0.x,s0.z)});
   }
   // Also allow departing perpendicular from startDir at s0 with turn cost so wires can bend cleanly right at the bus line
   if(startDir!==null){
    for(let d=0;d<4;d++){
     if(d===startDir||d===(startDir^1))continue;
     const s=encode(s0.x,s0.z,d);
     gScore[s]=TURN_COST;
     open.push({s,x:s0.x,z:s0.z,d,g:TURN_COST,f:TURN_COST+h(s0.x,s0.z)});
    }
   }

   let goalState=-1,iterations=0;
   while(open.size&&iterations++<75000){
    const cur=open.pop();
    if(closed[cur.s])continue;
    closed[cur.s]=1;
    if(cur.x===e0.x&&cur.z===e0.z){goalState=cur.s;break;}
    const cx=cur.x*XZ_STEP,cz=cur.z*XZ_STEP;
    const isStartNode=prev[cur.s]===-1;

    for(const [dx,dz,nd] of ORTHO_DIRS){
     // No immediate 180° U-turn
     if(!isStartNode&&nd===(cur.d^1))continue;
     if(isStartNode&&startDir!==null&&nd===(startDir^1))continue;
     const nx=cur.x+dx,nz=cur.z+dz;
     if(nx<bounds.minX||nx>bounds.maxX||nz<bounds.minZ||nz>bounds.maxZ)continue;
     if(cellBlocked(nx,nz))continue;
     const qx=nx*XZ_STEP,qz=nz*XZ_STEP;
     if(feet.some(f=>segmentHitsFootprint({x:cx,z:cz},{x:qx,z:qz},f)))continue;

     const turn=(!isStartNode&&nd!==cur.d)?TURN_COST:0;
     let stepCost=OPEN_STEP,occCost=0;
     if(occupiedCells&&occupiedCells.size){
      const axis=nd<2?'x':'z',perp=nd<2?'z':'x';
      const sameOcc=occupiedCells.get(`${nx},${nz}:${axis}`)||0;
      const perpOcc=occupiedCells.get(`${nx},${nz}:${perp}`)||0;
      if(sameOcc>0||perpOcc>0){
       occCost=sameOcc*SAME_AXIS_COST+perpOcc*PERP_CROSS_COST;
      }else{
       const adj1=nd<2?`${nx},${nz-1}:x`:`${nx-1},${nz}:z`;
       const adj2=nd<2?`${nx},${nz+1}:x`:`${nx+1},${nz}:z`;
       if((occupiedCells.get(adj1)||0)>0||(occupiedCells.get(adj2)||0)>0){
        stepCost=BUNDLE_STEP;
       }
      }
     }
     const endAlign=(nx===e0.x&&nz===e0.z&&endInDir!==null&&nd!==endInDir)?1.8:0;
     const ng=cur.g+stepCost+turn+occCost+endAlign;
     const ns=encode(nx,nz,nd);
     if(ng>=gScore[ns])continue;
     gScore[ns]=ng;
     prev[ns]=cur.s;
     open.push({s:ns,x:nx,z:nz,d:nd,g:ng,f:ng+h(nx,nz)});
    }
   }
   if(goalState===-1)continue;

   path=[];
   for(let st=goalState;st!==-1;st=prev[st]){
    const cell=st>>2;
    const gx=(cell%cols)+bounds.minX;
    const gz=Math.floor(cell/cols)+bounds.minZ;
    path.push({x:gx,z:gz,wx:gx*XZ_STEP,wz:gz*XZ_STEP});
   }
   path.reverse();
  }else{
   // Non-orthogonal (relaxed / wireDress OFF) 8-direction A* using Binary MinHeap
   const key=(x,z)=>`${x},${z}`;
   const sk=key(s0.x,s0.z),ek=key(e0.x,e0.z);
   const open=new MinHeap();
   open.push({x:s0.x,z:s0.z,wx:s0Pt.x,wz:s0Pt.z,g:0,f:Math.hypot(s0.x-e0.x,s0.z-e0.z)});
   const gScore=new Map([[sk,0]]),came=new Map(),closed=new Set();
   let found=false,iterations=0;
   while(open.size&&iterations++<40000){
    const cur=open.pop();
    const ck=key(cur.x,cur.z);
    if(closed.has(ck))continue;
    if(ck===ek){found=true;break;}
    closed.add(ck);
    for(const [dx,dz,baseStep] of DIAG_DIRS){
     const nx=cur.x+dx,nz=cur.z+dz;
     if(nx<bounds.minX||nx>bounds.maxX||nz<bounds.minZ||nz>bounds.maxZ)continue;
     const p={x:cur.wx,z:cur.wz},q={x:nx*XZ_STEP,z:nz*XZ_STEP};
     if(isBlocked(q.x,q.z)||feet.some(f=>segmentHitsFootprint(p,q,f)))continue;
     const nk=key(nx,nz);
     const occ=occupiedCells?.get(nk)||0;
     const ng=cur.g+baseStep+occ*1.45;
     if(ng>=(gScore.get(nk)??Infinity))continue;
     came.set(nk,ck);gScore.set(nk,ng);
     open.push({x:nx,z:nz,wx:q.x,wz:q.z,g:ng,f:ng+Math.hypot(nx-e0.x,nz-e0.z)});
    }
   }
   if(!found)continue;
   path=[];
   let k=ek;
   while(k){
    const [x,z]=k.split(',').map(Number);
    path.push({x,z,wx:x*XZ_STEP,wz:z*XZ_STEP});
    if(k===sk)break;
    k=came.get(k);
   }
   path.reverse();
  }

  const compressed=[];
  for(const p of path){
   compressed.push(p);
   while(compressed.length>=3){
    const a=compressed.at(-3),b=compressed.at(-2),c=compressed.at(-1),ab=[Math.sign(b.x-a.x),Math.sign(b.z-a.z)],bc=[Math.sign(c.x-b.x),Math.sign(c.z-b.z)];
    if(ab[0]===bc[0]&&ab[1]===bc[1])compressed.splice(compressed.length-2,1);else break;
   }
  }

  let benchPts=compressed.map(p=>new THREE.Vector3(p.wx,deckY,p.wz));
  if(orthogonal){
   const deckChain=[from.clone(),...startConn,...benchPts,...endConn.slice().reverse(),to.clone()];
   benchPts=alignTerminalMicroJogs(deckChain,feet);
  }
  const endChainReversed=[...endEgress.chain].reverse();
  const startPrefix=orthogonal?startEgress.chain.slice(0,-1):startEgress.chain;
  const endSuffix=orthogonal?endChainReversed.slice(1):endChainReversed;
  const rawRoute=[...startPrefix,...benchPts,...endSuffix];
  const dedup=rawRoute.filter((p,i)=>i===0||p.distanceTo(rawRoute[i-1])>.004);
  dedup.gridCells=path.map(p=>`${p.x},${p.z}`);
  dedup.gridSteps=path.map(p=>[p.x,p.z]);
  dedup.benchStartIndex=startPrefix.length;
  dedup.benchEndIndex=dedup.length-endSuffix.length-1;
  return dedup;
 }
 return null;
}

export function gridRoute(start,end,obstacles,endpointIds,margin,endpointMargin=margin,options={}){
 const startObstacle=obstacles.find(o=>o.id===endpointIds[0]),endObstacle=obstacles.find(o=>o.id===endpointIds[1]);
 const deckY=options.deckY??Math.min(start.y,end.y);
 const gridMargin=Math.max(margin,endpointMargin);
 const orthogonal=options.orthogonal!==false;
 const starts=buildEgressCandidates(start,startObstacle,gridMargin,deckY,end,orthogonal);
 const ends=buildEgressCandidates(end,endObstacle,gridMargin,deckY,start,orthogonal);

 // Try best outward-only egress combinations first
 for(let i=0;i<starts.length;i++)for(let j=0;j<ends.length;j++){
  if(i>1&&j>1)continue;
  const route=searchGridRoute(starts[i],ends[j],obstacles,margin,{...options,deckY,orthogonal});
  if(route)return route;
 }
 for(let i=0;i<starts.length;i++)for(let j=0;j<ends.length;j++){
  if(i<=1||j<=1)continue;
  const route=searchGridRoute(starts[i],ends[j],obstacles,margin,{...options,deckY,orthogonal});
  if(route)return route;
 }
 return null;
}

function roundedPath(points,radius){
 if(points.length<3)return new THREE.LineCurve3(points[0],points.at(-1));
 const path=new THREE.CurvePath();let cursor=points[0].clone();
 for(let i=1;i<points.length-1;i++){
  const prev=points[i-1],corner=points[i],next=points[i+1],inDir=corner.clone().sub(prev),outDir=next.clone().sub(corner),inLen=inDir.length(),outLen=outDir.length();
  if(inLen<1e-6||outLen<1e-6)continue;inDir.normalize();outDir.normalize();
  // Keep vertical riser/drop bends crisp & tight so over-roof fillets never clip component corners!
  const isVerticalTurn=Math.abs(inDir.y)>.45||Math.abs(outDir.y)>.45;
  const maxR=isVerticalTurn?Math.min(radius,.018):radius;
  const r=Math.min(maxR,inLen*.34,outLen*.34);
  if(r<.002){if(cursor.distanceTo(corner)>.001)path.add(new THREE.LineCurve3(cursor.clone(),corner.clone()));cursor=corner.clone();continue;}
  const entry=corner.clone().addScaledVector(inDir,-r),exit=corner.clone().addScaledVector(outDir,r);
  if(cursor.distanceTo(entry)>.001)path.add(new THREE.LineCurve3(cursor.clone(),entry.clone()));
  path.add(new THREE.QuadraticBezierCurve3(entry,corner.clone(),exit));cursor=exit;
 }
 const end=points.at(-1);if(cursor.distanceTo(end)>.001)path.add(new THREE.LineCurve3(cursor,end.clone()));
 return path.curves.length?path:new THREE.LineCurve3(points[0],end);
}

const pointSegmentDistance=(p,a,b)=>{const v=b.clone().sub(a),d=v.lengthSq(),t=d?clamp(p.clone().sub(a).dot(v)/d,0,1):0;return p.distanceTo(a.addScaledVector(v,t));};

/**
 * Check whether a curve point p inside its own endpoint obstacle o belongs strictly
 * to the narrow monotonic outward egress corridor from pin -> nearest outer face
 * (never crossing the component center, never stabbing upward through a tall dome/body).
 */
function inOwnMonotonicEgress(p,pin,o){
 const c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0);
 const hx=(o.width||.7)/2,hy=(o.height||.3)/2,hz=(o.depth||.5)/2;
 const toLocal=v=>{const dx=v.x-o.x,dz=v.z-o.z;return{x:dx*c-dz*s,y:v.y-o.y,z:dx*s+dz*c}};
 const pl=toLocal(pin),ql=toLocal(p);
 // Only pins that physically start inside the OBB may traverse a short monotonic egress channel
 const pinInside=Math.abs(pl.x)<hx+.005&&Math.abs(pl.y)<hy+.005&&Math.abs(pl.z)<hz+.005;
 if(!pinInside)return false;

 // Case 1: Top-header vertical upward exit (e.g. Arduino Uno headers rising out of female socket)
 const isTopHeader=pl.y>-hy+.05&&(hy-pl.y)<=.23;
 if(isTopHeader&&Math.hypot(ql.x-pl.x,ql.z-pl.z)<=.045&&ql.y>=pl.y-.012){
  return true;
 }
 // Case 2: Monotonic horizontal outward exit along ONE axis without crossing the center or climbing into the body
 if(Math.abs(ql.y-pl.y)<=.048){
  const alongX=Math.abs(ql.z-pl.z)<=.045&&(Math.abs(pl.x)<.025||Math.sign(ql.x-pl.x)===Math.sign(pl.x)||Math.abs(ql.x-pl.x)<.02)&&(Math.abs(ql.x)>=Math.abs(pl.x)-.015);
  const alongZ=Math.abs(ql.x-pl.x)<=.045&&(Math.abs(pl.z)<.025||Math.sign(ql.z-pl.z)===Math.sign(pl.z)||Math.abs(ql.z-pl.z)<.02)&&(Math.abs(ql.z)>=Math.abs(pl.z)-.015);
  if(alongX||alongZ)return true;
 }
 return false;
}

/**
 * Strict 3D + 2D wire collision verification:
 * - Non-endpoint obstacles: rejected if ANY segment enters their inflated 2D XZ footprint (prevents passing over/through other parts)
 * - Endpoint obstacles: rejected if ANY segment penetrates their TRUE 3D OBB (X, Y, Z) outside the tiny physical pin socket
 *   or narrow monotonic outward pin-egress channel (prevents body-slicing, dome-stabbing, and re-entry).
 * - Workbench pad: rejected if any interior point dips below surfaceY + wireRadius + clearance.
 */
export function inspectWireCurve(curve,obstacles=[],endpointIds=[],surfaceY=.08,wireRadius=.02,clearance=.035,{samples=320,terminalRadius=.08,socketRadius=.036,crossingPaths=[],padClearance=null}={}){
 if(!curve)return{safe:false,collisions:[{kind:'route-unavailable'}],samples:0};
 const nonEndpointFeet=obstacles.filter(o=>o.id!==endpointIds[0]&&o.id!==endpointIds[1]).map(o=>inflatedFootprint(o,wireRadius+clearance));
 const endpointObs=obstacles.filter(o=>o.id===endpointIds[0]||o.id===endpointIds[1]);
 const collisions=[];
 const start=curve.getPoint(0),end=curve.getPoint(1);
 const exitedStart=new Set(),enteredEnd=new Set(),exitedEnd=new Set();
 const padFloorY=padClearance!=null?surfaceY+padClearance-.002:surfaceY+wireRadius+clearance;
 let previous=start;

 for(let i=1;i<=samples;i++){
  const t=i/samples,p=curve.getPoint(t);
  const startDist3=p.distanceTo(start),endDist3=p.distanceTo(end);
  const startNearXZ=Math.hypot(p.x-start.x,p.z-start.z)<=terminalRadius;
  const endNearXZ=Math.hypot(p.x-end.x,p.z-end.z)<=terminalRadius;

  if(p.y<padFloorY-1e-6&&!startNearXZ&&!endNearXZ){
   collisions.push({kind:'pad',t,from:previous.toArray(),to:p.toArray()});
  }
  for(const f of nonEndpointFeet){
   if(segmentHitsFootprint({x:previous.x,z:previous.z},{x:p.x,z:p.z},f)){
    collisions.push({kind:'part',id:f.o.id,t,from:previous.toArray(),to:p.toArray()});
   }
  }
  // Strict 3D OBB check on endpoint components (only tiny pin socket or monotonic outward egress is legal; zero body slicing or re-entry!)
  for(const o of endpointObs){
   const hit=segmentHitsOBB3D(previous,p,o,-0.008);
   const isStart=o.id===endpointIds[0],isEnd=o.id===endpointIds[1];
   if(!hit){
    if(isStart&&startDist3>socketRadius&&!insideFootprint(p.x,p.z,inflatedFootprint(o,0)))exitedStart.add(o.id);
    if(isEnd&&enteredEnd.has(o.id)&&!insideFootprint(p.x,p.z,inflatedFootprint(o,0)))exitedEnd.add(o.id);
    continue;
   }
   const legalStart=isStart&&!exitedStart.has(o.id)&&(startDist3<=socketRadius||inOwnMonotonicEgress(p,start,o));
   const legalEnd=isEnd&&!exitedEnd.has(o.id)&&(endDist3<=socketRadius||inOwnMonotonicEgress(p,end,o));
   if(legalEnd)enteredEnd.add(o.id);
   if(!legalStart&&!legalEnd){
    collisions.push({kind:'self-part-3d',id:o.id,t,from:previous.toArray(),to:p.toArray()});
   }
  }
  if(!startNearXZ&&!endNearXZ){
   for(const path of crossingPaths){
    let nearest=Infinity;
    for(let j=1;j<path.length;j++)nearest=Math.min(nearest,pointSegmentDistance(p,vec(path[j-1]),vec(path[j])));
    if(nearest<wireRadius*2+clearance)collisions.push({kind:'wire-crossing',t,distance:nearest});
   }
  }
  previous=p;
 }
 return{safe:collisions.length===0,collisions,samples};
}

class RoutedCurve extends THREE.Curve{
 constructor(base,{start,end,surfaceY,crossingPaths=[],gridCells=[],gridSteps=[],waypoints=[],crossingClearance=.22,crossingZone=.22}){
  super();
  Object.assign(this,{base,start,end,surfaceY,crossingPaths:crossingPaths.map(path=>path.map(vec)),gridCells:[...gridCells],gridSteps:gridSteps.map(s=>[s[0],s[1]]),waypoints:waypoints.map(vec),crossingClearance,crossingZone});
 }
 getPoint(t,target=new THREE.Vector3()){
  if(t<=0)return target.copy(this.start);
  if(t>=1)return target.copy(this.end);
  this.base.getPoint(t,target);
  // Compact, localized insulated bridge hop ONLY where two cables cross in plan view.
  let crossingLift=0;
  for(const path of this.crossingPaths){
   let nearest=Infinity,otherY=0;
   for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],dx=q.x-p.x,dz=q.z-p.z,den=dx*dx+dz*dz,u=den?clamp(((target.x-p.x)*dx+(target.z-p.z)*dz)/den,0,1):0,x=p.x+u*dx,z=p.z+u*dz,d=Math.hypot(target.x-x,target.z-z);
    if(d<nearest){nearest=d;otherY=p.y+(q.y-p.y)*u;}
   }
   if(nearest<this.crossingZone&&t>0&&t<1){
    const rampStart=Math.min(this.crossingZone*.65,this.crossingClearance*1.2),weight=1-smooth(rampStart,this.crossingZone,nearest);
    crossingLift=Math.max(crossingLift,Math.max(0,otherY+this.crossingClearance-target.y)*weight);
   }
  }
  const startXZ=Math.hypot(target.x-this.start.x,target.z-this.start.z);
  const endXZ=Math.hypot(target.x-this.end.x,target.z-this.end.z);
  const terminalFade=smooth(.08,.16,startXZ)*smooth(.08,.16,endXZ);
  target.y+=crossingLift*smooth(0,.03,t)*(1-smooth(.97,1,t))*terminalFade;
  return target;
 }
}

/**
 * Creates a zero-penetration, neatly dressed 3D wire curve:
 * - Outward-only or vertical-riser over-roof terminal egress (zero self-body slicing)
 * - Strict 4-direction 90° control-panel bench-hugging runs (zero 45° diagonals or mid-air spaghetti)
 * - Direction-aware parallel lane combing & harness bundling via occupiedCells
 * - Strict 3D OBB + 2D non-endpoint clearance verification on every candidate
 */
export function createWireCurve(points,{
 style='control',
 straight=false,
 singleConnection=false,
 laneIndex=0,
 obstacles=[],
 endpointIds=[],
 surfaceY=.08,
 clearance=.035,
 padClearance=null,
 wireRadius,
 crossingPaths=[],
 crossingClearance=.22,
 crossingZone=.22,
 routePadding=.04,
 allowWireCrossings=false,
 dressed=true,
 orthogonal=true,
 occupiedCells=null,
}={}){
 const a=vec(points?.[0]||[0,0,0]),b=vec(points?.at(-1)||points?.[0]||[0,0,0]),distance=a.distanceTo(b);
 if(straight||singleConnection||distance<1e-8)return new THREE.LineCurve3(a,b);
 const spec=WIRE_STYLES[style]||WIRE_STYLES.control,radius=wireRadius??Math.max(.018,spec.width/WIRE_PIXELS_PER_UNIT/2);
 const deckY=padClearance!=null?(surfaceY+padClearance):(surfaceY+radius+clearance+.004);

 const route=gridRoute(a,b,obstacles,endpointIds,radius+clearance+Math.max(0,routePadding),radius+clearance,{
  orthogonal,
  occupiedCells,
  deckY:dressed?deckY:Math.max(deckY,(a.y+b.y)/2),
 });
 if(!route)return null;

 const cornerRadii=dressed&&orthogonal?[.026,.016,.009,0]:dressed?[.036,.02,.01,0]:[.04,.02,0];
 for(const r of cornerRadii){
  const baseCurve=roundedPath(route,r);
  const routed=new RoutedCurve(baseCurve,{
   start:a,end:b,surfaceY,crossingPaths,
   gridCells:route.gridCells||[],gridSteps:route.gridSteps||[],waypoints:route,
   crossingClearance,crossingZone,
  });
  const check=inspectWireCurve(routed,obstacles,endpointIds,surfaceY,radius,clearance,{
   samples:200,
   crossingPaths:allowWireCrossings?[]:crossingPaths,
   padClearance,
  });
  if(check.safe)return routed;
 }
 return null;
}

/** Register routed grid cells and travel axes into a shared combing map so subsequent wires form neat parallel lanes. */
export function recordWireCells(occupiedCells,curve){
 if(!occupiedCells||!curve)return;
 const steps=curve.gridSteps;
 if(steps&&steps.length){
  for(let i=0;i<steps.length;i++){
   const [x,z]=steps[i];
   const k=`${x},${z}`;
   occupiedCells.set(k,(occupiedCells.get(k)||0)+1);
   if(i>0){
    const [px,pz]=steps[i-1];
    const axis=x!==px&&z===pz?'x':z!==pz&&x===px?'z':null;
    if(axis){
     const pk=`${px},${pz}:${axis}`;
     const ck=`${x},${z}:${axis}`;
     occupiedCells.set(pk,(occupiedCells.get(pk)||0)+1);
     occupiedCells.set(ck,(occupiedCells.get(ck)||0)+1);
    }
   }
  }
  return;
 }
 if(!curve.gridCells?.length)return;
 for(const key of curve.gridCells){
  occupiedCells.set(key,(occupiedCells.get(key)||0)+1);
 }
}

/**
 * Compute neat cable-dressing clip anchors along flat straight bench-deck runs.
 */
export function extractWireClips(routes,surfaceY=.04,{minRunLength=.78,maxClips=14}={}){
 const clips=[];
 const used=[];
 for(const curve of routes){
  const pts=curve?.waypoints;
  if(!pts||pts.length<3)continue;
  for(let i=1;i<pts.length-2;i++){
   const p=pts[i],q=pts[i+1];
   // Only place clips on flat desk-grounded runs (not elevated over-roof risers)
   if(Math.abs(p.y-q.y)>.02||p.y>surfaceY+.06)continue;
   const len=Math.hypot(q.x-p.x,q.z-p.z);
   if(len<minRunLength)continue;
   const mx=(p.x+q.x)/2,mz=(p.z+q.z)/2;
   if(used.some(u=>Math.hypot(u.x-mx,u.z-mz)<.36))continue;
   const yaw=Math.atan2(q.x-p.x,q.z-p.z);
   const clip={x:mx,y:surfaceY,z:mz,yaw};
   used.push(clip);
   clips.push(clip);
   if(clips.length>=maxClips)return clips;
  }
 }
 return clips;
}
