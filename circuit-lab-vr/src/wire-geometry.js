import * as THREE from 'three';

// Routing distances use a stable drafting scale, independent of camera zoom.
export const WIRE_PIXELS_PER_UNIT = 100;
export const WIRE_STYLES = {
 acL1:{color:'#8B4513',width:4.2},acL2:{color:'#1E293B',width:4.2},acL3:{color:'#94A3B8',width:4.2},acN:{color:'#2563EB',width:4.2},
 dcPositive:{color:'#EF4444',width:4.2},dcNegative:{color:'#1E293B',width:4.2},
 pe:{color:'#16A34A',stripe:'#FACC15',width:3.0},fe:{color:'#EC4899',width:2.2},control:{color:'#EAB308',width:2.2},signal:{color:'#10B981',width:2.2}
};
// Conservative rotated model bounds, separate from the electrical graph.
export function wireObstacle(position,size,rotation=0){
 return {x:position[0],y:position[1],z:position[2],width:size[0],height:size[1],depth:size[2],rotation};
}
export function supportHeight(p,o){
 const dx=p.x-o.x,dz=p.z-o.z,c=Math.cos(o.rotation||0),s=Math.sin(o.rotation||0);
 const x=dx*c-dz*s,z=dx*s+dz*c;
 const clearance=.065,shoulder=.24;
 const outside=o.width!==undefined?Math.max(Math.abs(x)-o.width/2-clearance,Math.abs(z)-o.depth/2-clearance):Math.hypot(dx,dz)-(o.radius||.34)-clearance;
 if(outside>=shoulder)return p.y;
 const t=Math.max(0,outside)/shoulder,weight=1-t*t*(3-2*t);
 return p.y+Math.max(0,o.y+o.height+clearance-p.y)*weight;
}
class SupportedWireCurve extends THREE.Curve{
 constructor(base,obstacles){super();this.base=base;this.obstacles=obstacles;}
 getPoint(t,target=new THREE.Vector3()){
  this.base.getPoint(t,target);
  if(t<=0||t>=1)return target;
  // Evaluate support on the rendered curve itself, not only control points.
  // This prevents Catmull-Rom interpolation from dipping through a housing.
  const original=target.clone();
  for(const obstacle of this.obstacles)target.y=Math.max(target.y,supportHeight(original,obstacle));
  return target;
 }
}
export function createWireCurve(points,{style='control',straight=false,singleConnection=false,laneIndex=0,obstacles=[]}={}) {
 const a=new THREE.Vector3(...(points[0]||[0,0,0])),b=new THREE.Vector3(...(points.at(-1)||points[0]||[0,0,0]));
 const distance=a.distanceTo(b);
 if(straight||singleConnection||distance<1e-8)return new THREE.LineCurve3(a,b);
 const spec=WIRE_STYLES[style]||WIRE_STYLES.control,thick=spec.width===4.2;
 const delta=b.clone().sub(a),side=new THREE.Vector3(-delta.z,0,delta.x);
 if(side.lengthSq()<1e-8)side.set(1,0,0);else side.normalize();
 const lane=Math.max(0,Number(laneIndex)||0),short=distance*WIRE_PIXELS_PER_UNIT<=145;
 const bend=thick?(short?Math.max(.46,distance*.65):.45+distance*.18+lane*.16):.12+distance*.10+lane*.035;
 const sag=thick?.035:Math.min(.65,.10+distance*.20);
 const route=[];
 for(let i=0;i<=32;i++){
  const t=i/32,ease=Math.sin(Math.PI*t),p=a.clone().lerp(b,t);
  // One outward arc: no alternating offsets or zigzag control points.
  p.addScaledVector(side,bend*ease);p.y-=sag*ease;
  if(i>0&&i<32){
   p.y=Math.max(.035,p.y);
  }
  route.push(p);
 }
 return new SupportedWireCurve(new THREE.CatmullRomCurve3(route,false,'centripetal'),obstacles);
}
