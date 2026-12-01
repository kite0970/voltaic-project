import React from 'react';import {RoundedBox,Text} from '@react-three/drei';
import {trashZone} from './workspace-config.js';
export function TrashBin({height,api}){return <group position={[trashZone.x,-height/.32,trashZone.z]} userData={{xrAction:{kind:'command',run:()=>api.current.removeSelected()}}} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();api.current.removeSelected()}}>
 <RoundedBox args={[1.05,1.85,.90]} position={[0,.925,0]} radius={.055}><meshStandardMaterial color="#e5e8e1" roughness={.7}/></RoundedBox>
 {[-.36,0,.36].map(x=><RoundedBox key={x} args={[.025,1.45,.025]} position={[x,.9,.458]} radius={.008}><meshStandardMaterial color="#ccd2ca" roughness={.7}/></RoundedBox>)}
 <RoundedBox args={[1.16,.12,1.01]} position={[0,1.88,0]} radius={.045}><meshStandardMaterial color="#f0f1e9"/></RoundedBox>
 <group position={[0,1.99,-.09]} rotation={[-.12,0,0]}><RoundedBox args={[1.07,.14,.85]} radius={.07}><meshStandardMaterial color="#293f51" roughness={.5}/></RoundedBox><RoundedBox args={[.68,.018,.24]} position={[0,.078,.10]} radius={.025}><meshStandardMaterial color="#142734"/></RoundedBox></group>
 <Text position={[0,1.17,.47]} fontSize={.13} color="#486375" raycast={()=>null}>부품 폐기</Text><Text position={[0,2.27,0]} fontSize={.10} maxWidth={1.4} textAlign="center" color="#486375" raycast={()=>null}>부품을 놓거나 선택 후 클릭</Text>
 </group>}
