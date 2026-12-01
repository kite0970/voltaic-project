export const worktop={width:9,depth:4.6,usableHalfWidth:4.35,usableHalfDepth:2.05};
export const trashZone={x:-5.25,z:1.4,halfWidth:.65,halfDepth:.625};
export function workspaceDropZone(p){const[x,,z]=p.pos;if(Math.abs(x-trashZone.x)<=trashZone.halfWidth&&Math.abs(z-trashZone.z)<=trashZone.halfDepth)return'trash';if(x<-6.2&&z>=-3&&z<=.5)return'return';return null;}
export function discardLockModule(data,id){return{...data,modules:data.modules.filter(m=>m.id!==id),wires:data.wires.filter(w=>!w.some(t=>t.split(':')[0]===id)),selected:data.selected===id?null:data.selected,pending:data.pending?.startsWith(id+':')?null:data.pending,notice:'부품과 연결된 전선을 쓰레기통에 버렸습니다.'};}
