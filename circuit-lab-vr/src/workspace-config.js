export const worktop={width:9,depth:4.6,usableHalfWidth:4.35,usableHalfDepth:2.05};
// Fixed room coordinates for the two existing workbenches. The basic setup
// uses the small right bench; product work stays on the large left bench.
export const tableLayouts=Object.freeze({
 practice:Object.freeze({width:9,depth:4.6,usableHalfWidth:4.35,usableHalfDepth:2.05,boardWidth:8.35,boardDepth:3.20,boardColumns:[1,30],supply:[0,.12,-1.8],meter:[2.35,.12,-1.5],redProbe:[1.85,.12,.7],blackProbe:[2.4,.12,.7]}),
 basic:Object.freeze({width:3.15,depth:4.35,usableHalfWidth:1.49,usableHalfDepth:2.05,boardWidth:2.50,boardDepth:2.10,boardColumns:[8,23],supply:[-6.875,.12,-1.8],meter:[.46875,.12,-1.5],redProbe:[-1.09375,.12,.7],blackProbe:[.625,.12,.7]}),
});
export function tableLayout(activeTable='practice'){return tableLayouts[activeTable==='basic'?'basic':'practice']}
export const tableAnchors=Object.freeze({practice:Object.freeze({x:0,z:-1.25}),basic:Object.freeze({x:2.2,z:-1.25})});
export function tableAnchor(activeTable='practice'){return tableAnchors[activeTable==='basic'?'basic':'practice']}
export const guideDisplayPosition=Object.freeze([0,2.58,-3.25]);
export function guideTabletPosition(activeTable='practice'){
 const monitorWidth=5.44,tabletWidth=2.12,gap=.24,side=activeTable==='basic'?1:-1;
 return [side*((monitorWidth+tabletWidth)/2+gap),2.74,-3.25];
}
export function clampPartToWorktop(position,size,activeTable='practice'){
 const l=tableLayout(activeTable),halfX=(size?.[0]||.5)/2,halfZ=(size?.[2]||.5)/2;
 return [Math.max(-l.usableHalfWidth+halfX,Math.min(l.usableHalfWidth-halfX,position[0])),position[1],Math.max(-l.usableHalfDepth+halfZ,Math.min(l.usableHalfDepth-halfZ,position[2]))];
}
export const trashZone={x:-5.25,z:1.4,halfWidth:.65,halfDepth:.625};
export function workspaceDropZone(p){const[x,,z]=p.pos;if(Math.abs(x-trashZone.x)<=trashZone.halfWidth&&Math.abs(z-trashZone.z)<=trashZone.halfDepth)return'trash';if(x<-6.2&&z>=-3&&z<=.5)return'return';return null;}
export function discardLockModule(data,id){return{...data,modules:data.modules.filter(m=>m.id!==id),wires:data.wires.filter(w=>!w.some(t=>t.split(':')[0]===id)),selected:data.selected===id?null:data.selected,pending:data.pending?.startsWith(id+':')?null:data.pending,notice:'부품과 연결된 전선을 쓰레기통에 버렸습니다.'};}
