import{createXRStore}from'@react-three/xr';
// One session owner. Custom legacy-scene ray/grip adapter supplies interactions;
// the package's default pointers are disabled to avoid firing the same action twice.
// No PC emulator is injected into the user's browser.
export function createLabXRStore(manager){const store=createXRStore({controller:false,hand:false,gaze:false,screenInput:false,transientPointer:false,emulate:false,enterGrantedSession:false,offerSession:false,domOverlay:false,layers:false,meshDetection:false,planeDetection:false,anchors:false,customSessionInit:{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','hit-test']}});store.setWebXRManager(manager);return store}

// Because layers are intentionally disabled in createLabXRStore, temporarily mask
// XRWebGLBinding.prototype.createProjectionLayer during setSession so Three.js WebXRManager
// always takes the standard XRWebGLLayer (baseLayer) path. This avoids blank/black screens
// and XRWebGLBinding errors in Immersive Web Emulator (IWE) & webxr-layers-polyfill.
export async function enterXRWithSafeBaseLayer(store,mode,globalObj=globalThis){
  const proto=globalObj?.XRWebGLBinding?.prototype;
  const descriptor=proto?Object.getOwnPropertyDescriptor(proto,'createProjectionLayer'):null;
  let masked=false;
  if(proto&&descriptor?.configurable){
    try{
      delete proto.createProjectionLayer;
      masked=!('createProjectionLayer' in proto);
    }catch{
      masked=false;
    }
  }
  try{
    return await store.enterXR(mode);
  }finally{
    if(masked&&proto&&descriptor){
      Object.defineProperty(proto,'createProjectionLayer',descriptor);
    }
  }
}
