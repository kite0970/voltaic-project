// Soft procedural cues, shared by desktop and XR. No downloaded audio clips.
const patterns={connect:[[440,.16],[659,.22]],complete:[[440,.14],[554,.16],[659,.25]],fail:[[220,.16],[165,.22]],grab:[[440,.07]],drop:[[520,.08]],power:[[330,.13],[523,.18]],warning:[[294,.16],[294,.18]],off:[[330,.14],[220,.20]]};
const levels={connect:.026,complete:.030,fail:.032,warning:.035,grab:.010,drop:.010,power:.022,off:.020};
const MASTER_LEVEL=.6,FLOOR=.0001;
let context,master,bus,muted=false,session=null,activeCue=[],buzzerOscillator,buzzerGain;
const recent=new Map();
function setup(){if(master)return;const filter=context.createBiquadFilter(),compressor=context.createDynamicsCompressor();filter.type='lowpass';filter.frequency.value=1800;filter.Q.value=.35;compressor.threshold.value=-18;compressor.knee.value=15;compressor.ratio.value=6;compressor.attack.value=.008;compressor.release.value=.18;master=context.createGain();master.gain.value=muted?0:MASTER_LEVEL;bus=filter;filter.connect(compressor).connect(master).connect(context.destination);}
export function setAudioMuted(value){muted=!!value;if(master)master.gain.setTargetAtTime(muted?0:MASTER_LEVEL,context.currentTime,.025);}
export function setFeedbackSession(value){session=value}
export async function unlockAudio(){try{context ||= new (globalThis.AudioContext||globalThis.webkitAudioContext)();setup();await context.resume();return context.state==='running'}catch{return false}}
function softenPrevious(now){for(const{oscillator,gain}of activeCue){try{if(gain.gain.cancelAndHoldAtTime)gain.gain.cancelAndHoldAtTime(now);else{const value=gain.gain.value;gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(Math.max(FLOOR,value),now);}gain.gain.linearRampToValueAtTime(FLOOR,now+.035);oscillator.stop(now+.045);}catch{}}activeCue=[];}
export function feedback(kind='connect'){
 if(!muted&&context?.state==='running'){
  const now=context.currentTime,previous=recent.get(kind),gap=kind==='warning'?.4:kind==='complete'?.5:.12;
  if(previous===undefined||now-previous>=gap){recent.set(kind,now);softenPrevious(now);let at=now+.005;const cue=[];
   for(const[frequency,duration]of patterns[kind]||patterns.connect){const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(FLOOR,at);gain.gain.exponentialRampToValueAtTime(levels[kind]??levels.connect,at+.025);gain.gain.exponentialRampToValueAtTime(FLOOR,at+duration);oscillator.connect(gain).connect(bus);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();activeCue=activeCue.filter(v=>v.oscillator!==oscillator)};oscillator.start(at);oscillator.stop(at+duration+.015);cue.push({oscillator,gain});at+=duration*.82;}activeCue=cue;
  }
 }
 for(const input of session?.inputSources||[])for(const actuator of input.gamepad?.hapticActuators||[]){try{actuator.pulse(['fail','warning'].includes(kind)?.8:.25,kind==='complete'?180:70)?.catch?.(()=>{})}catch{}}
}
const lastTick=new WeakMap();
export function hapticTick(source,intensity=.14,duration=18){
 const now=performance.now();
 if(source&&now-(lastTick.get(source)||0)<45)return;
 if(source)lastTick.set(source,now);
 const sources=source?[source]:(session?.inputSources||[]);
 for(const input of sources)for(const actuator of input?.gamepad?.hapticActuators||[]){try{actuator.pulse(intensity,duration)?.catch?.(()=>{})}catch{}}
}
export function audioStatus(){return{enabled:!muted,unlocked:context?.state==='running'}}
export function setBuzzerLevel(level=0){if(!context||context.state!=='running')return;if(!buzzerOscillator){buzzerOscillator=context.createOscillator();buzzerGain=context.createGain();buzzerOscillator.type='triangle';buzzerOscillator.frequency.value=620;buzzerGain.gain.value=0;buzzerOscillator.connect(buzzerGain).connect(bus);buzzerOscillator.start()}const safe=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0;buzzerGain.gain.setTargetAtTime(muted?0:safe*.008,context.currentTime,.035);}
