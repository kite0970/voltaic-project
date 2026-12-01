import React,{useEffect,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Text,Line} from '@react-three/drei';
import * as THREE from 'three';
import {SpatialButton} from './xr';
import {Wire} from './components';
import {doorDimensions as D,doorTestReadiness,constrainDoorWalk} from './smart-door-test.js';
const Box=({size,position=[0,0,0],color='#344b59',transparent=false,opacity=1,...props})=><mesh position={position} {...props}><boxGeometry args={size}/><meshStandardMaterial color={color} transparent={transparent} opacity={opacity} depthWrite={!transparent} roughness={.6}/></mesh>;
export function SmartDoorTestToolbar({api}){const a=api.current,d=a.data.smartLock;if(!d)return null;const r=doorTestReadiness(a.result,a.on);return <section className="smart-door-test-toolbar" style={{padding:'12px 18px',background:'#eef5f8',border:'1px solid #bfd2dc',borderRadius:12,margin:'12px 0'}}><b>스마트도어 실물 크기 테스트 · 900 × 2100 mm</b><div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}><button onClick={()=>a.setDoorMode('circuit')} aria-pressed={a.doorMode==='circuit'}>Circuit Mode · 회로 설계</button><button onClick={()=>a.setDoorMode('experience')} aria-pressed={a.doorMode==='experience'}>Experience Mode · 실제 체험</button><button onClick={()=>a.setDoorXray(!a.doorXray)}>X-Ray {a.doorXray?'ON':'OFF'}</button><button onClick={()=>a.doorTeleport([1.65,0,-.85])}>문 앞 시점 초기화</button><a href="?smartDoor=original" target="_blank" rel="noreferrer">기존 버전 비교</a></div><p role="status">{r.ok?r.reason:`${r.part}: ${r.reason}`}</p>{a.doorMode==='experience'&&<small>WASD 이동 · 드래그로 둘러보기 · 문이 열린 뒤 직접 통과 · VR 스틱 이동/순간이동. 눈높이 1.6m는 PC 기준이며 VR은 실제 추적 높이를 사용합니다.</small>}</section>}
export function LifeSizeSmartDoor({api}){const leaf=useRef(),sensorLatch=useRef(false),openLatch=useRef(false),[info,Info]=useState(null),{camera,gl}=useThree(),a=api.current,d=a.data.smartLock,r=doorTestReadiness(a.result,a.on),s=a.result.smartLock,xray=a.doorXray;
 const command=fn=>({userData:{xrAction:{kind:'command',run:fn}},onPointerDown:e=>e.stopPropagation(),onClick:e=>{e.stopPropagation();fn()}});
 const details=(name,role,state)=>command(()=>Info({name,role,state}));
 useFrame(()=>{if(!d)return;if(leaf.current)leaf.current.rotation.y=-(d.doorAngle||0)*Math.PI/180;
 if(a.doorMode!=='experience'){sensorLatch.current=false;return;}
 const head=(gl.xr.isPresenting?gl.xr.getCamera():camera).getWorldPosition(new THREE.Vector3()),near=Math.hypot(head.x-D.centerX,head.z-(D.wallZ+.15))<.95;
 if(!near){sensorLatch.current=false;openLatch.current=false;return;}
 if(!sensorLatch.current){sensorLatch.current=true;if(r.ok)a.lockEvent({type:'card',uid:'01020304'});else a.lockNotice(r.reason);}
 if(r.ok&&d.angle>=80&&!d.doorOpen&&!openLatch.current){openLatch.current=true;a.lockEvent({type:'door'});}
 });
 if(!d)return null;
 const doorAction=()=>r.ok?a.lockEvent({type:'door'}):a.lockNotice(r.reason);
 return <group>
 <group position={[D.centerX,0,D.wallZ]}>
 <Box size={[2.5,.04,3.2]} position={[0,-.02,0]} color="#c6cdd0"/>
 <Box size={[.70,2.5,.15]} position={[-.85,1.25,0]} color="#dce5ea"/><Box size={[.70,2.5,.15]} position={[.85,1.25,0]} color="#dce5ea"/><Box size={[1,.35,.15]} position={[0,2.325,0]} color="#dce5ea"/>
 {[-.485,.485].map(x=><Box key={x} size={[.07,2.16,.16]} position={[x,1.08,0]} color="#71838c"/>)}<Box size={[1.04,.07,.16]} position={[0,2.135,0]} color="#71838c"/>
 {[.28,1.75].map(y=><mesh key={y} position={[-.45,y,0]}><cylinderGeometry args={[.018,.018,.12,16]}/><meshStandardMaterial color="#b8c4c9" metalness={.8}/></mesh>)}
 <group ref={leaf} position={[-.45,0,0]}>
 <Box size={[D.width,D.height,D.depth]} position={[.45,1.05,0]} color="#b58b63" transparent={xray} opacity={xray?.2:1} {...command(doorAction)}/>
 <Box size={[.11,.29,.028]} position={[.79,1.05,.05]} color="#263c4d" {...details('잠금장치','서보가 볼트를 후퇴시키면 문을 열 수 있습니다.',d.angle>=80?'해제':'잠김')}/>
 <Box size={[.15,.025,.04]} position={[.74,.96,.085]} color="#c6cfd2" {...command(doorAction)}/><Box size={[.15,.025,.04]} position={[.74,.96,-.085]} color="#c6cfd2" {...command(doorAction)}/>
 <Box size={[.19,.26,.03]} position={[.78,1.55,.055]} color="#344b59"/>
 {['1','2','3','4','5','6','7','8','9','*','0','#'].map((key,i)=><SpatialButton key={key} position={[.72+(i%3)*.06,1.63-Math.floor(i/3)*.055,.08]} width={.05} height={.045} fontSize={.025} label={key} onClick={()=>a.lockEvent({type:'key',key})}/>)}
 <Box size={[.10,.025,.025]} position={[.88-.06*Math.min(1,d.angle/90),1.05,0]} color="#d7dfe0" {...details('잠금 볼트','계산된 서보 회전각에 따라 이동합니다.',`${d.angle.toFixed(0)}°`)}/>
 {xray&&<>
 <Box size={[.13,.16,.03]} position={[.72,1.23,0]} color="#2871a6" {...details('잠금 구동 모터','실제 회로의 서보 전원·PWM 연결로 동작합니다.',s.powered.servo&&s.wired.servo?`${d.angle.toFixed(0)}°`:'전원 또는 신호 미연결')}/>
 <Box size={[.12,.17,.025]} position={[.70,1.53,0]} color="#147d8c" {...details('제어 보드','RFID 인증을 판단하고 모터 제어 명령을 전달합니다.',s.board?'동작':'정지')}/>
 <Wire points={[[.70,1.53,.035],[.72,1.23,.035]]} style="dcPositive" straight current={a.result.values.servo?.i||0} flowVisible={a.flowVisible}/>
 <Line points={[[.62,1.53,.04],[.62,1.23,.04],[.72,1.23,.04]]} color="#10B981" lineWidth={2.2} dashed dashSize={.025} gapSize={.015}/>
 {s.command&&<mesh position={[.62,1.34,.04]} rotation={[0,0,Math.PI]} raycast={()=>null}><coneGeometry args={[.018,.055,8]}/><meshBasicMaterial color="#10B981"/></mesh>}
 <Text position={[.43,1.35,.06]} fontSize={.035} color="#315972" raycast={()=>null}>실선: 계산 전류 / 점선: 논리 명령 {s.command?'ON':'OFF'}</Text>
 </>}
 </group>
 <Box size={[.12,.16,.035]} position={[.64,1.4,.11]} color={s.powered.rfid?'#185c95':'#73858c'} {...command(()=>r.ok?a.lockEvent({type:'card',uid:'01020304'}):a.lockNotice(r.reason))}/>
 <Text position={[.64,1.54,.14]} fontSize={.035} color="#315972" raycast={()=>null}>등록 RFID · 누르기</Text>
 <SpatialButton position={[.65,1.12,.14]} width={.23} height={.09} fontSize={.03} label="체험 / 설계" onClick={()=>a.setDoorMode(a.doorMode==='experience'?'circuit':'experience')}/>
 <SpatialButton position={[.65,.98,.14]} width={.23} height={.09} fontSize={.03} label={xray?'X-Ray 끄기':'X-Ray 켜기'} onClick={()=>a.setDoorXray(!xray)}/>
 <SpatialButton position={[.65,.84,.14]} width={.23} height={.09} fontSize={.025} label="긴급 전원 차단" onClick={()=>{if(a.on)a.toggleLockPower()}}/>
 <Text position={[0,2.35,.13]} fontSize={.065} color="#315972" raycast={()=>null}>SMART DOOR · 0.9m × 2.1m</Text>
 <Text position={[0,2.23,.13]} fontSize={.045} maxWidth={1.5} textAlign="center" color={r.ok?'#25886c':'#ad4747'} raycast={()=>null}>{r.ok?s.state:r.reason}</Text>
 {info&&<group position={[.95,1.9,.16]}><Text fontSize={.037} maxWidth={.6} textAlign="left" color="#315972" raycast={()=>null}>{`${info.name}\n${info.role}\n${info.state}`}</Text></group>}
 </group>
 <Line points={[[.05,.83,-1.25],[.8,.83,-1.25],[.8,.05,-1.25],[2.45,.05,-2.6],[2.45,1.4,-2.6]]} color="#71838c" lineWidth={3}/>
 {[['문 정면',[1.65,0,-.85]],['문 뒷면',[1.65,0,-3.7]],['문 측면',[2.7,0,-2.1]]].map(([label,p])=><group key={label} position={[p[0],.012,p[2]]} {...command(()=>a.doorTeleport(p))} userData={{xrAction:{kind:'teleport',point:p}}}><mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.16,24]}/><meshBasicMaterial color="#8faebc"/></mesh><Text rotation={[-Math.PI/2,0,0]} position={[0,.004,0]} fontSize={.04} color="#17394d">{label}</Text></group>)}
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
 if(transition.current){camera.position.lerp(new THREE.Vector3(1.65,1.6,-.85),1-Math.exp(-dt*5));camera.lookAt(D.centerX,1.4,D.wallZ);if(camera.position.distanceTo(new THREE.Vector3(1.65,1.6,-.85))<.01)transition.current=false;return;}
 const move=new THREE.Vector3(Number(keys.current.has('KeyD'))-Number(keys.current.has('KeyA')),0,Number(keys.current.has('KeyS'))-Number(keys.current.has('KeyW')));
 if(move.lengthSq()){move.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ').y).multiplyScalar(Math.min(dt,.05)*1.2);camera.position.fromArray(constrainDoorWalk(camera.position.toArray(),camera.position.clone().add(move).toArray(),a.data.smartLock?.doorAngle||0));}
 },-1);return null;
}
