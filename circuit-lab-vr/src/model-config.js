import registry from './model-registry.json' with {type:'json'};
export const modelRegistry=registry;
export const defaultModels={battery:'battery_3v',resistor:'resistor',led:'led',switch:'toggleSwitch',motor:'dcMotor',generator:'generator',diode:'diode',buzzer:'buzzer',potentiometer:'potentiometer',lamp:'lamp',pilotLamp:'pilotLamp',pushButton:'pushButton',tactile:'pushButton_tactile',selectorSwitch:'selectorSwitch',limitSwitch:'limitSwitch',relay:'relay',timer:'timer',voltmeter:'voltmeter',ammeter:'ammeter',fuse:'fuse',fuseHolder:'fuse_holder',breaker:'breaker',alarm:'alarm',servo:'servo',thermalRelay:'thermalRelay',contactor:'contactor',capacitor:'capacitor',cds:'cds',selectorPCB:'selectorSwitch_pcb',slideSwitch:'slideSwitch',emergencyStop:'emergencyStop',smps:'battery_24v',toggleSwitch:'toggleSwitch'};
export function modelFor(p){if(p.modelStyle==='basic')return null;return registry[p.modelId||defaultModels[p.type]]||null;}
export function terminalSpecs(p){if(p.type==='supply')return[{label:'V+',position:[-.6,.25,.53]},{label:'COM',position:[.6,.25,.53]}];if(p.type==='pcb')return[{label:'IN',position:[-1.25,.065,0]},{label:'GND',position:[1.25,.065,0]}];const m=modelFor(p);if(m){if(!m.supported)return[];if(p.type==='switch')return[m.pins[0],m.pins[1]];return m.pins;}return[{label:'P',position:[-.43,.065,0]},{label:'N',position:[.43,.065,0]}];}
export function terminalLocal(p,i){return terminalSpecs(p)[i]?.position||[0,0,0];}
export const terminalIds=p=>terminalSpecs(p).map((_,i)=>p.id+':'+i);
export function contactMomentary(p){return ['pushButton','tactile','limitSwitch'].includes(p.type);}
export function actuation(p,pressed){if(contactMomentary(p))return{pressed};if(p.type==='selectorSwitch')return{value:(Number(p.value)+1)%3};if(['switch','breaker','toggleSwitch','emergencyStop'].includes(p.type))return{value:p.value?0:1};if(p.type==='potentiometer')return{value:Math.min(p.totalResistance||1000,Math.max(1,p.value+100))};return null;}
export const glbTypes={
 lamp:{name:'전구',value:60,unit:'Ω',limit:.1,step:10,ratedVoltage:6,maxVoltage:6.6,description:'GLB 전구 · 교육용 6V/60Ω 저항 근사 · 계산 전력으로 발광'},
 pilotLamp:{name:'표시등',value:240,unit:'Ω',limit:.05,step:10,ratedVoltage:12,maxVoltage:13.2,description:'GLB 표시등 · 교육용 12V/240Ω · 계산 전력으로 발광'},
 pushButton:{name:'푸시버튼',value:0,unit:'NO',limit:1,step:1,description:'누르는 동안만 NO 접점 닫힘 · 교육용 핀 매핑'},
 tactile:{name:'택트 버튼',value:0,unit:'NO',limit:1,step:1,description:'1a–1b / 2a–2b는 상시 연결 · 누르는 동안 양쪽 연결'},
 selectorSwitch:{name:'셀렉터 스위치',value:0,unit:'위치',limit:1,step:1,description:'0=중립, 1=COM→I, 2=COM→II · 본체 클릭'},
 limitSwitch:{name:'리미트 스위치',value:0,unit:'접점',limit:1,step:1,description:'롤러를 누르거나 부품이 접촉하면 COM–NO 닫힘 / NC 열림'},
 relay:{name:'릴레이',value:400,unit:'Ω',limit:.5,step:50,ratedVoltage:12,maxVoltage:14.4,description:'교육용 12V 코일 400Ω · 9V 흡입 / 3.6V 복귀 · 독립 NO 접점'},
 timer:{name:'타이머 릴레이',value:1200,unit:'Ω',limit:.5,step:100,ratedVoltage:12,maxVoltage:14.4,description:'교육용 12V 전원 · 2개 SPDT · ON 지연 / 전원 OFF 지연 · 실제 전원 전압으로 시간 적산'},
 voltmeter:{name:'전압계',value:10000000,unit:'Ω',limit:.001,step:0,description:'10MΩ 입력 저항 · 두 단자의 실제 전위차 표시'},
 fuse:{name:'퓨즈',value:.05,unit:'Ω',limit:.5,step:0,description:'교육용 500mA 초과 시 가상 퓨즈 차단 · 실제 3A 사양 주장 아님'},
 fuseHolder:{name:'퓨즈 홀더',value:.05,unit:'Ω',limit:.5,step:0,description:'교육용 500mA 퓨즈 포함'},
 breaker:{name:'차단기',value:1,unit:'ON',limit:.5,step:1,description:'본체 클릭 ON/OFF · 500mA 교육용 차단'},
 alarm:{name:'경보 사이렌',value:240,unit:'Ω',limit:.1,step:20,ratedVoltage:12,maxVoltage:13.2,description:'교육용 12V 능동 경보 · 실제 계산 전압/전류로 소리'},
};
for(const [type,label] of Object.entries({servo:'서보모터',thermalRelay:'열동형 과부하 계전기',contactor:'전자 접촉기',capacitor:'커패시터',cds:'조도 센서',selectorPCB:'PCB 셀렉터',slideSwitch:'슬라이드 스위치',emergencyStop:'비상 정지 스위치',smps:'24V SMPS',toggleSwitch:'토글 스위치'}))glbTypes[type]={name:label,value:0,unit:'미지원',limit:0,step:0,unsupported:true,description:modelFor({type})?.reason||'전기적 모델 미구현'};

export const terminalColors=['#ff5364','#4baaff','#e6bf44','#69c58b','#e88e53','#ad8acb','#aab4bb','#53c9cc'];

glbTypes.toggleSwitch={name:'토글 스위치 (3핀)',value:1,unit:'ON',limit:1,step:1,description:'교육용 SPDT · COM–NO / COM–NC 전환 · 본체 클릭으로 레버 전환'};

export const directControl=p=>contactMomentary(p)||['switch','toggleSwitch','selectorSwitch','potentiometer','breaker','emergencyStop'].includes(p.type);
export const LARGE_TOGGLE_TYPES=new Set(['battery','switch','toggleSwitch','pushButton','tactile','selectorSwitch','selectorPCB','slideSwitch','limitSwitch','emergencyStop','breaker','pushButton_22mm','floatlessSwitch_8p','mccb_3p','keypad4x4']);
export const isLargeTogglePart=p=>!!p&&LARGE_TOGGLE_TYPES.has(p.type);

for(const m of Object.values(registry))if(!glbTypes[m.type]&&!defaultModels[m.type])glbTypes[m.type]={name:m.id,value:0,unit:"GLB",limit:0,step:0,unsupported:true,description:m.reason||"Shape only"};
