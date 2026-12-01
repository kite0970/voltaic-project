import React,{Suspense,useMemo}from'react';
import{useGLTF}from'@react-three/drei';
import{useFrame}from'@react-three/fiber';
import * as THREE from'three';

function LoadedVRProp({file,scale=1,position=[0,0,0],rotation=[0,0,0],doorAngle=0,lockAngle=0,xray=false,powered=false,voltage=0,current=0}){
 const{scene}=useGLTF(`/models_vr_props/${file}.glb`);
 const clone=useMemo(()=>{const root=scene.clone(true);root.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const list=Array.isArray(o.material)?o.material:[o.material];o.material=list.map(m=>m?.clone?.()||m);if(o.material.length===1)o.material=o.material[0]});return root},[scene]);
 useFrame(()=>{
  if(file==='vr_smart_door_lifesize'){
   const pivot=clone.getObjectByName('Door_Pivot');if(pivot)pivot.rotation.y=-THREE.MathUtils.clamp(doorAngle,0,82)*Math.PI/180;
   const latch=clone.getObjectByName('Deadbolt_Latch');if(latch){const base=latch.userData.baseX??latch.position.x;latch.userData.baseX=base;latch.position.x=base-(lockAngle>=80?.05:0)}
   clone.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(!m)continue;const internal=/Door_Leaf_Wood|Door_Leaf_Trim/i.test(o.name)||/Door_Leaf_Wood|Door_Leaf_Trim/i.test(m.name);if(internal){m.transparent=xray;m.opacity=xray?.2:1;m.depthWrite=!xray}}});
  }
  if(file==='vr_power_supply_5v'){
   const rocker=clone.getObjectByName('Rocker_Switch');if(rocker)rocker.rotation.x=powered?-.20:.20;
   clone.traverse(o=>{const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m?.name==='Power_Status_LED'){m.emissive.set(powered?'#31d58b':'#18251f');m.emissiveIntensity=powered?1.8:0}}});
  }
  if(file==='vr_bench_power_supply'){
   const voltageKnob=clone.getObjectByName('Knob_Voltage'),currentKnob=clone.getObjectByName('Knob_Current');
   if(voltageKnob)voltageKnob.rotation.y=-(voltage/12)*Math.PI*1.5;
   if(currentKnob)currentKnob.rotation.y=-(current/2)*Math.PI*1.5;
  }
 },[clone,file,doorAngle,lockAngle,xray]);
 return <group position={position} rotation={rotation} scale={scale}><primitive object={clone} dispose={null}/></group>;
}

export function VRPropModel(props){return <Suspense fallback={null}><LoadedVRProp {...props}/></Suspense>}

for(const file of ['vr_bench_power_supply','vr_lab_chair','vr_lab_monitor','vr_multimeter','vr_power_supply_5v','vr_probe_black','vr_probe_red','vr_smart_door_lifesize','vr_trash_bin','vr_workbench_main','vr_workbench_test'])useGLTF.preload(`/models_vr_props/${file}.glb`);
