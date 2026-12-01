import React,{useEffect,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Text,Line} from '@react-three/drei';
import * as THREE from 'three';
import {SpatialButton} from './xr';
import {Wire} from './components';
import {doorDimensions as D,doorWorldPoint,doorTestReadiness,constrainDoorWalk} from './smart-door-test.js';
import{VRPropModel}from'./vr-props.jsx';
import{SurfaceFittedText}from'./fitted-label.jsx';
const Box=({size,position=[0,0,0],color='#344b59',transparent=false,opacity=1,...props})=><mesh position={position} {...props}><boxGeometry args={size}/><meshStandardMaterial color={color} transparent={transparent} opacity={opacity} depthWrite={!transparent} roughness={.6}/></mesh>;
export function SmartDoorToolbar({api}){const a=api.current,d=a.data.smartLock;if(!d)return null;const r=doorTestReadiness(a.result,a.on);return <section className="smart-door-test-toolbar" style={{padding:'12px 18px',background:'#eef5f8',border:'1px solid #bfd2dc',borderRadius:12,margin:'12px 0'}}><b>스마트 도어락 · 900 × 2100 mm</b><div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}><button onClick={()=>a.setDoorMode('circuit')} aria-pressed={a.doorMode==='circuit'}>Circuit Mode · 회로 설계</button><button onClick={()=>a.setDoorMode('experience')} aria-pressed={a.doorMode==='experience'}>Experience Mode · 실제 체험</button><button onClick={()=>a.setDoorXray(!a.doorXray)}>X-Ray {a.doorXray?'ON':'OFF'}</button><button onClick={()=>a.doorTeleport(doorWorldPoint(0,0,1.55))}>문 앞 시점 초기화</button></div><p role="status">{r.ok?r.reason:`${r.part}: ${r.reason}`}</p>{a.doorMode==='experience'&&<small>WASD 이동 · 드래그로 둘러보기 · 문이 열린 뒤 직접 통과 · VR 스틱 이동/순간이동. 눈높이 1.6m는 PC 기준이며 VR은 실제 추적 높이를 사용합니다.</small>}</section>}
export function LifeSizeSmartDoor({api}){const leaf=useRef(),sensorLatch=useRef(false),openLatch=useRef(false),[info,Info]=useState(null),{camera,gl}=useThree(),a=api.current,d=a.data.smartLock,r=doorTestReadiness(a.result,a.on),s=a.result.smartLock,xray=a.doorXray;
 const command=fn=>({userData:{xrAction:{kind:'command',run:fn}},onPointerDown:e=>e.stopPropagation(),onClick:e=>{e.stopPropagation();fn()}});
 const details=(name,role,state)=>command(()=>Info({name,role,state}));
 useFrame(()=>{if(!d)return;if(leaf.current)leaf.current.rotation.y=-(d.doorAngle||0)*Math.PI/180;
 if(a.doorMode!=='experience'){sensorLatch.current=false;return;}
 const sensorPos=doorWorldPoint(0,0,.15),head=(gl.xr.isPresenting?gl.xr.getCamera():camera).getWorldPosition(new THREE.Vector3()),near=Math.hypot(head.x-sensorPos[0],head.z-sensorPos[2])<.95;
 if(!near){sensorLatch.current=false;openLatch.current=false;return;}
 if(!sensorLatch.current){sensorLatch.current=true;if(r.ok)a.lockEvent({type:'card',uid:'01020304'});else a.lockNotice(r.reason);}
 if(r.ok&&d.angle>=80&&!d.doorOpen&&!openLatch.current){openLatch.current=true;a.lockEvent({type:'door'});}
 });
 if(!d)return null;
 const doorAction=()=>r.ok?a.lockEvent({type:'door'}):a.lockNotice(r.reason);
 return <group>
 <group position={[D.centerX,0,D.wallZ]} rotation={[0,D.yaw,0]}>
 <group {...command(doorAction)}><VRPropModel file="vr_smart_door_lifesize" doorAngle={d.doorAngle||0} lockAngle={d.angle||0} xray={xray}/><mesh position={[0,1.05,.12]}><boxGeometry args={[D.width,D.height,.22]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/></mesh></group>
 <group>
 {['1','2','3','4','5','6','7','8','9','*','0','#'].map((key,i)=><SpatialButton key={key} position={[.72+(i%3)*.06,1.63-Math.floor(i/3)*.055,.08]} width={.05} height={.045} fontSize={.025} label={key} onClick={()=>a.lockEvent({type:'key',key})}/>)}
 {xray&&<><VRPropModel file="vr_power_supply_5v" position={[.70,1.23,.02]} scale={.003125} powered={!!s.powered.servo}/><Wire points={[[.70,1.53,.035],[.72,1.23,.035]]} style="dcPositive" straight current={a.result.values.servo?.i||0} flowVisible={a.flowVisible}/><Line points={[[.62,1.53,.04],[.62,1.23,.04],[.72,1.23,.04]]} color="#10B981" lineWidth={2.2} dashed dashSize={.025} gapSize={.015}/>{s.command&&<mesh position={[.62,1.34,.04]} rotation={[0,0,Math.PI]} raycast={()=>null}><coneGeometry args={[.018,.055,8]}/><meshBasicMaterial color="#10B981"/></mesh>}<SurfaceFittedText text={`실선: 계산 전류 / 점선: 논리 명령 ${s.command?'ON':'OFF'}`} compactText={`전류 / 명령 ${s.command?'ON':'OFF'}`} position={[.36,1.35,.08]} modelWidth={.54} baseFontSize={.032} minFontSize={.024} maxLines={2} tone="dark" backplate/></>}
 <mesh position={[.64,1.4,.11]} {...command(()=>r.ok?a.lockEvent({type:'card',uid:'01020304'}):a.lockNotice(r.reason))}><boxGeometry args={[.15,.20,.07]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/></mesh>
 <SurfaceFittedText text="등록 RFID · 누르기" compactText="RFID 태그" position={[.64,1.55,.145]} modelWidth={.36} baseFontSize={.033} minFontSize={.024} maxLines={1} tone="dark" backplate/>
 <SpatialButton position={[.65,1.12,.14]} width={.23} height={.09} fontSize={.03} label="체험 / 설계" onClick={()=>a.setDoorMode(a.doorMode==='experience'?'circuit':'experience')}/>
 <SpatialButton position={[.65,.98,.14]} width={.23} height={.09} fontSize={.03} label={xray?'X-Ray 끄기':'X-Ray 켜기'} onClick={()=>a.setDoorXray(!xray)}/>
 <SpatialButton position={[.65,.84,.14]} width={.23} height={.09} fontSize={.025} label="긴급 전원 차단" onClick={()=>{if(a.on)a.toggleLockPower()}}/>
 <SurfaceFittedText text="SMART DOOR · 0.9m × 2.1m" position={[0,2.36,.14]} modelWidth={1.35} baseFontSize={.06} minFontSize={.036} maxLines={1} tone="dark" backplate/>
 <SurfaceFittedText text={r.ok?s.state:r.reason} position={[0,2.22,.14]} modelWidth={1.35} baseFontSize={.042} minFontSize={.028} maxLines={2} tone="light" status={r.ok?'ok':'critical'} backplate/>
 {info&&<SurfaceFittedText text={`${info.name}\n${info.role}\n${info.state}`} position={[.95,1.9,.16]} modelWidth={.62} baseFontSize={.034} minFontSize={.024} maxLines={3} tone="light" backplate/>}
 </group>
 </group>
 <Line points={[[-1.35,.83,-1.05],[-1.35,.05,-1.05],doorWorldPoint(.65,.05,.10),doorWorldPoint(.65,1.4,.10)]} color="#71838c" lineWidth={3}/>
 {[['문 정면',doorWorldPoint(0,0,1.55)],['문 뒷면',doorWorldPoint(0,0,-1.15)],['문 측면',doorWorldPoint(-1.35,0,.85)]].map(([label,p])=><group key={label} position={[p[0],.012,p[2]]} {...command(()=>a.doorTeleport(p))} userData={{xrAction:{kind:'teleport',point:p}}}><mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.16,24]}/><meshBasicMaterial color="#8faebc"/></mesh><Text rotation={[-Math.PI/2,0,0]} position={[0,.004,0]} fontSize={.04} color="#0f1b2d">{label}</Text></group>)}
 </group>
}
export function SmartDoorFirstPerson({api,active}){const{camera,gl,controls}=useThree(),keys=useRef(new Set()),saved=useRef(),drag=useRef(),transition=useRef(false);
 useEffect(()=>{if(!active)return; saved.current={pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov};transition.current=true;
 const down=e=>{if(['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target.tagName))return;if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){keys.current.add(e.code);e.preventDefault()}};
 const up=e=>keys.current.delete(e.code),blur=()=>keys.current.clear(),canvas=gl.domElement;
 const pd=e=>{if(e.button===2){drag.current=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}};
 const pm=e=>{if(!drag.current||gl.xr.isPresenting)return;const angles=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');angles.y-=(e.clientX-drag.current[0])*.004;angles.x=THREE.MathUtils.clamp(angles.x-(e.clientY-drag.current[1])*.004,-1.3,1.3);camera.quaternion.setFromEuler(angles);drag.current=[e.clientX,e.clientY]};const pu=()=>drag.current=null;
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);canvas.addEventListener('pointerdown',pd);canvas.addEventListener('pointermove',pm);canvas.addEventListener('pointerup',pu);canvas.addEventListener('pointercancel',pu);
 return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);canvas.removeEventListener('pointerdown',pd);canvas.removeEventListener('pointermove',pm);canvas.removeEventListener('pointerup',pu);canvas.removeEventListener('pointercancel',pu);keys.current.clear();if(saved.current&&!gl.xr.isPresenting){camera.position.copy(saved.current.pos);camera.quaternion.copy(saved.current.q);camera.fov=saved.current.fov;camera.updateProjectionMatrix()}};
 },[active,camera,gl]);
 useFrame((_,dt)=>{if(!active||gl.xr.isPresenting)return;if(controls)controls.enabled=false;const a=api.current;
 if(a.doorTeleportRequest){camera.position.set(a.doorTeleportRequest[0],1.6,a.doorTeleportRequest[2]);camera.lookAt(D.centerX,1.25,D.wallZ);a.clearDoorTeleport();transition.current=false;}
 if(transition.current){const front=new THREE.Vector3(...doorWorldPoint(0,1.6,1.55));camera.position.lerp(front,1-Math.exp(-dt*5));camera.lookAt(D.centerX,1.4,D.wallZ);if(camera.position.distanceTo(front)<.01)transition.current=false;return;}
 const move=new THREE.Vector3(Number(keys.current.has('KeyD'))-Number(keys.current.has('KeyA')),0,Number(keys.current.has('KeyS'))-Number(keys.current.has('KeyW')));
 if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ').y).multiplyScalar(Math.min(dt,.05)*1.2);camera.position.fromArray(constrainDoorWalk(camera.position.toArray(),camera.position.clone().add(move).toArray(),a.data.smartLock?.doorAngle||0));}
 },-1);return null;
}
