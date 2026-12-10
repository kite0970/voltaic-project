import{createNets}from'./circuit-graph.js';
import{terminalSpecs,terminalLocal,terminalIds}from'./model-config.js';
const terminalPosition=(p,i)=>{const [x,y,z]=terminalLocal(p,i),r=p.rotation||0;return{x:p.pos[0]+x*Math.cos(r)+z*Math.sin(r),z:p.pos[2]-x*Math.sin(r)+z*Math.cos(r)}};
export const breadboardHoles=[];
const letters='abcdefghij',rows=[-.85,-.70,-.55,-.40,-.25,.25,.40,.55,.70,.85];
for(let col=1;col<=30;col++){
 const x=(col-15.5)*.15;
 for(let row=0;row<10;row++)breadboardHoles.push({id:`bb-${letters[row]}-${col}:0`,x,y:.065,z:rows[row]+.35,label:letters[row]+col,node:`${row<5?'ae':'fj'}-${col}`});
 for(const[side,z]of[['top',-1.1],['bottom',1.8]])for(const[rail,dz]of[['plus',-.08],['minus',.08]])breadboardHoles.push({id:`bb-${side}-${rail}-${col}:0`,x,y:.065,z:z+dz,label:side+' '+(rail==='plus'?'+':'−')+col,node:`${side}-${rail}-${col<=15?'L':'R'}`,rail});
}
export const breadboardMap=Object.fromEntries(breadboardHoles.map(h=>[h.id,h]));
export function breadboardHolesForTable(activeTable='practice'){
 if(activeTable!=='basic')return breadboardHoles;
 return breadboardHoles.filter(h=>{const match=h.id.match(/-(\d+):/);return match&&Number(match[1])>=8&&Number(match[1])<=23});
}
export const isBreadboardTerminal=id=>!!breadboardMap[id];
export function nearestBreadboardHole(point,limit=.095,holes=breadboardHoles){let best=null,distance=limit;for(const h of holes){const d=Math.hypot(point.x-h.x,point.z-h.z);if(d<distance){distance=d;best={...h,distance}}}return best;}
export function breadboardWires(parts,wires,placements={}){const nets=new Map();for(const h of breadboardHoles){if(!nets.has(h.node))nets.set(h.node,[]);nets.get(h.node).push(h.id)}const usedGroups=new Set([...wires.flat(),...Object.values(placements)].map(t=>breadboardMap[t]?.node).filter(Boolean));const internal=[];for(const [node,list] of nets){if(!usedGroups.has(node))continue;for(let i=1;i<list.length;i++)internal.push([list[0],list[i]]);}for(const[t,hole]of Object.entries(placements))if(breadboardMap[hole]&&parts.some(p=>terminalIds(p).includes(t)))internal.push([t,hole]);return[...wires,...internal];}
export function snapPartToBreadboard(part,placements={},holes=breadboardHoles){if(['battery','generator','supply','pcb','ammeter'].includes(part.type))return null;const pins=terminalSpecs(part);if(pins.length<2||pins.length>4||Math.max(...pins.map(p=>p.position[1]))-Math.min(...pins.map(p=>p.position[1]))>.08)return null;const hits=pins.map((_,i)=>nearestBreadboardHole(terminalPosition(part,i),.095,holes));if(hits.some(h=>!h)||new Set(hits.map(h=>h.id)).size!==hits.length)return null;const occupied=new Set(Object.entries(placements).filter(([t])=>!t.startsWith(part.id+':')).map(([,h])=>h));if(hits.some(h=>occupied.has(h.id)))return{error:'다른 부품이 사용 중인 구멍입니다.'};const dx=hits.reduce((s,h,i)=>s+h.x-terminalPosition(part,i).x,0)/hits.length,dz=hits.reduce((s,h,i)=>s+h.z-terminalPosition(part,i).z,0)/hits.length;return{part:{...part,pos:[part.pos[0]+dx,.12,part.pos[2]+dz]},contacts:Object.fromEntries(hits.map((h,i)=>[part.id+':'+i,h.id])),bypassed:new Set(hits.map(h=>h.node)).size<hits.length};}
export function collapseBreadboardData(data){if(!data.breadboard)return data;const nets=createNets(data.parts,breadboardWires(data.parts,data.wires,data.placements)),groups=new Map();for(const p of data.parts)for(let i=0;i<terminalSpecs(p).length;i++){const t=p.id+':'+i,n=nets.root(t);if(!groups.has(n))groups.set(n,[]);groups.get(n).push(t)}const wires=[];for(const list of groups.values())for(let i=1;i<list.length;i++)wires.push([list[0],list[i]]);return{...data,wires,breadboard:false,placements:{}};}
