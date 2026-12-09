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

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const vec=p=>p?.isVector3?p.clone():new THREE.Vector3(...p);
const XZ_STEP=.055;

function inflatedFootprint(o,margin){
 const c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0),halfX=(o.width||.7)/2+margin,halfZ=(o.depth||.5)/2+margin;
 return {o,c,s,halfX,halfZ};
}
function insideFootprint(x,z,foot){
 const dx=x-foot.o.x,dz=z-foot.o.z;
 return Math.abs(dx*foot.c-dz*foot.s)<foot.halfX&&Math.abs(dx*foot.s+dz*foot.c)<foot.halfZ;
}
function segmentHitsFootprint(a,b,foot){
 // Slab test against the inflated, rotated rectangle in its local XZ plane.
 const local=p=>{const dx=p.x-foot.o.x,dz=p.z-foot.o.z;return{x:dx*foot.c-dz*foot.s,z:dx*foot.s+dz*foot.c}};
 const p=local(a),q=local(b),dx=q.x-p.x,dz=q.z-p.z;let lo=0,hi=1;
 for(const [origin,delta,extent] of [[p.x,dx,foot.halfX],[p.z,dz,foot.halfZ]]){
  if(Math.abs(delta)<1e-10){if(Math.abs(origin)>=extent)return false;continue;}
  let t1=(-extent-origin)/delta,t2=(extent-origin)/delta;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>=hi)return false;
 }
 return hi>0&&lo<1;
}

function escapeEndpoint(point,obstacle,margin,toward,radial=false){
 if(!obstacle)return point.clone();
 const f=inflatedFootprint(obstacle,margin),dx=point.x-obstacle.x,dz=point.z-obstacle.z;
 const lx=dx*f.c-dz*f.s,lz=dx*f.s+dz*f.c;
 const nx=lx/(f.halfX||1),nz=lz/(f.halfZ||1);
 if(Math.abs(nx)>=1&&Math.abs(nz)>=1)return point.clone();
 // Leave the terminal component toward the other terminal. Radial egress can
 // send a pin on the near edge around the far side of its component, trapping
 // the route between adjacent AABBs (common on the keypad/UNO headers).
 const towardX=toward?.x-obstacle.x||0,towardZ=toward?.z-obstacle.z||0;
 let ux=radial?lx:towardX*f.c-towardZ*f.s,uz=radial?lz:towardX*f.s+towardZ*f.c;
 if(Math.hypot(ux,uz)<1e-5){ux=lx;uz=lz;}
 if(Math.hypot(ux,uz)<1e-5){ux=1;uz=0;}
 const norm=Math.hypot(ux,uz);ux/=norm;uz/=norm;
 const tx=Math.abs(ux)>1e-6?f.halfX/Math.abs(ux):Infinity,tz=Math.abs(uz)>1e-6?f.halfZ/Math.abs(uz):Infinity;
 const d=Math.min(tx,tz)+XZ_STEP;
 const out=new THREE.Vector3(obstacle.x+(ux*d)*f.c+(uz*d)*f.s,point.y,obstacle.z-(ux*d)*f.s+(uz*d)*f.c);
 return out;
}

