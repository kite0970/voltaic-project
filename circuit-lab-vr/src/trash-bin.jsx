import React from 'react';import {RoundedBox,Text} from '@react-three/drei';
import {trashZone} from './workspace-config.js';
import {VRPropModel} from './vr-props.jsx';
export function TrashBin({height,api}){return <group position={[trashZone.x,-height/.32,trashZone.z]} userData={{xrAction:{kind:'command',run:()=>api.current.removeSelected()}}} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();api.current.removeSelected()}}>
 <VRPropModel file="vr_trash_bin" scale={.003125}/>
 <mesh position={[0,.95,0]}><boxGeometry args={[1.16,1.91,1.10]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/></mesh>
 <Text position={[0,1.17,.58]} fontSize={.13} color="#486375" raycast={()=>null}>부품 폐기</Text><Text position={[0,2.10,0]} fontSize={.10} maxWidth={1.4} textAlign="center" color="#486375" raycast={()=>null}>부품을 놓거나 선택 후 클릭</Text>
 </group>}
