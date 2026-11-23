import{createXRStore}from'@react-three/xr';
// One session owner. Custom legacy-scene ray/grip adapter supplies interactions;
// the package's default pointers are disabled to avoid firing the same action twice.
// No PC emulator is injected into the user's browser.
export function createLabXRStore(manager){const store=createXRStore({controller:false,hand:false,gaze:false,screenInput:false,transientPointer:false,emulate:false,enterGrantedSession:false,offerSession:false,domOverlay:false,layers:false,meshDetection:false,planeDetection:false,anchors:false,customSessionInit:{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','hit-test']}});store.setWebXRManager(manager);return store}