function searchGridRoute(start,end,obstacles,endpointIds,margin,from,to){
 const feet=obstacles.map(o=>inflatedFootprint(o,margin));
 const isBlocked=(x,z)=>feet.some(f=>insideFootprint(x,z,f));
 const boundsFor=range=>({minX:Math.floor((Math.min(from.x,to.x)-range)/XZ_STEP),maxX:Math.ceil((Math.max(from.x,to.x)+range)/XZ_STEP),minZ:Math.floor((Math.min(from.z,to.z)-range)/XZ_STEP),maxZ:Math.ceil((Math.max(from.z,to.z)+range)/XZ_STEP)});
 for(const range of [1.15,2.3,4.6]){
  const bounds=boundsFor(range),key=(x,z)=>`${x},${z}`,node=(x,z)=>({x,z,wx:x*XZ_STEP,wz:z*XZ_STEP});
  const sx=Math.round(from.x/XZ_STEP),sz=Math.round(from.z/XZ_STEP),ex=Math.round(to.x/XZ_STEP),ez=Math.round(to.z/XZ_STEP);
  const nearestFree=(x,z)=>{if(!isBlocked(x*XZ_STEP,z*XZ_STEP))return{x,z};for(let r=1;r<12;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;const nx=x+dx,nz=z+dz;if(nx>=bounds.minX&&nx<=bounds.maxX&&nz>=bounds.minZ&&nz<=bounds.maxZ&&!isBlocked(nx*XZ_STEP,nz*XZ_STEP))return{x:nx,z:nz};}return{x,z};};
  const s0=nearestFree(sx,sz),e0=nearestFree(ex,ez),sk=key(s0.x,s0.z),ek=key(e0.x,e0.z);
  const open=[{...s0,g:0,f:Math.hypot(s0.x-e0.x,s0.z-e0.z)}],gScore=new Map([[sk,0]]),came=new Map(),closed=new Set();
  let found=false,iterations=0;
  while(open.length&&iterations++<45000){open.sort((a,b)=>a.f-b.f);const cur=open.shift(),ck=key(cur.x,cur.z);if(closed.has(ck))continue;if(ck===ek){found=true;break;}closed.add(ck);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const nx=cur.x+dx,nz=cur.z+dz;if(nx<bounds.minX||nx>bounds.maxX||nz<bounds.minZ||nz>bounds.maxZ)continue;const p={x:cur.wx,z:cur.wz},q={x:nx*XZ_STEP,z:nz*XZ_STEP};if(isBlocked(q.x,q.z)||feet.some(f=>segmentHitsFootprint(p,q,f)))continue;const nk=key(nx,nz),ng=cur.g+Math.hypot(dx,dz);if(ng>=(gScore.get(nk)??Infinity))continue;came.set(nk,ck);gScore.set(nk,ng);open.push({x:nx,z:nz,wx:q.x,wz:q.z,g:ng,f:ng+Math.hypot(nx-e0.x,nz-e0.z)});}
  }
  if(!found){continue;}
  const path=[];let k=ek;while(k){const [x,z]=k.split(',').map(Number);path.push(node(x,z));if(k===sk)break;k=came.get(k);}path.reverse();
  // Reduce A*'s small steps to a visibility route before smoothing.
  const compressed=[];for(const p of path){compressed.push(p);while(compressed.length>=3){const a=compressed.at(-3),b=compressed.at(-2),c=compressed.at(-1),ab=[Math.sign(b.x-a.x),Math.sign(b.z-a.z)],bc=[Math.sign(c.x-b.x),Math.sign(c.z-b.z)];if(ab[0]===bc[0]&&ab[1]===bc[1])compressed.splice(compressed.length-2,1);else break;}}
  const route=[start,from,...compressed.slice(1,-1).map(p=>new THREE.Vector3(p.wx,start.y,p.wz)),to,end];
  const dedup=route.filter((p,i)=>i===0||p.distanceTo(route[i-1])>XZ_STEP*.25);
  let safe=true;for(let i=1;i<dedup.length&&safe;i++)for(const f of feet){const startEscape=i===1&&f.o.id===endpointIds[0]&&dedup[i-1].distanceTo(start)<1e-6&&dedup[i].distanceTo(from)<1e-6,endEscape=i===dedup.length-1&&f.o.id===endpointIds[1]&&dedup[i-1].distanceTo(to)<1e-6&&dedup[i].distanceTo(end)<1e-6;if(startEscape||endEscape)continue;if(segmentHitsFootprint({x:dedup[i-1].x,z:dedup[i-1].z},{x:dedup[i].x,z:dedup[i].z},f)){safe=false;break;}}
  if(safe){dedup.endpointAllowances=[dedup.length>1?dedup[0].distanceTo(dedup[1])+.003:0,dedup.length>1?dedup.at(-1).distanceTo(dedup.at(-2))+.003:0];return dedup;}
 }
 return null;
}

export function gridRoute(start,end,obstacles,endpointIds,margin,endpointMargin=margin){
 const startObstacle=obstacles.find(o=>o.id===endpointIds[0]),endObstacle=obstacles.find(o=>o.id===endpointIds[1]);
 const candidates=(point,obstacle,toward)=>{
  const values=[];if(!obstacle)return[point.clone()];
  values.push(escapeEndpoint(point,obstacle,endpointMargin,toward));
  values.push(escapeEndpoint(point,obstacle,endpointMargin,toward,true));
  const dx=toward.x-point.x,dz=toward.z-point.z,angle=Math.atan2(dz,dx);
  for(const offset of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI,3*Math.PI/4,-3*Math.PI/4])values.push(escapeEndpoint(point,obstacle,endpointMargin,{x:obstacle.x+Math.cos(angle+offset),z:obstacle.z+Math.sin(angle+offset)}));
  return values.filter((p,i)=>values.findIndex(q=>p.distanceTo(q)<.008)===i);
 };
 const starts=candidates(start,startObstacle,end),ends=candidates(end,endObstacle,start);
 for(let i=0;i<starts.length;i++)for(let j=0;j<ends.length;j++){
  // Prefer the shortest escape pair before trying alternate sides around tightly packed parts.
  if(i+j>0&&(i>2||j>2))continue;
  const route=searchGridRoute(start,end,obstacles,endpointIds,margin,starts[i],ends[j]);if(route)return route;
 }
 for(let i=0;i<starts.length;i++)for(let j=0;j<ends.length;j++){
  if(i<=2&&j<=2)continue;
  const route=searchGridRoute(start,end,obstacles,endpointIds,margin,starts[i],ends[j]);if(route)return route;
 }
 return null;
}

