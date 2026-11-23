// A pair belongs to one specific part/bin; consume it once on the second press.
export function createPickupGesture(gapMs=500){let first=null;return{reset(){first=null},press(key,time){const accept=first&&first.key===key&&time>=first.time&&time-first.time<=gapMs;first=accept?null:{key,time};return !!accept}}}
