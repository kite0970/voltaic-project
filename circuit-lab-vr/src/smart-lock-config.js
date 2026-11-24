import assetSlots from './smart-lock-assets.json' with {type:'json'};
// Replace a module's model through the asset adapter without changing pin IDs.
const module=(id,name,kind,pos,pins,extra={})=>({id,name,kind,pos,pins,placeholder:!assetSlots[kind]?.url,...extra});
export const lockModules=[
 module('power','5V 교육용 전원','power',[-2.1,.12,1.55],['5V','GND']),
 module('board','UNO 호환 교육 제어기','board',[0,.12,-.1],['5V','GND','3V3','D0','D2','D3','D4','D5','D6','D7','D8','D9','D10','D11','D12','D13','A0','A1','A2','A3','A4','A5']),
 module('rfid','RFID 리더','rfid',[-1.95,.12,-.1],['3V3','GND','SS','SCK','MOSI','MISO','RST']),
 module('keypad','4×4 키패드','keypad',[1.95,.12,.05],['R1','R2','R3','R4','C1','C2','C3','C4']),
 module('lcd','16×2 LCD','lcd',[0,.12,-1.55],['VCC','GND','SDA','SCL']),
 module('servo','서보·도어 잠금장치','servo',[-2.35,.12,-1.05],['VCC','GND','PWM']),
 module('red','잠금 LED','led',[-1.55,.12,1.25],['A','K'],{color:'#ff5959'}),
 module('rRed','빨강 LED 저항 330Ω','resistor',[-.85,.12,1.25],['1','2']),
 module('green','해제 LED','led',[-.1,.12,1.25],['A','K'],{color:'#52ec9a'}),
 module('rGreen','초록 LED 저항 330Ω','resistor',[.65,.12,1.25],['1','2']),
 module('buzzer','알림 부저','buzzer',[1.45,.12,1.25],['POS','GND'])
];
const pair=(a,b)=>[a,b];
export const lockWires=[pair('power:5V','board:5V'),pair('power:GND','board:GND'),...['R1','R2','R3','R4','C1','C2','C3','C4'].map((pin,i)=>pair('keypad:'+pin,'board:'+['A1','A2','A3','D0','D2','D3','D4','D5'][i])),...['3V3','GND','SS','SCK','MOSI','MISO','RST'].map((pin,i)=>pair('rfid:'+pin,'board:'+['3V3','GND','D10','D13','D11','D12','D9'][i])),...['VCC','GND','SDA','SCL'].map((pin,i)=>pair('lcd:'+pin,'board:'+['5V','GND','A4','A5'][i])),...['VCC','GND','PWM'].map((pin,i)=>pair('servo:'+pin,'board:'+['5V','GND','D6'][i])),pair('board:D8','rRed:1'),pair('rRed:2','red:A'),pair('red:K','board:GND'),pair('board:D7','rGreen:1'),pair('rGreen:2','green:A'),pair('green:K','board:GND'),pair('board:A0','buzzer:POS'),pair('buzzer:GND','board:GND')];
export const lockKeys=[['1','2','3','A'],['4','5','6','B'],['7','8','9','C'],['*','0','#','D']];
export const lockDefaults={password:'1234',uid:'01020304',unlockSeconds:5};
export function lockPinLocal(m,pin){const linked=assetSlots[m.kind]?.pins?.[pin];if(linked)return [...linked];const i=m.pins.indexOf(pin);if(m.kind==='board'){const row=Math.floor(i/11);return[-.77+(i%11)*.154,.13,row? .5:-.5]}if(m.kind==='rfid')return[-.44,.12+i*.105,.04];if(m.kind==='power')return[(i-.5)*.30,.22,.29];if(m.kind==='servo')return[(i-1)*.20,.10,.24];if(m.kind==='buzzer')return[(i-.5)*.20,.10,.25];const spacing=m.pins.length>4?.105:.20;return[(i-(m.pins.length-1)/2)*spacing,.065,.16]}
export function lockPoint(data,t){const[id,pin]=t.split(':'),m=lockModules.find(m=>m.id===id),p=data.modules.find(p=>p.id===id);if(!m||!p)return[0,.12,0];const[x,y,z]=lockPinLocal(m,pin),a=p.rotation||0;return[p.pos[0]+x*Math.cos(a)+z*Math.sin(a),p.pos[1]+y,p.pos[2]-x*Math.sin(a)+z*Math.cos(a)]}
export const lockPinColor=pin=>pin==='GND'||pin==='K'?'#252d38':['VCC','5V','3V3','POS','A'].includes(pin)?'#f25d68':'#559ee2';
export function createSmartLock(){return{modules:[],wires:[],pending:null,selected:null,mode:'locked',input:'',angle:0,unlockLeft:0,toneLeft:0,denyLeft:0,doorOpen:false,doorAngle:0,notice:'오른쪽 도어락 위젯에서 부품을 직접 꺼내세요.',log:[]}}