function roundedPath(points,radius){
 if(points.length<3)return new THREE.LineCurve3(points[0],points.at(-1));
 const path=new THREE.CurvePath();let cursor=points[0].clone();
 for(let i=1;i<points.length-1;i++){
  const prev=points[i-1],corner=points[i],next=points[i+1],inDir=corner.clone().sub(prev),outDir=next.clone().sub(corner),inLen=inDir.length(),outLen=outDir.length();
  if(inLen<1e-6||outLen<1e-6)continue;inDir.normalize();outDir.normalize();
  const r=Math.min(radius,inLen*.34,outLen*.34);if(r<.002){if(cursor.distanceTo(corner)>.001)path.add(new THREE.LineCurve3(cursor.clone(),corner.clone()));cursor=corner.clone();continue;}
  const entry=corner.clone().addScaledVector(inDir,-r),exit=corner.clone().addScaledVector(outDir,r);
  if(cursor.distanceTo(entry)>.001)path.add(new THREE.LineCurve3(cursor.clone(),entry.clone()));
  path.add(new THREE.QuadraticBezierCurve3(entry,corner.clone(),exit));cursor=exit;
 }
 const end=points.at(-1);if(cursor.distanceTo(end)>.001)path.add(new THREE.LineCurve3(cursor,end.clone()));
 return path.curves.length?path:new THREE.LineCurve3(points[0],end);
}

const pointSegmentDistance=(p,a,b)=>{const v=b.clone().sub(a),d=v.lengthSq(),t=d?clamp(p.clone().sub(a).dot(v)/d,0,1):0;return p.distanceTo(a.addScaledVector(v,t));};
export function inspectWireCurve(curve,obstacles=[],endpointIds=[],surfaceY=.08,wireRadius=.02,clearance=.035,{samples=640,terminalRadius=.08,crossingPaths=[]}={}){
 if(!curve)return{safe:false,collisions:[{kind:'route-unavailable'}],samples:0};
 const feet=obstacles.map(o=>inflatedFootprint(o,wireRadius+clearance));
 const collisions=[];let previous=curve.getPoint(0);
 for(let i=1;i<=samples;i++){
  const t=i/samples,p=curve.getPoint(t),start=curve.getPoint(0),end=curve.getPoint(1);
  // Endpoint egress is defined in the workbench plane. Using 3D distance here
  // makes a cable's intentional vertical crossing lift look like it has left
  // the terminal component, so the endpoint collider rejects its own lead.
  const startNear=Math.hypot(p.x-start.x,p.z-start.z)<=Math.max(terminalRadius,curve.endpointAllowances?.[0]||0),endNear=Math.hypot(p.x-end.x,p.z-end.z)<=Math.max(terminalRadius,curve.endpointAllowances?.[1]||0);
  if(p.y<surfaceY+wireRadius+clearance-1e-7&&!startNear&&!endNear)collisions.push({kind:'pad',t,from:previous.toArray(),to:p.toArray()});
  for(const f of feet){const endpointNear=(f.o.id===endpointIds[0]&&startNear)||(f.o.id===endpointIds[1]&&endNear);if(endpointNear)continue;if(segmentHitsFootprint({x:previous.x,z:previous.z},{x:p.x,z:p.z},f))collisions.push({kind:'part',id:f.o.id,t,from:previous.toArray(),to:p.toArray()});}
  if(!startNear&&!endNear)for(const path of crossingPaths){let nearest=Infinity;for(let j=1;j<path.length;j++)nearest=Math.min(nearest,pointSegmentDistance(p,vec(path[j-1]),vec(path[j])));if(nearest<wireRadius*2+clearance)collisions.push({kind:'wire-crossing',t,distance:nearest});}
  previous=p;
 }
 return{safe:collisions.length===0,collisions,samples};
}

