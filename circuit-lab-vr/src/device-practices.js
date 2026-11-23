const p=(id,type,value,x,z,extra={})=>({id,type,value,pos:[x,.12,z],...extra});
const b=()=>p('b','battery',12,-1.8,.6,{modelId:'battery_12v',capacityAh:2});
const lamp=(id='l',x=1.6,z=-.5)=>p(id,'pilotLamp',240,x,z,{ratedVoltage:12,maxVoltage:13.2,ratedPower:1.2});
const s=()=>p('s','switch',1,-.8,.7);
const relay=()=>p('k','relay',400,0,-.5,{ratedVoltage:12,maxVoltage:14.4,pickVoltage:9,dropVoltage:3.6});
const coil=[['b:0','s:0'],['s:1','k:0'],['k:1','b:1']];
const output=[['b:0','k:2'],['k:3','l:0'],['l:1','b:1']];
export const deviceSources={
 relay:{title:'OMRON · Technical Explanation for General-purpose Relays',url:'https://www.ia.omron.com/data_pdf/guide/36/generalrelay_tg_e_10_6.pdf',note:'코일에 의한 독립 접점 전환 원리 참고. 제공 GLB의 제품 핀아웃/정격을 보증하지 않는 12V 교육용 재설계'},
 timer:{title:'OMRON · Further Information of Timers',url:'https://www.ia.omron.com/support/guide/19/further_information.html',note:'NO/NC/전환 접점 및 시간 접점 원리 참고. 교육용 ON 지연/전원 OFF 지연 모델'},
 holding:{title:'ABB · Motor Control Wiring Diagrams',url:'https://library.e.abb.com/public/4d8352739cc344f48fc75d5f656a7aac/55-539787S1.pdf',note:'START 병렬 유지 접점 및 STOP 직렬 연결 원리 참고. 단상 DC 교육 회로로 재설계'},
};
const make=(id,title,roles,wires,goal,principle,check,source='relay')=>({id:'practice-glb-'+id,title,roles,wires,goal,objective:goal,principle,check,category:'자동 제어',level:'응용',minutes:20,product:'lamp',sources:[source],phase:2,device:true});
export const devicePractices=[
make('dimmer','GLB 가변저항 조명',[p('b','battery',6,-1.8,.6,{modelId:'battery_6v'}),p('r','resistor',22,-.6,-.5,{ratedPower:.5}),p('vr','potentiometer',220,.5,-.5,{totalResistance:1000}),p('l','lamp',120,1.6,.6,{ratedPower:1.2,ratedVoltage:6,maxVoltage:6.6})],[['b:0','r:0'],['r:1','vr:0'],['vr:1','l:0'],['l:1','b:1']],'가변저항 노브/휠을 조절하며 전구의 밝기를 비교하세요.','1–W 저항은 조절되고 1–3 전체 트랙은 1kΩ으로 유지됩니다.','device-dimmer'),
make('relay','GLB 릴레이 자동 제어',[b(),s(),relay(),lamp()],[...coil,...output],'스위치로 코일에 전압을 공급해 별도의 부하 접점을 전환하세요.','코일 9V 이상 흡입 / 3.6V 미만 복귀. 코일과 접점은 전기적으로 절연됩니다.','device-relay'),
make('timer','GLB 타이머 지연 점등·소등',[b(),s(),p('k','timer',1200,0,-.5,{delay:3,timerMode:'onDelay'}),lamp()],[...coil,...output],'전원을 코일에 공급하고 설정 시간 전후의 접점을 확인하세요. OFF 지연 모드도 비교하세요.','코일 전압이 기준 이상일 때 시간 적산. ON 지연은 정전 시 초기화, 전원 OFF 지연은 가상의 저장 에너지로 접점을 유지하는 교육 모델입니다.','device-timer','timer'),
make('hold','GLB 푸시버튼 자기유지',[b(),s(),p('start','pushButton',0,-.7,-.5),relay(),lamp()],[['b:0','s:0'],['s:1','start:0'],['start:1','k:0'],['k:1','b:1'],['s:1','k:2'],['k:3','k:0'],['k:0','l:0'],['l:1','b:1']],'START 버튼을 눌렀다 놓아도 점등을 유지하고 STOP 스위치를 끄면 소등하세요.','START와 병렬인 릴레이 NO가 코일 전원을 유지합니다. STOP은 두 경로 앞에 직렬로 있어야 합니다.','device-hold','holding'),
make('limit','GLB 리미트 이동 제한',[p('b','battery',6,-1.8,.6,{modelId:'battery_6v'}),p('limit','limitSwitch',0,-.5,-.5),p('m','motor',40,1.2,.5,{ratedVoltage:6,maxVoltage:6.6})],[['b:0','limit:0'],['limit:2','m:0'],['m:1','b:1']],'롤러를 누르거나 다른 부품을 접촉시켜 모터를 정지시키세요.','평소 NC로 전류가 흐르며 접촉 시 NC가 열리고 NO가 닫힙니다.','device-limit'),
make('selector','GLB 셀렉터 작동 모드',[b(),p('sel','selectorSwitch',0,-.4,-.5),lamp('l',1,.5),lamp('l2',1.5,-.6)],[['b:0','sel:0'],['sel:1','l:0'],['sel:2','l2:0'],['l:1','b:1'],['l2:1','b:1']],'셀렉터 본체를 클릭해 0/I/II를 바꾸고 서로 다른 표시등을 켜세요.','중립에서는 개방, I에서는 COM–I, II에서는 COM–II만 연결됩니다.','device-selector'),
{...make('servo','GLB 서보 자동 차단기',[],[],'유효한 전원/PWM 제어 신호가 필요합니다.','형상에 3선 커넥터가 없고 PWM/서보 전기 모델 미구현.','device-servo'),blocked:'서보 핀 형상과 제어 신호 모델을 검증하지 못해 실행할 수 없습니다.',requires:'서보 3선 커넥터 + 유효한 PWM 모델'},
{...make('thermal','GLB 열동 계전기 모터 보호',[],[],'히터 전류에 따른 차단과 NC 보호 접점을 실습합니다.','제공 형상에 주회로 출력 핀/핀 역할이 확인되지 않아 가짜 차단 결과를 제공하지 않습니다.','device-thermal'),blocked:'열동 계전기 주회로 출력/보조접점 매핑과 열 적산 모델 미검증으로 실행 불가.',requires:'검증된 주회로/보조접점 매핑 + 열 적산 모델'},
];
