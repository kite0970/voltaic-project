export const DEFAULT_VR_RIG_SCALE = 2.0;
export const VR_SCALE_VERSION = 3;
export const defaultXRInput = Object.freeze({locomotion:'teleport',snapDegrees:30,speed:.65,height:0,vrScale:DEFAULT_VR_RIG_SCALE,vrScaleVersion:VR_SCALE_VERSION,selectButton:-1,grabButton:-1,axisMode:'auto'});
export function normalizeXRInput(value={}) {
 const v={...defaultXRInput,...value}, clamp=(n,a,b,f)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):f;
 let selectButton=Math.trunc(clamp(v.selectButton,-1,7,-1)),grabButton=Math.trunc(clamp(v.grabButton,-1,7,-1));
 if(selectButton>=0&&selectButton===(grabButton<0?1:grabButton))grabButton=selectButton===0?1:0;
 if(grabButton>=0&&grabButton===(selectButton<0?0:selectButton))selectButton=grabButton===0?1:0;
 const rawScale=Number(value?.vrScaleVersion)===VR_SCALE_VERSION?v.vrScale:DEFAULT_VR_RIG_SCALE;
 return {...v,locomotion:v.locomotion==='smooth'?'smooth':'teleport',snapDegrees:[15,30,45].includes(Number(v.snapDegrees))?Number(v.snapDegrees):30,speed:clamp(v.speed,.2,1.2,.65),height:clamp(v.height,-.6,.6,0),vrScale:Number(clamp(rawScale,1,3,DEFAULT_VR_RIG_SCALE).toFixed(2)),vrScaleVersion:VR_SCALE_VERSION,selectButton,grabButton,axisMode:['auto','01','23'].includes(v.axisMode)?v.axisMode:'auto'};
}
export function readStick(gamepad,mode='auto') {const a=gamepad?.axes||[],i=mode==='01'?0:mode==='23'?2:a.length>=4?2:0;return [a[i]||0,a[i+1]||0].map(v=>Math.abs(v)>.2?Math.max(-1,Math.min(1,v)):0)}
export function snapStep(axis,latched,degrees=30){if(Math.abs(axis)<.25)return{latched:false,angle:0};if(Math.abs(axis)>.75&&!latched)return{latched:true,angle:-Math.sign(axis)*degrees*Math.PI/180};return{latched,angle:0}}
export function buttonEdges(gamepad,index,previous=false){const pressed=index>=0&&!!gamepad?.buttons?.[index]?.pressed;return{pressed,down:pressed&&!previous,up:!pressed&&previous}}
export function canUseXRMode(xr,mode){return xr.status==='ready'&&!!xr.secure&&!!(mode==='immersive-vr'?xr.vr:xr.mr)}
