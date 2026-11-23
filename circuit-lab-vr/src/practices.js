import{devicePractices,deviceSources}from'./device-practices.js';import{advanceDevices}from'./device-engine.js';
import{createNets,sameSeriesPath}from'./circuit-graph.js';
import{solve,catalog,partRatings}from'./engine.js';
export const practiceSources={...deviceSources,
 kids:{title:'Circuit for Kids · Projects',url:'https://circuitforkids.com/projects',note:'완전한 전류 경로·직렬/병렬·스위치 교육 주제 참고'},
 motor:{title:'Learning about Electronics · DC Motor Circuit',url:'https://www.learningaboutelectronics.com/Articles/How-to-build-a-DC-motor-circuit.php',note:'모터 극성과 공급 전압 원리 참고. 본 콘텐츠는 3V·40Ω 교육용 모터로 재설계'},
 buzzer:{title:'Learning about Electronics · Buzzer Circuit',url:'https://www.learningaboutelectronics.com/Articles/How-to-build-a-simple-buzzer-circuit',note:'전원과 부저 극성 연결 원리 참고. 원문의 9V 대신 3V용 부저와 스위치로 재설계'},
 electronics:{title:'Learning about Electronics · Projects',url:'https://www.learningaboutelectronics.com/Projects/',note:'가변저항·LED·센서·IC 교육 주제 참고'},
 night:{title:'Science Buddies · Engineer an LED Night-Light',url:'https://www.sciencebuddies.org/science-fair-projects/project-ideas/Elec_p090/electricity-electronics/led-night-light',note:'LDR·분압·트랜지스터 제어 구조 참고. 모델 미구현으로 실행 잠금'},
};
const p=(id,type,value,x,z,extra={})=>({id,type,value,pos:[x,.12,z],...extra});
const battery=()=>p('b','battery',3,-1.7,.5,{capacityAh:2});
const led=()=>p('l','led',2,.7,-.5);
const resistor=()=>p('r','resistor',220,-.5,-.5);
const motor=()=>p('m','motor',40,1.1,-.4,{ratedVoltage:3,maxVoltage:3.6,startVoltage:1.5});
const sw=(id='s',x=1.7,z=.5)=>p(id,'switch',0,x,z);
const chain=ids=>ids.map((id,i)=>[id+':1',ids[(i+1)%ids.length]+':0']);
const series=ids=>[['b:0',ids[0]+':0'],...ids.slice(0,-1).map((id,i)=>[id+':1',ids[i+1]+':0']),[ids.at(-1)+':1','b:1']];
const entry=(id,title,category,roles,wires,goal,principle,extra={})=>({id:'practice-'+id,title,category,roles,wires,objective:goal,principle,goal,level:'기초',minutes:12,product:category==='움직임'?'fan':category==='소리'?'bell':'lamp',phase:1,sources:['kids'],...extra});
export const practices=[...devicePractices,
 entry('dimmer','밝기 조절 조명','조명',[battery(),p('r','resistor',100,-.6,-.5),p('v','potentiometer',220,.45,-.5),p('l','led',2,1.5,-.5),sw('s',.7,.6)],series(['r','v','l','s']),'가변저항을 돌려 조명 밝기를 바꾸세요. 최대 밝기에서도 LED를 안전하게 보호하세요.','고정 저항이 최대 전류를 제한하고 가변저항이 전류와 LED 밝기를 바꿉니다.',{sources:['electronics'],control:'potentiometer',check:'dimmer'}),
 entry('fan','회전 속도 조절 선풍기','움직임',[battery(),p('v','potentiometer',5,-.5,-.5),motor(),sw()],series(['v','m','s']),'가변저항으로 선풍기의 속도를 바꾸고 기동 전압을 관찰하세요.','모터 단자 전압에 따라 속도가 바뀝니다. 40Ω 등가저항·기동전압 근사이며 실제 토크·역기전력 모델은 아닙니다.',{sources:['motor'],control:'potentiometer',check:'fan'}),
 entry('battery-series','배터리 직렬 연결','조명',[battery(),p('b2','battery',3,-.6,.5,{capacityAh:2}),p('r','resistor',220,.2,-.5),p('l','led',2,1.5,-.5)],[['b:0','b2:1'],['b2:0','r:0'],['r:1','l:0'],['l:1','b:1']],'3V 전지 두 개로 6V 전원을 만들고 LED를 안전하게 켜세요.','직렬은 전압을 더하고 동일 전지의 Ah 용량은 유지합니다.',{check:'battery-series'}),
 entry('battery-parallel','배터리 병렬 연결','조명',[battery(),p('b2','battery',3,-.6,.5,{capacityAh:2}),p('r','resistor',220,.2,-.5),p('l','led',2,1.5,-.5)],[['b:0','b2:0'],['b:1','b2:1'],['b:0','r:0'],['r:1','l:0'],['l:1','b:1']],'3V 전지 두 개로 전압을 유지하면서 용량을 늘리세요.','동일한 병렬 전지는 3V를 유지하고 용량은 4Ah가 됩니다.',{check:'battery-parallel'}),
 entry('loads-series','조명·모터 직렬 비교','움직임',[battery(),resistor(),led(),p('m','motor',40,1.75,.5,{ratedVoltage:3,maxVoltage:3.6,startVoltage:1.5})],series(['r','l','m']),'모터와 LED를 직렬 연결하고 모터가 기동하지 못하는 이유를 측정하세요.','직렬의 같은 전류가 저항·LED·모터를 통과합니다. 전압 분배로 모터가 기동하지 못할 수 있습니다.',{check:'loads-series',sources:['motor','kids']}),
 entry('loads-parallel','조명·모터 병렬 비교','움직임',[battery(),resistor(),led(),p('m','motor',40,.2,.7,{ratedVoltage:3,maxVoltage:3.6,startVoltage:1.5})],[['b:0','m:0'],['m:1','b:1'],['b:0','r:0'],['r:1','l:0'],['l:1','b:1']],'모터 분기와 저항+LED 분기를 나눠 두 부하를 동시에 작동시키세요.','병렬 분기는 같은 공급 전압을 받고 각 부하에 필요한 전류가 나뉩니다.',{check:'loads-parallel',sources:['motor','kids']}),
 entry('and','두 스위치 AND 조명','자동 제어',[battery(),resistor(),led(),sw('s',-.5,.6),sw('s2',1,.6)],series(['r','l','s','s2']),'두 스위치를 모두 켰을 때만 조명이 켜지게 만드세요.','직렬 접점 두 개가 모두 닫혀야 전류가 흐릅니다. 논리 IC 대신 실제 스위치 회로로 AND를 구현합니다.',{check:'and',control:'switches'}),
 entry('or','두 스위치 OR 조명','자동 제어',[battery(),resistor(),led(),sw('s',-.5,.6),sw('s2',1,.6)],[['b:0','r:0'],['r:1','l:0'],['l:1','s:0'],['l:1','s2:0'],['s:1','b:1'],['s2:1','b:1']],'두 스위치 중 하나만 켜져도 조명이 켜지게 만드세요.','병렬 접점 중 하나라도 닫히면 전류 경로가 생깁니다.',{check:'or',control:'switches'}),
 entry('doorbell','전자 초인종','소리',[battery(),p('z','buzzer',100,.25,-.5),sw()],series(['z','s']),'스위치가 켜진 동안에만 3V 능동 부저가 울리게 만드세요.','능동 부저에는 발진 회로가 포함됩니다. 이 모델은 100Ω 입력부하와 최소 기동전압 2V를 사용합니다.',{level:'응용',check:'doorbell',sources:['buzzer']}),
 ...[
 ['street','자동 가로등','조명','조도 센서·가변저항·트랜지스터','어두워지면 조명이 켜지는 분압·스위칭 회로',2,['night']],
 ['alarm','자기 감지 도난 경보기','센서','NC 리드 센서·자석','문 열림에 따른 접점과 부저 회로',2,['electronics']],
 ['car','방향 제어 자동차','움직임','6단자 DPDT 스위치','교차 배선으로 모터 극성을 바꾸는 회로',2,['motor']],
 ['delay','지연 소등 조명','조명','커패시터·트랜지스터','축적 전하의 방전으로 소등을 늦추는 회로',3,['electronics']],
 ['vent','온도 감지 자동 환풍기','센서','온도 센서·트랜지스터','온도에 따른 분압과 모터 제어',2,['electronics']],
 ['water','수위 감지 경보','센서','수위 센서·트랜지스터','수위에 따른 도전 상태와 부저 제어',2,['electronics']],
 ['beacon','점멸 비상등','자동 제어','커패시터·555 타이머','시간에 따른 충방전과 발진',3,['electronics']],
 ['traffic','자동 신호등','자동 제어','555 타이머·4017 카운터','클록과 순차 출력으로 점등 순서 제어',3,['electronics']],
 ['reaction','반응속도 측정 게임','자동 제어','타이머·카운터·논리 게이트','클록·입력 감지·시간 측정',3,['kids']],
 ].map(([id,title,category,requires,principle,phase,sources])=>({id:'practice-'+id,title,category,requires,principle,phase,sources,level:phase===2?'응용':'심화',minutes:20,product:category==='움직임'?'fan':category==='소리'||category==='센서'?'bell':'lamp',goal:principle,objective:principle,roles:[],wires:[],blocked:`${requires}의 ${phase===3?'시간 의존·다중 단자':'센서·다중 단자'} 계산 모델이 아직 없어 실행할 수 없습니다.`})),
];
export const modelRoadmap=[['가변저항','3단자 트랙/와이퍼','구현'],['다이오드','구간 선형 순방향 모델','구현'],['능동 부저','100Ω DC 입력·2V 기동','구현'],['커패시터','충방전 상태 적분','3차 필요'],['트랜지스터','3단자 비선형 전류','2차 필요'],['조도·온도·자기·수위 센서','환경값과 전기적 출력','2차 필요'],['DPDT 스위치','6단자 교차 접점','2차 필요'],['타이머·카운터 IC·논리 게이트','전원 핀·입력·출력·시간 상태','3차 필요']];
const setAllSwitches=parts=>parts.map(p=>['switch','toggleSwitch'].includes(p.type)?{...p,value:1}:p);
const safe=x=>!['danger','critical'].includes(x.risk)&&!x.issues.some(i=>['danger','critical'].includes(i.severity));
const get=(parts,type)=>parts.find(p=>p.type===type);
export function validatePractice(practice){if(practice.blocked)return{ready:false,reason:practice.blocked};if(practice.roles.some(p=>!catalog[p.type]))return{ready:false,reason:'미구현 부품 모델'};const x=solve(setAllSwitches(practice.roles),practice.wires,true);return{ready:safe(x),reason:safe(x)?'정격·기본 회로 계산 검증 완료':'기준 회로 정격 검증 실패',baseline:x};}
// Verify behavior across input states. Placement and exact example wire order do not grade answers.
export function checkPractice(practice,data){if(practice?.device)return checkDevicePractice(practice,data);if(!practice||practice.blocked)return{passed:false,tests:[]};let tests=[];const parts=data.parts,sw=parts.filter(p=>['switch','toggleSwitch'].includes(p.type)),ledPart=get(parts,'led'),mot=get(parts,'motor'),pot=get(parts,'potentiometer'),buzz=get(parts,'buzzer');const evaluate=(label,changes,test)=>{const copy=parts.map(p=>({...p,...(changes[p.id]||{})})),x=solve(copy,data.wires,true,{breadboard:data.breadboard,placements:data.placements}),pass=safe(x)&&test(x,copy);tests.push({label,pass,voltage:x.voltage,current:x.current,detail:!safe(x)?x.issues.find(i=>['danger','critical'].includes(i.severity))?.title||'위험':pass?'동작 확인':'목표 동작 불일치'});return x};const all=Object.fromEntries(sw.map(p=>[p.id,{value:1}]));
 if(['and','or'].includes(practice.check)&&sw.length>=2&&ledPart){for(let a=0;a<2;a++)for(let b=0;b<2;b++)evaluate(`스위치 ${a} / ${b}`,{...all,[sw[0].id]:{value:a},[sw[1].id]:{value:b}},x=>(x.values[ledPart.id]?.i>.001)===(practice.check==='and'?!!(a&&b):!!(a||b)));}
 else if(['dimmer','fan'].includes(practice.check)&&pot){const target=practice.check==='dimmer'?ledPart:mot;if(target){const low=evaluate('낮은 저항', {...all,[pot.id]:{value:practice.check==='fan'?5:20}},x=>x.values[target.id]?.i>.001),high=evaluate('높은 저항',{...all,[pot.id]:{value:1000}},x=>x.values[target.id]?.i>=0);tests.push({label:'조절에 따른 출력 변화',pass:practice.check==='fan'?(low.values[target.id]?.speedRpm||0)>(high.values[target.id]?.speedRpm||0):(low.values[target.id]?.brightness||0)>(high.values[target.id]?.brightness||0),detail:'낮은 저항과 높은 저항의 실제 계산값 비교'});}}
 else if(practice.check==='doorbell'&&buzz&&sw.length){evaluate('스위치 OFF',{...all,[sw[0].id]:{value:0}},x=>!x.values[buzz.id]?.sounding);evaluate('스위치 ON',all,x=>!!x.values[buzz.id]?.sounding);}
 else if(practice.check?.startsWith('battery-')&&ledPart)evaluate('전원 구성·LED 점등',all,x=>x.topology===(practice.check==='battery-series'?'직렬':'병렬')&&Math.abs(x.voltage-(practice.check==='battery-series'?6:3))<.01&&Math.abs(x.capacityAh-(practice.check==='battery-series'?2:4))<.01&&x.values[ledPart.id]?.i>.001);
 else if(mot&&ledPart){evaluate('모터·LED 작동점',all,x=>practice.check==='loads-series'?x.values[ledPart.id]?.i>.001&&Math.abs(x.values[mot.id]?.i-x.values[ledPart.id]?.i)<1e-5&&x.values[mot.id]?.speedRpm===0&&sameSeriesPath(parts,createNets(parts,data.wires),mot.id,ledPart.id):x.values[ledPart.id]?.i>.001&&x.values[mot.id]?.speedRpm>0&&Math.abs(x.values[mot.id]?.v-x.terminalVoltage)<.03);}
 return{passed:tests.length>0&&tests.every(t=>t.pass),tests};}

