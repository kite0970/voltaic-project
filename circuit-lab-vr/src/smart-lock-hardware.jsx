import React,{useRef}from'react';
import{useFrame}from'@react-three/fiber';
import{Text}from'@react-three/drei';
import * as THREE from'three';
const Box=({size,position=[0,0,0],color,...props})=><mesh position={position} castShadow receiveShadow {...props}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.5}/></mesh>;
export function BenchPowerSwitch({api}){const on=api.current.on,p=api.current.result.smartLock.progress,press=()=>api.current.toggleLockPower();return <group position={[0,.50,0]} userData={{xrAction:{kind:'command',run:press}}} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();press()}}><Box size={[.52,.04,.36]} color="#253e4d"/><group rotation={[on?-.20:.20,0,0]}><Box size={[.42,.10,.27]} position={[0,.055,0]} color={on?'#209c73':p.complete?'#bd5354':'#73858c'}/><Text position={[0,.111,0]} rotation={[-Math.PI/2,0,0]} fontSize={.10} color="#ffffff" raycast={()=>null}>{on?'ON':'OFF'}</Text></group><Text position={[0,.23,.02]} fontSize={.12} color="#264e64" raycast={()=>null}>전원 {on?'ON':'OFF'} · 누르기</Text>{!p.complete&&<Text position={[0,.38,0]} fontSize={.075} maxWidth={1.25} textAlign="center" color="#577183" raycast={()=>null}>배선 {p.done}/32 · 완료 후 켜기</Text>}</group>}
export function SmartDoorRig({data,api}){const leaf=useRef(),status=data.doorOpen?'문 열림':(data.doorAngle||0)>2?'문 닫히는 중':data.angle>=80?'잠금 해제':'잠김',release=THREE.MathUtils.clamp(data.angle/90,0,1),act=()=>api.current.lockEvent({type:'door'});useFrame((_,dt)=>{if(leaf.current)leaf.current.rotation.y=THREE.MathUtils.damp(leaf.current.rotation.y,(data.doorAngle||0)*Math.PI/180,18,dt)});return <group>
 <Box size={[1.65,.10,.62]} position={[.79,.06,0]} color="#344b59"/>
 <Box size={[.12,1.95,.16]} position={[.26,1.03,0]} color="#344b59"/><Box size={[.12,1.95,.16]} position={[1.54,1.03,0]} color="#344b59"/><Box size={[1.4,.12,.16]} position={[.90,2.0,0]} color="#344b59"/>
 {[.50,1.55].map(y=><mesh key={y} position={[.34,y,.01]}><cylinderGeometry args={[.065,.065,.20,16]}/><meshStandardMaterial color="#a2adb3" metalness={.75} roughness={.25}/></mesh>)}
 <Box size={[.11,.20,.18]} position={[1.52,1.13,.05]} color="#8399a5"/>
 <group ref={leaf} position={[.35,.20,0]} userData={{xrAction:{kind:'command',run:act}}} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();act()}}>
  <Box size={[1.12,1.72,.075]} position={[.56,.86,0]} color="#b58b63"/><Box size={[.92,1.35,.025]} position={[.56,.91,.047]} color="#c9a47e"/>
  <Box size={[.20,.36,.09]} position={[.98,.94,.11]} color="#263c4d"/><Box size={[.26,.07,.10]} position={[.97+.16*(1-release),.93,.065]} color="#d7dfe0"/>
  <Box size={[.26,.055,.07]} position={[.88,.72,.19]} color="#c6cfd2"/>
  <mesh position={[.98,1.06,.163]}><circleGeometry args={[.035,16]}/><meshBasicMaterial color={data.angle>=80?'#49f0a4':'#f76868'} toneMapped={false}/></mesh>
  <Text position={[.56,1.42,.065]} fontSize={.10} color="#3b4f59" raycast={()=>null}>SMART LOCK</Text>
 </group>
 <group position={[0,.79,.12]} rotation={[0,-data.angle*Math.PI/180,0]}><Box size={[.5,.045,.075]} position={[.22,0,0]} color="#d5bd72"/></group>
 <Text position={[.90,2.21,0]} fontSize={.12} color={data.doorOpen?'#b07a23':release>.88?'#25886c':'#3c5669'} raycast={()=>null}>{status}</Text><Text position={[.90,2.40,0]} fontSize={.085} color="#42657b" raycast={()=>null}>{data.doorOpen?'문을 눌러 닫기':data.angle>=80?'손잡이·문을 눌러 열기':'카드·비밀번호 인증 → 잠금쇠 해제'}</Text>
 </group>}
