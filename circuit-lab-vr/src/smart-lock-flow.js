import {linearSolve} from './circuit-graph.js';
export const lockErrorColor='#a855f7';
// Route the DC equivalent-load currents through the user's actual wire graph.
// Digital protocol pins have no modeled DC load; they receive no invented flow.
export function lockWireCurrents(data,result,enabled){
 const injection=new Map(),add=(pin,i)=>injection.set(pin,(injection.get(pin)||0)+i);
 if(!enabled)return data.wires.map(()=>0);
 const current=id=>Math.abs(result.values[id]?.i||0);
 add('power:5V',result.current);add('power:GND',-result.current);
 add('board:5V',-result.current+current('lcd')+current('servo'));add('board:GND',current('board'));
 for(const[id,input,output]of [['rfid','3V3','3V3'],['lcd','VCC','5V'],['servo','VCC','5V']]){
  const i=current(id);add(id+':'+input,-i);add(id+':GND',i);
  if(output==='3V3')add('board:3V3',i);
 }
 for(const[id,rid,pin]of [['red','rRed','D8'],['green','rGreen','D7']]){
  const i=current(id);add('board:'+pin,i);add(rid+':1',-i);add(rid+':2',i);add(id+':A',-i);add(id+':K',i);
 }
 const buzz=current('buzzer');add('board:A0',buzz);add('buzzer:POS',-buzz);add('buzzer:GND',buzz);
 const adjacency=new Map();for(const[a,b]of data.wires){if(!adjacency.has(a))adjacency.set(a,[]);if(!adjacency.has(b))adjacency.set(b,[]);adjacency.get(a).push(b);adjacency.get(b).push(a)}
 const seen=new Set(),potential=new Map();
 for(const start of adjacency.keys()){
  if(seen.has(start))continue;const group=[start];seen.add(start);
  for(let k=0;k<group.length;k++)for(const t of adjacency.get(group[k]))if(!seen.has(t)){seen.add(t);group.push(t)}
  const unknown=group.slice(1),index=new Map(unknown.map((t,i)=>[t,i])),matrix=unknown.map(()=>unknown.map(()=>0));
  for(const t of unknown){const i=index.get(t);for(const neighbor of adjacency.get(t)){matrix[i][i]++;const j=index.get(neighbor);if(j!==undefined)matrix[i][j]--}}
  const solution=linearSolve(matrix,unknown.map(t=>injection.get(t)||0));potential.set(start,0);unknown.forEach((t,i)=>potential.set(t,solution[i]));
 }
 return data.wires.map(([a,b])=>{const i=(potential.get(a)||0)-(potential.get(b)||0);return Math.abs(i)<1e-7?0:i});
}