export function checkDevicePractice(practice,data){if(practice.blocked)return{passed:false,tests:[]};let parts=structuredClone(data.parts),tests=[];const find=type=>parts.find(p=>p.type===type||type==='switch'&&p.type==='toggleSwitch'),sw=find('switch'),push=find('pushButton'),k=find('relay')||find('timer'),lim=find('limitSwitch'),sel=find('selectorSwitch'),pot=find('potentiometer'),light=find('pilotLamp')||find('lamp'),motor=find('motor');const patch=(p,changes)=>{if(p)parts=parts.map(x=>x.id===p.id?{...x,...changes}:x)};const run=(label,seconds,test)=>{let x;const count=Math.max(1,Math.ceil(seconds/.1));for(let n=0;n<count;n++){x=solve(parts,data.wires,true,{breadboard:data.breadboard,placements:data.placements});parts=advanceDevices(parts,x,true,.1)}x=solve(parts,data.wires,true,{breadboard:data.breadboard,placements:data.placements});const pass=safe(x)&&test(x,parts);tests.push({label,pass,voltage:x.voltage,current:x.current,detail:pass?'실제 회로 상태를 시간 순서대로 계산해 확인':'전원·단자·접점·부하를 확인하세요.'});return x};const lit=x=>(x.values[light?.id]?.brightness||0)>1;
if(practice.check==='device-dimmer'&&pot&&light){patch(pot,{value:20});const low=run('낮은 저항',.1,lit);patch(pot,{value:900});run('높은 저항에서 감광',.1,x=>(x.values[light.id]?.brightness||0)<(low.values[light.id]?.brightness||0));}
if(practice.check==='device-relay'&&sw&&k&&light){patch(sw,{value:0});run('코일 OFF → 부하 OFF',.4,x=>!lit(x));patch(sw,{value:1});run('코일 전압 → NO 접점 닫힘',.4,lit);}
if(practice.check==='device-timer'&&sw&&k&&light){patch(k,{elapsed:0,output:false,timerMode:'onDelay',delay:1});patch(sw,{value:1});run('설정 시간 전 OFF',.3,x=>!lit(x));run('설정 시간 후 ON',1.1,lit);patch(sw,{value:0});run('ON 지연 전원 차단 초기화',.2,x=>!lit(x));patch(k,{timerMode:'offDelay',output:false,elapsed:0});patch(sw,{value:1});run('OFF 지연 전원 인가',.3,lit);patch(sw,{value:0});run('전원 OFF 후 지연 유지',.3,lit);run('OFF 지연 종료 소등',1.1,x=>!lit(x));}
if(practice.check==='device-hold'&&sw&&push&&k&&light){patch(k,{energized:false});patch(sw,{value:1});patch(push,{pressed:false});run('START 전 정지',.3,x=>!lit(x));patch(push,{pressed:true});run('START 누름',.3,lit);patch(push,{pressed:false});run('START 해제 후 자기유지',.4,lit);patch(sw,{value:0});run('STOP은 유지 경로도 차단',.4,x=>!lit(x));patch(sw,{value:1});run('STOP 복귀만으로 재시작 금지',.3,x=>!lit(x));}
if(practice.check==='device-limit'&&lim&&motor){patch(lim,{pressed:false,contactActive:false});run('접촉 전 모터 회전',.2,x=>x.values[motor.id]?.speedRpm>0);patch(lim,{pressed:true});run('접촉 시 NC 열림',.2,x=>!x.values[motor.id]?.speedRpm);}
if(practice.check==='device-selector'&&sel){const lamps=parts.filter(p=>p.type==='pilotLamp');if(lamps.length>=2){patch(sel,{value:0});run('중립 개방',.1,x=>lamps.every(p=>!x.values[p.id]?.i));patch(sel,{value:1});const a=run('I 분기 점등',.1,x=>lamps.filter(p=>x.values[p.id]?.brightness>1).length===1);patch(sel,{value:2});run('II 분기 전환',.1,x=>lamps.filter(p=>x.values[p.id]?.brightness>1).length===1&&lamps.some(p=>(x.values[p.id]?.brightness>1)!==(a.values[p.id]?.brightness>1)));}}
return{passed:tests.length>0&&tests.every(t=>t.pass),tests};}
