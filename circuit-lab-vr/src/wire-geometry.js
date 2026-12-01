import * as THREE from 'three';

// Cable routing uses world-space metres. Stroke widths remain screen pixels.
export const WIRE_PIXELS_PER_UNIT = 100;
export const WIRE_STYLES = {
 acL1:{color:'#8B4513',width:4.2},acL2:{color:'#1E293B',width:4.2},acL3:{color:'#94A3B8',width:4.2},acN:{color:'#2563EB',width:4.2},
 dcPositive:{color:'#EF4444',width:4.2},dcNegative:{color:'#1E293B',width:4.2},
 pe:{color:'#16A34A',stripe:'#FACC15',width:3.0},fe:{color:'#EC4899',width:2.2},control:{color:'#EAB308',width:2.2},signal:{color:'#10B981',width:2.2}
};

// Bounds are only used for a gentle sideways detour; cables never jump over a part.
export function wireObstacle(position,size,rotation=0){
 return {x:position[0],y:position[1],z:position[2],width:size[0],height:size[1],depth:size[2],rotation};
}
const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
class NaturalCableCurve extends THREE.Curve{
 constructor(a,b,side,forward,{sag,bow,laneOffset,obstacles}){super();Object.assign(this,{a,b,side,forward,sag,bow,laneOffset,obstacles});}
 getPoint(t,target=new THREE.Vector3()){
  const slack=Math.sin(Math.PI*t)**2;
  target.copy(this.a).lerp(this.b,t);
  let offset=(this.bow+this.laneOffset)*slack;
  for(const o of this.obstacles){
   const rot=o.rotation||0,c=Math.cos(rot),s=Math.sin(rot),ux=new THREE.Vector3(c,0,-s),uz=new THREE.Vector3(s,0,c),center=new THREE.Vector3(o.x,0,o.z);
   const relative=center.sub(this.a.clone().setY(0)),along=relative.dot(this.forward),length=this.a.distanceTo(this.b);
   if(length<1e-7)continue;
   const centerT=along/length;
   const alongRadius=Math.abs(this.forward.dot(ux))*(o.width||.7)/2+Math.abs(this.forward.dot(uz))*(o.depth||.5)/2;
   const sideRadius=Math.abs(this.side.dot(ux))*(o.width||.7)/2+Math.abs(this.side.dot(uz))*(o.depth||.5)/2;
   const margin=.065,span=(alongRadius+.22)/length;
   if(centerT+span<=0||centerT-span>=1)continue;
   const distance=this.a.clone().lerp(this.b,THREE.MathUtils.clamp(centerT,0,1)).setY(0).sub(center).dot(this.side);
   const signed=distance+offset;
   if(Math.abs(signed)>=sideRadius+margin)continue;
   const direction=Math.abs(signed)>.025?-Math.sign(signed):(this.laneOffset>=0?1:-1);
   const needed=sideRadius+margin-Math.abs(signed);
   const q=(t-(centerT-span))/(2*span);
   const window=smooth(0,.16,q)*(1-smooth(.84,1,q));
   offset+=direction*needed*window;
  }
  target.addScaledVector(this.side,offset);
  target.y-=this.sag*slack;
  return target;
 }
}
export function createWireCurve(points,{style='control',straight=false,singleConnection=false,laneIndex=0,obstacles=[]}={}){
 const a=new THREE.Vector3(...(points[0]||[0,0,0])),b=new THREE.Vector3(...(points.at(-1)||points[0]||[0,0,0])),delta=b.clone().sub(a),distance=delta.length();
 if(straight||singleConnection||distance<1e-8)return new THREE.LineCurve3(a,b);
 const spec=WIRE_STYLES[style]||WIRE_STYLES.control,thick=spec.width===4.2;
 const forward=new THREE.Vector3(delta.x,0,delta.z);if(forward.lengthSq()<1e-8)forward.set(1,0,0);else forward.normalize();
 const side=new THREE.Vector3(-forward.z,0,forward.x);
 const short=distance*WIRE_PIXELS_PER_UNIT<=145,lane=Math.max(0,Number(laneIndex)||0),laneOffset=(lane-1)*.028;
 // A restrained sweep keeps neighboring leads legible without making a hard U-turn.
 const bow=thick?(short?.075:.035):Math.min(.085,.025+distance*.018);
 // Flexible patch leads hang lower; thick conductors keep a small, rounded service loop.
 const sag=thick?Math.min(.11,.035+distance*.035):Math.min(.28,.075+distance*.085);
 return new NaturalCableCurve(a,b,side,forward,{sag,bow,laneOffset,obstacles});
}
