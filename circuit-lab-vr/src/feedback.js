// Procedural audio: no downloaded clips; browser gesture unlock is explicit.
const patterns={connect:[[660,.08],[990,.12]],complete:[[523,.1],[659,.1],[784,.18]],fail:[[180,.14],[120,.2]],grab:[[440,.035]],drop:[[520,.045]],power:[[330,.06],[660,.09]],warning:[[220,.12],[220,.12]],off:[[330,.1],[165,.15]]};
let context,muted=false,session=null;
export function setAudioMuted(value){muted=value}
export function setFeedbackSession(value){session=value}
export async function unlockAudio(){try{context ||= new (globalThis.AudioContext||globalThis.webkitAudioContext)();await context.resume();return context.state==='running'}catch{return false}}
export function feedback(kind='connect'){if(!muted&&context?.state==='running'){let at=context.currentTime;for(let [frequency,duration]of patterns[kind]||patterns.connect){let oscillator=context.createOscillator(),gain=context.createGain();oscillator.type=['fail','warning'].includes(kind)?'triangle':'sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.12,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);oscillator.connect(gain).connect(context.destination);oscillator.start(at);oscillator.stop(at+duration+.01);at+=duration+.035}}
for(let input of session?.inputSources||[])for(let actuator of input.gamepad?.hapticActuators||[]){try{actuator.pulse(['fail','warning'].includes(kind)?.8:.25,kind==='complete'?180:70)?.catch?.(()=>{})}catch{}}}
export function audioStatus(){return{enabled:!muted,unlocked:context?.state==='running'}}

let buzzerOscillator,buzzerGain;
export function setBuzzerLevel(level=0){if(!context||context.state!=='running')return;if(!buzzerOscillator){buzzerOscillator=context.createOscillator();buzzerGain=context.createGain();buzzerOscillator.type='square';buzzerOscillator.frequency.value=880;buzzerGain.gain.value=0;buzzerOscillator.connect(buzzerGain).connect(context.destination);buzzerOscillator.start()}buzzerGain.gain.setTargetAtTime(muted?0:Math.max(0,Math.min(.035,level*.035)),context.currentTime,.02)}