class RoutedCurve extends THREE.Curve{
 constructor(base,{start,end,surfaceY,rise,laneOffset,crossingPaths=[],endpointAllowances=[],crossingClearance=.22,crossingZone=.22}){super();Object.assign(this,{base,start,end,surfaceY,rise,laneOffset,crossingPaths:crossingPaths.map(path=>path.map(vec)),endpointAllowances:[...endpointAllowances],crossingClearance,crossingZone});}
 getPoint(t,target=new THREE.Vector3()){
  if(t<=0)return target.copy(this.start);if(t>=1)return target.copy(this.end);
  this.base.getPoint(t,target);const slack=Math.sin(Math.PI*t)**2;
  target.y+=this.rise*slack;
  // Use a small cable-envelope clearance when two leads cross in plan view.
  let crossingLift=0;
  for(const path of this.crossingPaths){let nearest=Infinity,otherY=0;for(let i=1;i<path.length;i++){const p=vec(path[i-1]),q=vec(path[i]),dx=q.x-p.x,dz=q.z-p.z,den=dx*dx+dz*dz,u=den?clamp(((target.x-p.x)*dx+(target.z-p.z)*dz)/den,0,1):0,x=p.x+u*dx,z=p.z+u*dz,d=Math.hypot(target.x-x,target.z-z);if(d<nearest){nearest=d;otherY=p.y+(q.y-p.y)*u;}}
   if(nearest<this.crossingZone&&t>0&&t<1){const rampStart=Math.min(this.crossingZone*.65,this.crossingClearance*1.2),weight=1-smooth(rampStart,this.crossingZone,nearest);crossingLift=Math.max(crossingLift,Math.max(0,otherY+this.crossingClearance-target.y)*weight);}}
  target.y+=crossingLift*smooth(0,.025,t)*(1-smooth(.975,1,t));
  return target;
 }
}

export function createWireCurve(points,{style='control',straight=false,singleConnection=false,laneIndex=0,obstacles=[],endpointIds=[],surfaceY=.08,clearance=.035,wireRadius,crossingPaths=[],crossingClearance=.22,crossingZone=.22,routePadding=.04,allowWireCrossings=false}={}){
 const a=vec(points?.[0]||[0,0,0]),b=vec(points?.at(-1)||points?.[0]||[0,0,0]),distance=a.distanceTo(b);
 if(straight||singleConnection||distance<1e-8)return new THREE.LineCurve3(a,b);
 const spec=WIRE_STYLES[style]||WIRE_STYLES.control,radius=wireRadius??Math.max(.018,spec.width/WIRE_PIXELS_PER_UNIT/2),lane=Number(laneIndex)||0;
 const route=gridRoute(a,b,obstacles,endpointIds,radius+clearance+Math.max(0,routePadding),radius+clearance);
 if(!route)return null;
 const rounded=roundedPath(route,Math.min(.09,Math.max(.025,distance*.045)));
 const direction=route.at(-1).clone().sub(route[0]),side=new THREE.Vector3(-direction.z,0,direction.x).normalize();
 // A small, varying slack follows loose jumper wires; obstacles are avoided by the sampled route itself.
 const slack=clamp(.018+distance*.018+(lane%3)*.006,.02,.11),shift=(lane-1)*.012;
 class LiftedRoute extends THREE.Curve{getPoint(t,target=new THREE.Vector3()){rounded.getPoint(t,target);const s=Math.sin(Math.PI*t)**2,interior=smooth(0,.065,t)*(1-smooth(.935,1,t)),baseY=target.y;target.addScaledVector(side,shift*s);target.y=Math.max(baseY+slack*s,surfaceY+radius+clearance)*interior+baseY*(1-interior);return target;}}
 let base=new LiftedRoute();
 // If rounding or slack would graze an obstacle, progressively tighten the corners; final fallback is the tested route.
 let chosen=null;
 const candidates=[.05,.025,0].map(r=>{const c=roundedPath(route,r);return new (class extends THREE.Curve{getPoint(t,target=new THREE.Vector3()){c.getPoint(t,target);const s=Math.sin(Math.PI*t)**2,interior=smooth(0,.065,t)*(1-smooth(.935,1,t)),baseY=target.y;target.addScaledVector(side,shift*s);target.y=Math.max(baseY+slack*s,surfaceY+radius+clearance)*interior+baseY*(1-interior);return target;}})()});
 for(const c of candidates){const routed=new RoutedCurve(c,{start:a,end:b,surfaceY,rise:0,laneOffset:shift,crossingPaths,endpointAllowances:route.endpointAllowances,crossingClearance,crossingZone}),check=inspectWireCurve(routed,obstacles,endpointIds,surfaceY,radius,clearance,{crossingPaths:allowWireCrossings?[]:crossingPaths});if(check.safe){chosen=routed;break;}}
 return chosen;
}
