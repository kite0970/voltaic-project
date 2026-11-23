import{terminalSpecs}from'./model-config.js';
import{createNets}from'./circuit-graph.js';
const circle=(r,cx=0,cy=0)=>Array.from({length:33},(_,i)=>[cx+Math.cos(i*Math.PI/16)*r,cy+Math.sin(i*Math.PI/16)*r]);
export function symbolPaths(type){const leads=[[[-55,0],[-30,0]],[[30,0],[55,0]]];let shape=[];
 if(type==='battery')shape=[[[-8,-24],[-8,24]],[[8,-13],[8,13]],[[-30,0],[-8,0]],[[8,0],[30,0]]];
 else if(type==='potentiometer')shape=[[[-55,0],[-20,0],[-20,-25]],[[-20,-25],[-27,-19],[-13,-13],[-27,-7],[-13,-1],[-27,5],[-13,11],[-27,17],[-20,25]],[[-20,25],[0,25],[0,30]],[[55,0],[-12,0]],[[-12,0],[-5,-5]],[[-12,0],[-5,5]]];
 else if(['resistor'].includes(type)){shape=[[[-30,0],[-24,-9],[-15,9],[-6,-9],[3,9],[12,-9],[21,9],[30,0]]];if(type==='potentiometer')shape.push([[-10,-25],[14,22]],[[14,22],[4,17]],[[14,22],[15,11]]);}
 else if(['led','diode'].includes(type)){shape=[[[-22,-17],[-22,17],[12,0],[-22,-17]],[[15,-20],[15,20]],[[-30,0],[-22,0]],[[15,0],[30,0]]];if(type==='led')shape.push([[0,-24],[18,-40]],[[18,-40],[9,-37]],[[18,-40],[15,-31]],[[15,-14],[33,-30]],[[33,-30],[24,-27]],[[33,-30],[30,-21]]);}
 else if(['relay','timer'].includes(type)){shape=[[[-65,-18],[-30,-18]],[[-65,18],[-30,18]],[[-42,-18],[-18,-18],[-18,18],[-42,18],[-42,-18]]];if(type==='relay')shape.push([[65,-18],[30,-18]],[[65,18],[30,18]],[[30,-18],[43,10]],[[30,18],[34,18]]);else for(const y of[-45,9])shape.push([[65,y],[30,y]],[[65,y+18],[38,y+18]],[[65,y+36],[30,y+36]],[[30,y],[38,y+30]]);shape.push([[-12,0],[-6,0]],[[0,0],[6,0]],[[12,0],[18,0]]);}
 else if(['selectorSwitch','limitSwitch','toggleSwitch'].includes(type))shape=[[[-60,0],[-15,0]],[[-15,0],[30,-25]],[[30,-30],[60,-30]],[[30,30],[60,30]]];
 else if(['voltmeter','ammeter'].includes(type))shape=[circle(22)];
 else if(['lamp','pilotLamp'].includes(type))shape=[circle(22),[[-15,-15],[15,15]],[[-15,15],[15,-15]]];
 else if(['pushButton','tactile'].includes(type))shape=[[[-30,0],[-18,0]],[[18,0],[30,0]],[[-20,-9],[20,-9]],[[0,-9],[0,-24]],[[-10,-24],[10,-24]]];
 else if(type==='switch')shape=[[[-30,0],[-21,0]],[[-21,0],[20,-20]],[[22,0],[30,0]],circle(3,-22),circle(3,22)];
 else if(type==='motor')shape=[circle(24),[[-30,0],[-24,0]],[[24,0],[30,0]]];
 else if(type==='buzzer')shape=[circle(23),[[8,-14],[8,14]],[[-15,-9],[-5,-9],[8,-17],[8,17],[-5,9],[-15,9],[-15,-9]],[[29,-22],[36,-11],[38,0],[36,11],[29,22]]];
 else shape=[[[-30,-18],[30,-18],[30,18],[-30,18],[-30,-18]]];return[...leads,...shape];}
export const symbolPrefix={battery:'B',resistor:'R',potentiometer:'VR',led:'D',switch:'S',motor:'M',buzzer:'BZ',diode:'D',relay:'K',timer:'T',lamp:'HL',pilotLamp:'HL',pushButton:'SB',tactile:'SB',selectorSwitch:'SA',toggleSwitch:'SA',limitSwitch:'SQ',voltmeter:'V',ammeter:'A',fuse:'F',fuseHolder:'F',breaker:'Q'};
export function buildSchematic(lesson,variant='series'){
 const counts={},parts=lesson.roles.map((p,i)=>({...p,x:145+(i%3)*275,y:170+Math.floor(i/3)*190,ref:(symbolPrefix[p.type]||'X')+(counts[symbolPrefix[p.type]||'X']=(counts[symbolPrefix[p.type]||'X']||0)+1)}));
 const terminals=Object.fromEntries(parts.flatMap(p=>terminalSpecs(p).map((_,i)=>{const[x,y]=schematicPin(p,i);return[p.id+':'+i,[p.x+x,p.y+y]]}))),wires=lesson.variants?.[variant]||lesson.wires,nets=createNets(parts,wires),names=new Map();
 for(const t of nets.terminals){const root=nets.root(t);if(!names.has(root))names.set(root,'N'+(names.size+1));}
 return{width:840,height:Math.max(350,Math.ceil(parts.length/3)*190+90),parts,terminals,wires:wires.map(([a,b],i)=>({a,b,node:names.get(nets.root(a)),points:[terminals[a],[terminals[a][0],48+i*13],[terminals[b][0],48+i*13],terminals[b]]})),node:t=>names.get(nets.root(t))};
}

export function schematicPin(p,i){const count=terminalSpecs(p).length;if(count<=2)return[i?55:-55,0];if(p.type==='potentiometer')return[[-55,0],[55,0],[0,30]][i];if(p.type==='relay')return[[-65,-18],[-65,18],[65,-18],[65,18]][i];if(p.type==='timer')return i<2?[-65,-18+i*36]:[65,-45+(i-2)*18];return[i===0?-60:60,i===0?0:-30+(i-1)*60/Math.max(1,count-2)];}
