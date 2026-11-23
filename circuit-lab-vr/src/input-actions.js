// Device adapters supply gestures; this port calls the same circuit/guide commands.
// It owns no circuit state, so entering/leaving XR never replaces the document.
export function createInputActions(api){return{
 select:id=>api.current.select(id),activate:id=>api.current.bodyClick(id),
 terminal:id=>api.current.terminal(id),cancel:()=>api.current.cancel(),
 beginGrab:id=>{api.current.select(id);api.current.beginMove(id);api.current.setGrabbed(id)},
 move:(id,pos,yaw)=>api.current.move(id,pos,yaw),
 endGrab:id=>{api.current.endMove(id);api.current.setGrabbed(null)},
 spawn:(...args)=>api.current.spawn(...args),
 beginWire:id=>api.current.beginWireDrag(id),previewWire:(...args)=>api.current.previewWireDrag(...args),finishWire:(...args)=>api.current.finishWireDrag(...args),
 command:run=>run?.()
}}
