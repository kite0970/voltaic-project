import {practices} from './practices.js';
import {lockModules} from './smart-lock-config.js';
export const smartLockPractice={id:'product-smart-lock',title:'스마트 도어락',category:'자동 제어',level:'응용',minutes:30,product:'smart-lock',special:'smart-lock',roles:[],sources:['smartLock'],requires:lockModules.map(m=>m.name).join(' · '),goal:'RFID 카드 또는 비밀번호로 문을 열고 5초 뒤 다시 잠기는 도어락을 직접 조립하세요.',principle:'5V 전원·3.3V RFID·키패드 입력·서보 출력의 핀 연결과 인증 제어를 학습합니다. 임시 부품 11개를 직접 꺼내 32개 배선을 연결합니다.'};
export const productPractices=[smartLockPractice,...practices];
export const isSmartLockPractice=id=>id===smartLockPractice.id;
