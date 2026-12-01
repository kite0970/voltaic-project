export const doorDimensions=Object.freeze({width:.9,height:2.1,depth:.045,eyeHeight:1.6,centerX:1.65,wallZ:-2.7});
export const isLifeSizeDoor=()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('smartDoor')==='lifesize';
export function doorTestReadiness(report,on){
 const s=report?.smartLock;
 if(!s)return{ok:false,reason:'먼저 스마트 도어락 실습을 시작하세요.',part:'제어기'};
 if(!s.progress.complete)return{ok:false,reason:`부품과 배선을 완성하세요 (${s.progress.done}/${s.progress.total}).`,part:s.progress.next?.join(' → ')||'배선 오류'};
 if(!on)return{ok:false,reason:'작업대 5V 모듈의 전원을 켜세요.',part:'5V 전원'};
 if(s.hazard||report.terminalVoltage<4.5||!s.board)return{ok:false,reason:'전원 연결·공급 전압을 확인하세요.',part:'전원 / 제어 보드'};
 if(!s.wired.rfid||!s.powered.rfid)return{ok:false,reason:'RFID 센서 전원과 신호 배선을 확인하세요.',part:'RFID 센서'};
 if(!s.wired.servo||!s.powered.servo)return{ok:false,reason:'모터 전원과 제어선을 확인하세요.',part:'서보모터'};
 return{ok:true,reason:'회로 정상 · 등록 RFID를 가진 사용자가 센서 범위에 접근하면 인증합니다.',part:'정상'};
}
export function constrainDoorWalk(previous,next,angle){
 const p=[Math.max(.25,Math.min(3,next[0])),1.6,Math.max(-4.2,Math.min(.3,next[2]))];
 const atWall=Math.abs(p[2]-doorDimensions.wallZ)<.17||(previous[2]-doorDimensions.wallZ)*(p[2]-doorDimensions.wallZ)<0;
 const opening=Math.abs(p[0]-doorDimensions.centerX)<.32&&angle>65;
 if(atWall&&!opening)p[2]=previous[2]>=doorDimensions.wallZ?doorDimensions.wallZ+.18:doorDimensions.wallZ-.18;
 return p;
}
