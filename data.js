/**
 * VOLTAIC - Data Registry
 * Circuits, Components, Free Create Goals, and Initial My Work Data
 */

// Additional encyclopedia entries. Each item uses the same card and detail modal
// as the original registry, with a compact inline SVG illustration.
const VOLTAIC_EXTRA_COMPONENTS = [
  ['frc522','RFID 리더','MFRC522 RFID Reader','센서 (Sensor)','13.56MHz 비접촉식 카드·태그를 읽어 UID를 전달하는 모듈입니다.','SPI 통신으로 카드 정보를 마이크로컨트롤러에 전달합니다.','출입 인증, 사물 인식, 간단한 사용자 인증 장치에 사용합니다.','RC522 모듈을 3.3V로 구동하고 안테나 주변 금속을 피하세요.','3.3V, SPI, 13.56MHz','rfid'],
  ['arduinoUno','아두이노 UNO','Arduino Uno R3','제어기 (Controller)','센서 입력을 읽고 프로그램에 따라 출력 장치를 제어하는 마이크로컨트롤러 보드입니다.','ATmega328P 기반의 입문용 개발 보드입니다.','센서, 모터, 표시 장치를 연결하는 회로의 중앙 제어부입니다.','각 핀의 전류 한도와 입력 전압을 확인하세요. 모터를 보드 핀에 직접 연결하지 마세요.','5V 로직, 14 디지털 I/O, 6 아날로그 입력','board'],
  ['keypad4x4','4×4 키패드','4×4 Matrix Keypad','입력 스위치 (Switch)','숫자와 기능 키 입력을 행·열 조합으로 읽는 16키 입력 장치입니다.','키를 누르면 해당 행과 열이 연결되어 입력 신호를 만듭니다.','비밀번호 입력, 메뉴 선택, 간단한 사용자 인터페이스에 사용합니다.','행·열 핀 순서를 확인하고 입력 핀에 풀업 설정을 적용하세요.','16키, 8선 매트릭스','keypad'],
  ['lcd1602_i2c','LCD 1602 I2C','1602 Character LCD with I2C','출력 소자 (Output)','두 줄에 각 16자의 문자와 숫자를 표시하는 문자형 디스플레이입니다.','I2C 백팩을 통해 SDA와 SCL 두 신호선으로 문자를 전송합니다.','센서 값, 상태, 메뉴를 회로 사용자에게 보여줍니다.','모듈 주소와 동작 전압을 확인하고 대비를 조절하세요.','16열 × 2행, I2C, 보통 5V','display'],
  ['pushButton_NO','a접점 푸시버튼 (NO)','Normally Open Push Button','입력 스위치 (Switch)','누르지 않았을 때 열려 있고, 누르는 동안 접점이 닫히는 버튼입니다.','버튼을 누른 동안에만 회로가 연결됩니다.','시작, 확인, 순간 입력에 사용합니다.','바운스 제거와 풀업 또는 풀다운 회로를 고려하세요.','NO, 순간 동작','button'],
  ['pushButton_NC','b접점 푸시버튼 (NC)','Normally Closed Push Button','입력 스위치 (Switch)','누르지 않았을 때 닫혀 있고, 누르면 접점이 열리는 버튼입니다.','버튼을 누르면 정상 상태의 연결이 끊깁니다.','정지 입력과 단선 감시가 필요한 제어 회로에 사용합니다.','회로의 정상 상태 논리를 확인하고 안전 회로는 규격에 맞게 설계하세요.','NC, 순간 동작','buttonNC'],
  ['breadboard','브레드보드','Solderless Breadboard','수동 소자 (Passive)','납땜 없이 부품과 점퍼선을 꽂아 임시 회로를 구성하는 보드입니다.','내부 금속 클립이 같은 열 또는 전원 레일의 구멍을 연결합니다.','시제품 제작과 회로 실험을 빠르게 반복할 때 사용합니다.','전원 레일이 중간에 끊기는 제품이 있으니 연결 구조를 확인하세요. 고전압·대전류에는 사용하지 마세요.','중앙 단자대와 전원 레일','breadboard'],
  ['acMotor3p','3상 AC 모터','Three-Phase AC Induction Motor','액추에이터 (Actuator)','3상 교류 전원으로 회전력을 만드는 산업용 전동기입니다.','고정자에 형성되는 회전자계가 회전자를 돌립니다.','펌프, 팬, 컨베이어 등 산업 설비를 구동합니다.','감전과 회전체 위험이 있습니다. 정격 전압, 접지, 과부하 보호를 갖춘 설비에서 취급하세요.','3상, 정격 명판 확인','motor3p'],
  ['eocr_12p','전자식 과전류 계전기','Electronic Overcurrent Relay (12-pin)','보호 소자 (Protection)','전류를 감시해 설정값을 넘으면 모터 회로의 정지 신호를 내는 보호 계전기입니다.','전류 검출값과 설정 지연 시간을 비교해 출력 접점을 전환합니다.','모터 과부하와 결상 등 이상 상태를 감지하는 데 사용합니다.','모터 정격 전류에 맞게 설정하고 실제 결선도와 단자 번호를 확인하세요.','12핀형, 전류 범위 모델별 상이','relay'],
  ['flickerRelay','플리커 릴레이','Flicker Relay','제어 소자 (Control)','설정한 주기로 출력 접점을 반복해서 켜고 끄는 시간 제어 릴레이입니다.','점멸 주기와 온·오프 시간을 반복 동작으로 만듭니다.','경광등, 표시등, 간헐 동작 제어에 사용합니다.','코일 전압과 접점 정격을 확인하고 부하 용량을 넘기지 마세요.','반복 점멸, 전압·시간 범위 모델별 상이','timerRelay'],
  ['floatlessSwitch','무플로트 수위 스위치','Floatless Level Switch','센서 (Sensor)','전극으로 액체의 수위를 감지해 펌프나 경보 접점을 제어합니다.','전극 사이의 전기적 전도 상태로 수위 도달 여부를 판단합니다.','탱크 급수·배수와 수위 경보에 사용합니다.','감지 액체의 전도도와 전극 재질을 확인하고 전원 단자를 구분하세요.','전극식 수위 검출, 릴레이 출력','level'],
  ['fuse_2p','2극 퓨즈','Two-Pole Fuse','보호 소자 (Protection)','두 선로의 과전류를 퓨즈 링크로 차단하는 보호 부품입니다.','정격을 넘는 전류가 흐르면 퓨즈 링크가 끊어져 회로를 개방합니다.','두 극을 함께 보호해야 하는 전원 회로에 사용합니다.','전압·전류·차단 용량이 맞는 퓨즈를 사용하고 임의로 우회하지 마세요.','2극, 정격은 회로 설계에 따름','fuse2'],
  ['fuse_holder','퓨즈 홀더','Fuse Holder','보호 소자 (Protection)','퓨즈를 안전하게 고정하고 교체할 수 있도록 하는 소켓입니다.','퓨즈 단자를 회로와 접촉시키며 절연 케이스가 손 접촉을 막습니다.','패널이나 회로의 퓨즈 보호부를 구성합니다.','퓨즈 규격과 홀더 정격을 함께 맞추고 교체 전 전원을 차단하세요.','퓨즈 규격별 홀더 선택','holder'],
  ['mccb_3p','3극 MCCB','3-Pole Molded Case Circuit Breaker','보호 소자 (Protection)','과부하나 단락 시 3상 전원을 차단하는 배선용 차단기입니다.','열동·전자식 트립 장치가 이상 전류를 감지해 세 극을 차단합니다.','산업용 배전반과 3상 설비의 전원 보호에 사용합니다.','감전·아크 위험이 큽니다. 정격과 차단 용량을 검토하고 자격 있는 작업자가 설치해야 합니다.','3극, 프레임·트립 정격 모델별 상이','breaker3'],
  ['plcUnit','PLC 유닛','Programmable Logic Controller Unit','제어기 (Controller)','입력 신호를 읽고 사용자 프로그램에 따라 출력과 설비를 제어하는 산업용 제어기입니다.','CPU가 입력 상태와 프로그램을 주기적으로 처리해 출력을 갱신합니다.','센서, 릴레이, 모터 제어가 필요한 자동화 설비에 사용합니다.','전원·입출력 타입과 공통 단자 구성을 확인하고 출력 정격을 지키세요.','CPU 및 I/O 구성은 모델별 상이','plc'],
  ['rfidCard','RFID 카드','13.56MHz RFID Card','입력 장치 (Input)','RFID 리더에 가까이 대어 식별 정보를 전달하는 비접촉식 카드입니다.','리더의 자기장으로 카드가 응답하고 고유 식별 정보가 전달됩니다.','출입 인증, 사용자 선택, 물품 식별에 사용합니다.','카드 UID는 강한 보안 인증 수단이 아닐 수 있으므로 민감한 접근 제어에 단독 사용하지 마세요.','13.56MHz, 호환 리더 확인','card'],
  ['selectorSwitch_2','2단 셀렉터 스위치','2-Position Selector Switch','입력 스위치 (Switch)','손잡이를 두 위치 중 하나로 돌려 모드를 선택하는 유지형 스위치입니다.','축 회전에 따라 공통 접점이 두 회로 중 하나를 선택합니다.','수동·자동 또는 켜짐·꺼짐 모드 선택에 사용합니다.','접점 구성을 확인하고 전류·전압 정격을 지키세요.','2위치, 유지형','selector2'],
  ['selectorSwitch_3','3단 셀렉터 스위치','3-Position Selector Switch','입력 스위치 (Switch)','손잡이로 세 가지 위치 또는 동작 모드를 선택하는 패널 스위치입니다.','위치별 접점 조합으로 회로 선택 신호를 만듭니다.','수동·정지·자동 등 세 가지 제어 모드에 사용합니다.','각 위치의 접점 조합과 복귀 방식을 배선도에서 확인하세요.','3위치, 유지형 또는 복귀형','selector3'],
  ['socket_8p','8핀 릴레이 소켓','8-Pin Relay Socket','접속 부품 (Connection)','8핀 플러그인 릴레이를 패널이나 DIN 레일에 연결하는 베이스입니다.','릴레이 핀을 단자 나사와 연결해 코일과 접점을 배선합니다.','릴레이 교체가 쉬운 제어반 배선에 사용합니다.','릴레이 핀 배열과 코일 전압이 소켓 배선과 맞는지 확인하세요.','8핀, 릴레이 형식 호환 확인','socket8'],
  ['socket_12p','12핀 릴레이 소켓','12-Pin Relay Socket','접속 부품 (Connection)','12핀 플러그인 릴레이나 제어기기를 배선하는 소켓입니다.','핀 단자를 나사 단자대로 인출해 기기와 회로를 연결합니다.','다접점 릴레이와 제어 모듈을 탈착식으로 설치할 때 사용합니다.','핀 번호와 소켓 도면을 대조한 뒤 결선하세요.','12핀, 기기별 배열 확인','socket12'],
  ['terminalBlock','단자대','Terminal Block','접속 부품 (Connection)','여러 전선을 안전하게 연결하고 분기하는 절연 단자 부품입니다.','금속 도체와 나사 또는 스프링 클램프로 전선을 고정합니다.','제어반 내부 전원과 신호 배선을 정리하는 데 사용합니다.','전선 굵기, 전류 정격, 극성 표기를 확인하고 노출 도체를 남기지 마세요.','극수·정격·방식 모델별 상이','terminal'],
  ['tempController','온도 조절기','Digital Temperature Controller','제어기 (Controller)','온도 센서 값을 읽어 설정 온도에 따라 히터나 냉각 장치를 제어합니다.','측정 온도와 설정값의 차이에 따라 릴레이 또는 SSR 출력을 전환합니다.','온도 유지가 필요한 공정과 장비에 사용합니다.','센서 종류와 입력 설정을 일치시키고 히터 부하는 정격에 맞는 구동기를 사용하세요.','센서 입력·출력 방식 모델별 상이','controller'],
  ['timer','타이머','Time Relay / Timer','제어 소자 (Control)','설정한 시간이 지나면 접점을 전환하거나 일정 시간 동안 출력을 유지하는 장치입니다.','내부 시간 회로가 설정 시간을 계산해 릴레이 출력을 동작시킵니다.','지연 기동, 일정 시간 동작, 순차 제어에 사용합니다.','전원 전압, 시간 범위, 지연 동작 방식을 확인하세요.','온딜레이·오프딜레이 등 모델별 상이','timer'],
].map(([id,nameKo,nameEn,category,summary,fn,purpose,caution,specs,kind]) => {
  const shapes = {
    rfid:'<rect x="19" y="25" width="42" height="30" rx="4"/><path d="M27 32q13 8 26 0M27 40q13 8 26 0M27 48q13 8 26 0"/>',
    board:'<rect x="17" y="14" width="46" height="52" rx="4"/><rect x="25" y="21" width="30" height="19" rx="2"/><path d="M23 47h4m6 0h4m6 0h4m6 0h4M23 55h4m6 0h4m6 0h4m6 0h4"/>',
    keypad:'<rect x="20" y="12" width="40" height="56" rx="5"/><path d="M30 25h2m8 0h2m8 0h2M30 36h2m8 0h2m8 0h2M30 47h2m8 0h2m8 0h2M30 58h2m8 0h2m8 0h2"/>',
    display:'<rect x="13" y="22" width="54" height="36" rx="4"/><rect x="20" y="29" width="40" height="20" rx="2"/><path d="M25 35h4m4 0h4m4 0h4m4 0h4M25 42h4m4 0h4m4 0h4m4 0h4"/>',
    button:'<circle cx="40" cy="34" r="19"/><circle cx="40" cy="34" r="11"/><path d="M34 53v13m12-13v13"/>', buttonNC:'<circle cx="40" cy="34" r="19"/><circle cx="40" cy="34" r="11"/><path d="M28 34h24M34 53v13m12-13v13"/>',
    breadboard:'<rect x="12" y="20" width="56" height="40" rx="4"/><path d="M18 29h44M18 51h44"/>'+Array.from({length:6},(_,i)=>`<circle cx="${23+i*7}" cy="38" r="1.5"/><circle cx="${23+i*7}" cy="44" r="1.5"/>`).join(''),
    motor3p:'<rect x="18" y="23" width="44" height="37" rx="7"/><circle cx="40" cy="41" r="11"/><path d="M40 23V13m-12 47v8m24-8v8M23 30l-8-8m42 8 8-8"/>',
    relay:'<rect x="19" y="17" width="42" height="48" rx="4"/><path d="M28 28c10-9 10 9 20 0s10 9 4 13M27 51h26M31 65v7m18-7v7"/>', timerRelay:'<rect x="15" y="18" width="50" height="46" rx="4"/><circle cx="33" cy="39" r="12"/><path d="M33 31v8l6 4M48 31h11v14H48zM23 64v8m34-8v8"/>',
    level:'<rect x="19" y="17" width="42" height="46" rx="4"/><path d="M27 29h26M27 42h26M27 55h26M40 63v8"/>',
    fuse2:'<rect x="25" y="23" width="30" height="34" rx="3"/><path d="M31 17v-5m18 5v-5M31 57v7m18-7v7M32 32h16m-16 9h16"/>',holder:'<rect x="19" y="23" width="42" height="34" rx="5"/><rect x="26" y="31" width="28" height="18" rx="3"/><path d="M28 57v9m24-9v9"/>',
    breaker3:'<rect x="17" y="14" width="46" height="54" rx="4"/><path d="M27 24v17m13-17v17m13-17v17M27 48h26M27 68v5m13-5v5m13-5v5"/>',plc:'<rect x="14" y="20" width="52" height="43" rx="4"/><rect x="20" y="27" width="16" height="21" rx="2"/><path d="M42 29h17m-17 8h17m-17 8h17M22 63v8m12-8v8m12-8v8m12-8v8"/>',card:'<rect x="17" y="18" width="46" height="44" rx="5"/><path d="M25 29q15-12 30 0M25 39q15-12 30 0M25 49q15-12 30 0"/>',
    selector2:'<circle cx="40" cy="36" r="22"/><path d="M40 36 51 25M40 58v10m-12 0h24"/>',selector3:'<circle cx="40" cy="36" r="22"/><path d="M40 36V20M40 58v10m-12 0h24"/>',socket8:'<rect x="18" y="16" width="44" height="48" rx="5"/><circle cx="29" cy="29" r="3"/><circle cx="51" cy="29" r="3"/><circle cx="29" cy="43" r="3"/><circle cx="51" cy="43" r="3"/><path d="M29 55v7m22-7v7"/>',socket12:'<rect x="15" y="16" width="50" height="48" rx="5"/>'+Array.from({length:6},(_,i)=>`<circle cx="${25+i*6}" cy="29" r="1.8"/><circle cx="${25+i*6}" cy="47" r="1.8"/>`).join(''),terminal:'<rect x="13" y="25" width="54" height="32" rx="3"/><path d="M24 25v32m11-32v32m11-32v32m11-32v32M19 34h3m8 0h3m8 0h3m8 0h3"/>',controller:'<rect x="16" y="14" width="48" height="54" rx="4"/><rect x="23" y="22" width="34" height="17" rx="2"/><path d="M29 49h22m-18 8h14m-22 11v5m28-5v5"/>',timer:'<rect x="16" y="17" width="48" height="48" rx="4"/><circle cx="40" cy="40" r="15"/><path d="M40 29v11l8 5M25 65v7m30-7v7"/>'
  };
  const body = shapes[kind] || shapes.board;
  const categoryGroups = {
    frc522:'센서 (Sensor)', arduinoUno:'산업용 (Industrial)', keypad4x4:'입력 스위치 (Switch)', lcd1602_i2c:'출력 소자 (Output)',
    pushButton_NO:'입력 스위치 (Switch)', pushButton_NC:'입력 스위치 (Switch)', breadboard:'수동 소자 (Passive)',
    acMotor3p:'액추에이터 (Actuator)', eocr_12p:'산업용 (Industrial)', flickerRelay:'산업용 (Industrial)', floatlessSwitch:'센서 (Sensor)',
    fuse_2p:'보호 소자 (Protection)', fuse_holder:'보호 소자 (Protection)', mccb_3p:'산업용 (Industrial)', plcUnit:'산업용 (Industrial)',
    rfidCard:'입력 스위치 (Switch)', selectorSwitch_2:'입력 스위치 (Switch)', selectorSwitch_3:'입력 스위치 (Switch)',
    socket_8p:'산업용 (Industrial)', socket_12p:'산업용 (Industrial)', terminalBlock:'산업용 (Industrial)', tempController:'산업용 (Industrial)', timer:'산업용 (Industrial)'
  };
  const cardCategory = categoryGroups[id] || category;
  return { id, nameKo, nameEn, category: cardCategory, summary, function: fn, purpose, circuitRole: purpose, specs, caution,
    svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%"><g fill="#F8FAFA" stroke="#392B58" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</g><path d="M25 18h30" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/></svg>` };
});

const VOLTAIC_DATA = {
  palette: {
    pearlAqua: '#99D5C9',
    pacificBlue: '#6C969D',
    dustyGrape: '#645E9D',
    darkAmethyst: '#392B58',
    midnightViolet: '#2D0320',
    white: '#FFFFFF',
    canvasBg: '#F8FAFA',
    wireDefault: '#392B58',
    wireActive: '#99D5C9',
    wireGnd: '#6C969D'
  },

  // Electronic components registry
  components: [
    {
      id: 'battery',
      nameKo: '배터리',
      nameEn: 'Battery / DC Power Supply',
      category: '전원 (Power)',
      symbol: '+ / - DC Source',
      summary: '화학 에너지를 전기 에너지로 변환하여 회로에 지속적인 직류 전압과 전류를 공급하는 전원 소자',
      function: '회로의 두 단자 사이에 일정한 전위차(전압)를 형성하여 전하가 흐르도록 압력을 제공합니다.',
      purpose: '독립형 휴대용 제품, 인터랙티브 오브젝트, 프로토타입 제작 시 콘센트 없이 전력을 공급할 때 필수적으로 사용됩니다.',
      circuitRole: '모든 직류 회로의 출발점이자 종착점입니다. 양극(+)에서 시작된 전류가 부하를 거쳐 음극(-)으로 복귀하는 에너지 순환의 원천입니다.',
      specs: '3V(CR2032 코인 전지), 9V(6F22 알카라인), 3.7V(리튬이온 폴리머)',
      caution: '양극과 음극을 부하(저항, LED 등) 없이 직접 연결(단락/쇼트)하면 배터리 과열, 누액, 폭발 위험이 있으므로 절대 금지합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="24" width="36" height="42" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="34" y="16" width="12" height="8" rx="2" fill="#99D5C9" stroke="#392B58" stroke-width="2"/>
        <rect x="22" y="34" width="36" height="12" fill="#645E9D"/>
        <text x="40" y="43" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">9V DC</text>
        <circle cx="31" cy="56" r="3.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="31" y="58.5" fill="#392B58" font-family="monospace" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="49" cy="56" r="3.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="49" y="58.5" fill="#FFFFFF" font-family="monospace" font-size="7" font-weight="bold" text-anchor="middle">-</text>
      </svg>`
    },
    {
      id: 'push-button',
      nameKo: '푸시 버튼',
      nameEn: 'Momentary Push Button',
      category: '입력 스위치 (Switch)',
      symbol: 'NO (Normally Open)',
      summary: '손가락으로 누르고 있는 동안에만 접점이 연결되어 전류를 흐르게 하는 순간 접점 스위치',
      function: '물리적인 누름 압력을 통해 내부 금속 접편을 밀착시켜 개방 회로(Open)를 폐회로(Closed)로 전환합니다.',
      purpose: '사용자의 터치 입력 감지, 기기 작동 트리거, 카운팅, 리셋 버튼 등 순간적인 이벤트 입력에 활용됩니다.',
      circuitRole: '신호선에 풀업(Pull-up) 또는 풀다운(Pull-down) 저항과 함께 배치되어 마이크로컨트롤러나 트랜지스터에 명확한 HIGH/LOW 디지털 신호를 전달합니다.',
      specs: '4핀 텍트 스위치(Tactile Switch), 최대 정격 12V 50mA',
      caution: '4개의 다리 중 마주보는 두 쌍이 내부에서 상시 연결되어 있으므로 핀 배열을 반드시 멀티미터나 데이터시트로 확인하고 배선해야 합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="20" y="26" width="40" height="34" rx="5" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="43" r="10" fill="#645E9D" stroke="#392B58" stroke-width="2"/>
        <circle cx="40" cy="43" r="6" fill="#99D5C9"/>
        <line x1="12" y1="34" x2="20" y2="34" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <line x1="12" y1="52" x2="20" y2="52" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <line x1="60" y1="34" x2="68" y2="34" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <line x1="60" y1="52" x2="68" y2="52" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'slide-switch',
      nameKo: '슬라이드 스위치',
      nameEn: 'SPDT Slide Switch',
      category: '입력 스위치 (Switch)',
      symbol: 'SPDT (1 Circuit 2 Positions)',
      summary: '레버를 좌우로 밀어 상태를 유지시키는 지속형 전환 스위치 (주 전원 토글용)',
      function: '중앙 공통 단자(COM)를 좌측 또는 우측 단자로 선택적으로 기계적 체결시킵니다.',
      purpose: '완제품의 메인 전원 ON/OFF 스위치, 두 가지 모드(낮/밤 모드, 속도 1단/2단 등) 전환 제어에 널리 사용됩니다.',
      circuitRole: '배터리 바로 다음 단에 배치되어 전체 시스템에 공급되는 주 전류를 물리적으로 차단하거나 회로 경로를 A/B로 라우팅합니다.',
      specs: '3핀 단극 쌍투(SPDT), 정격 50V 0.5A',
      caution: '납땜 시 과도한 열을 가하면 내부 플라스틱 지지대가 녹아 접점 레버가 뻑뻑해지거나 불량이 발생할 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="18" y="30" width="44" height="24" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="23" y="24" width="14" height="12" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <line x1="28" y1="26" x2="32" y2="26" stroke="#FFFFFF" stroke-width="1.5"/>
        <line x1="26" y1="54" x2="26" y2="64" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <line x1="40" y1="54" x2="40" y2="64" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="54" y1="54" x2="54" y2="64" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'cds-sensor',
      nameKo: 'CDS 센서 (조도 센서)',
      nameEn: 'Photoresistor (LDR)',
      category: '센서 (Sensor)',
      symbol: 'Variable Resistor with Light Arrows',
      summary: '빛의 세기에 따라 내부 전기 저항값이 민감하게 변하는 광도전 셀(황화카드뮴 소자)',
      function: '빛을 많이 받으면 내부 전자가 여기되어 저항이 수백 옴(Ω)으로 낮아지고, 어두워지면 저항이 수 메가옴(MΩ)까지 급격히 상승합니다.',
      purpose: '스마트 가로등, 침실 자동 무드등, 주변 조도 감지형 디스플레이 밝기 제어 등에 사용됩니다.',
      circuitRole: '고정 저항과 직렬로 결합하여 ‘전압 분배 회로(Voltage Divider)’를 형성하며, 빛의 변화를 비례하는 아날로그 전압 신호로 변환합니다.',
      specs: 'GL5528 기준 (명저항 10~20kΩ, 암저항 1MΩ 이상)',
      caution: '극성은 없으나 감도가 온도와 주변 산란광의 영향을 받으므로 차광 튜브(수축튜브 등)를 씌워 감지 지향성을 확보하는 것이 좋습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="40" r="18" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <path d="M 28 34 Q 34 30 40 34 T 52 34 Q 46 40 40 40 T 28 46 Q 34 50 40 46 T 52 46" fill="none" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        <line x1="33" y1="58" x2="33" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="47" y1="58" x2="47" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 20 22 L 26 28 M 26 28 L 22 28 M 26 28 L 26 24" stroke="#99D5C9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 27 15 L 33 21 M 33 21 L 29 21 M 33 21 L 33 17" stroke="#99D5C9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
    },
    {
      id: 'resistor',
      nameKo: '고정 저항',
      nameEn: 'Through-Hole Carbon Film Resistor',
      category: '수동 소자 (Passive)',
      symbol: 'Zig-zag / Resistor Box',
      summary: '전류의 흐름을 일정하게 제한하고 회로 내 전압을 분배하여 다른 민감한 소자를 보호하는 핵심 기초 소자',
      function: '옴의 법칙(V = I × R)에 따라 전류의 흐름을 방해하여 초과 전류를 열로 방출시킵니다.',
      purpose: 'LED가 과전류로 타버리지 않도록 전류를 낮추는 전류 제한 저항, 스위치 핀의 플로팅 상태를 방지하는 풀업/풀다운 저항으로 사용됩니다.',
      circuitRole: '회로의 안전을 책임지는 댐 역할을 합니다. 적절한 저항이 없으면 회로 소자가 즉시 파손됩니다.',
      specs: '1/4W 정격, 220Ω, 330Ω, 1kΩ, 10kΩ (오차 5% 금색 밴드)',
      caution: '극성이 없어 방향 구분이 자유롭습니다. 단, 허용 전력(W)을 초과하는 대전류가 흐르면 저항 표면이 타면서 연기가 날 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <line x1="12" y1="40" x2="24" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="56" y1="40" x2="68" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="24" y="32" width="32" height="16" rx="5" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <line x1="31" y1="32" x2="31" y2="48" stroke="#645E9D" stroke-width="3"/>
        <line x1="37" y1="32" x2="37" y2="48" stroke="#645E9D" stroke-width="3"/>
        <line x1="43" y1="32" x2="43" y2="48" stroke="#6C969D" stroke-width="3"/>
        <line x1="49" y1="32" x2="49" y2="48" stroke="#99D5C9" stroke-width="2.5"/>
      </svg>`
    },
    {
      id: 'potentiometer',
      nameKo: '가변저항 (포텐셔미터)',
      nameEn: 'Rotary Potentiometer',
      category: '수동 소자 (Passive)',
      symbol: 'Resistor with Adjustable Arrow',
      summary: '노브(손잡이)를 회전시켜 내부 저항 길이를 조절함으로써 저항값을 연속적으로 변경할 수 있는 소자',
      function: '원호 형태의 탄소 저항체 위를 슬라이더 접점이 이동하며 1번과 2번 핀 사이의 저항값을 0Ω부터 정격 최대치까지 가변합니다.',
      purpose: '스피커의 음량 조절 다이얼, LED 조명의 아날로그 디밍(밝기 제어), 모터 속도 다이얼 등에 필수적으로 적용됩니다.',
      circuitRole: '양 끝 1, 3번 핀에 전원과 접지를 인가하고 중앙 2번 핀에서 0V~VCC 사이의 연속 가변 전압을 추출하여 제어 신호로 활용합니다.',
      specs: '10kΩ B타입 선형 가변저항 (Rotary Linear)',
      caution: '중앙 핀(2번 와이퍼)을 전원에 직접 연결하고 1번 핀을 접지에 직접 연결한 채 노브를 끝까지 돌리면 저항이 0이 되어 쇼트(단락)가 발생합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="38" r="18" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="38" r="12" fill="#645E9D" stroke="#392B58" stroke-width="1.5"/>
        <rect x="38" y="24" width="4" height="12" rx="1.5" fill="#99D5C9"/>
        <line x1="28" y1="56" x2="28" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="40" y1="56" x2="40" y2="68" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="52" y1="56" x2="52" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'fuse',
      nameKo: '퓨즈',
      nameEn: 'Cartridge / Glass Fuse',
      category: '보호 소자 (Protection)',
      symbol: 'Rectangle with Penetrating Line',
      summary: '규정값 이상의 과도한 전류가 흐를 때 스스로 전열로 녹아 끊어져(단선) 회로 전체를 화재와 파손으로부터 방어하는 안전 소자',
      function: '금속 도선(아연, 구리 합금)의 융점을 이용하여 전류의 제곱에 비례하는 줄열(Joule heat)로 전원 회로를 차단합니다.',
      purpose: '고가의 전자기기 메인 입력단, 전원 공급기, 고출력 모터 드라이브 회로의 화재 예방 및 영구 손상 방지에 적용됩니다.',
      circuitRole: '전원 소스 바로 다음 직렬 라인에 위치하여 이상 쇼트나 오배선 시 1차 방파제 역할을 수행합니다.',
      specs: '5x20mm 250V 1A 또는 500mA 급속 단선형(Fast-Acting)',
      caution: '퓨즈가 끊어졌을 때 원인(쇼트, 불량 소자)을 해결하지 않고 철사나 은박지로 대체하면 회로 전체가 폭발하거나 화재가 발생할 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="32" width="36" height="16" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="18" y="30" width="8" height="20" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <rect x="54" y="30" width="8" height="20" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <path d="M 26 40 Q 33 34 40 40 T 54 40" fill="none" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
        <line x1="10" y1="40" x2="18" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="62" y1="40" x2="70" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'led',
      nameKo: 'LED (발광 다이오드)',
      nameEn: 'Light Emitting Diode',
      category: '출력 소자 (Output)',
      symbol: 'Diode with Radiating Light Arrows',
      summary: '순방향 전압이 인가될 때 전기에너지를 효율적으로 빛에너지로 변환하는 반도체 광원 소자',
      function: 'p형 반도체와 n형 반도체의 접합면에서 전자와 정공이 재결합하면서 에너지를 빛(광자)의 형태로 방출합니다.',
      purpose: '전원 상태 표시등(Power Indicator), 신호 알림, 무드 조명, 사용자 시각 피드백 등에 필수적인 소자입니다.',
      circuitRole: '전기적 부하로서 동작 상태를 직관적으로 사용자에게 알려줍니다. 단방향 전류만 허용하는 정류 특성을 지닙니다.',
      specs: '5mm 원형 고휘도 (정방향 전압 Vf = 2.0~3.2V, 정격 전류 If = 20mA)',
      caution: '극성(Polarity)이 매우 중요합니다. 긴 다리가 양극(+, Anode), 짧은 다리 및 모따기 면이 음극(-, Cathode)입니다. 저항 없이 전원에 직결하면 순간 과전류로 타버립니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <path d="M 26 44 A 14 14 0 0 1 54 44 Z" fill="#99D5C9" stroke="#392B58" stroke-width="2.5"/>
        <rect x="24" y="44" width="32" height="4" rx="2" fill="#645E9D" stroke="#392B58" stroke-width="1.5"/>
        <line x1="33" y1="48" x2="33" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="47" y1="48" x2="47" y2="62" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 52 28 L 60 22 M 60 22 L 56 22 M 60 22 L 60 26" stroke="#99D5C9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 45 18 L 53 12 M 53 12 L 49 12 M 53 12 L 53 16" stroke="#99D5C9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
    },
    {
      id: 'dc-motor',
      nameKo: 'DC 모터',
      nameEn: 'DC Brushed Motor',
      category: '액추에이터 (Actuator)',
      symbol: 'Circle with M inside',
      summary: '직류 전류를 인가하면 전자기력을 통해 연속적인 고속 회전 운동(동력)을 발생시키는 구동 액추에이터',
      function: '로런츠의 힘(플레밍의 왼손 법칙)에 의해 자기장 내 코일에 전류가 흐르면 회전 토크가 발생합니다.',
      purpose: '소형 팬, RC 카 바퀴 구동, 진동 피드백 모터, 로봇 구동 장치 등에 적용됩니다.',
      circuitRole: '유도성 부하(Inductive Load)로 동작하며, 회전 속도는 인가 전압에 비례하고 회전 방향은 전원 극성 반전으로 제어합니다.',
      specs: '소형 130타입 DC 모터 (동작 전압 3V~6V, 무부하 전류 150mA)',
      caution: '모터 정지 시 발생하는 역기전력(Back-EMF)이 스위치나 마이크로컨트롤러를 태울 수 있으므로 역방향 다이오드(Flyback Diode)를 병렬로 배치해야 합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="26" width="36" height="34" rx="6" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="36" y="14" width="8" height="12" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <circle cx="40" cy="43" r="10" fill="#645E9D" stroke="#392B58" stroke-width="2"/>
        <text x="40" y="47.5" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="11" font-weight="800" text-anchor="middle">M</text>
        <line x1="30" y1="60" x2="30" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="50" y1="60" x2="50" y2="68" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'piezo-buzzer',
      nameKo: '피에조 부저',
      nameEn: 'Piezoelectric Buzzer',
      category: '출력 소자 (Output)',
      symbol: 'Horn / Speaker Symbol',
      summary: '압전 소자의 물리적 진동 특성을 활용하여 전기 신호를 뚜렷한 가청 주파수의 비프음으로 변환하는 음향 소자',
      function: '압전 세라믹 판에 전압을 가하면 수축/팽창하는 역압전 효과를 통해 공기를 진동시켜 소리를 냅니다.',
      purpose: '제품 동작 완료 삐- 소리 알림, 센서 침입 경보음, 타이머 비프음, 멜로디 연주 등에 널리 쓰입니다.',
      circuitRole: '청각적 인터페이스를 제공하는 경보 부하 소자로 기능합니다. 능동형(Active)은 전원만 인가하면 단일 주파수 음을 내며, 수동형(Passive)은 PWM 주파수에 맞춰 다양한 음계를 연주합니다.',
      specs: '5V 동작, 능동형(Active Buzzer, 약 2.3kHz 발진 내장)',
      caution: '상단 스티커 쪽에 (+) 표시가 있으므로 긴 다리에 양극(+)을, 짧은 다리에 음극(-)을 연결해야 제대로 작동합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="38" r="18" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="38" r="7" fill="#2D0320" stroke="#392B58" stroke-width="1.5"/>
        <circle cx="40" cy="38" r="2.5" fill="#99D5C9"/>
        <line x1="33" y1="56" x2="33" y2="68" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="47" y1="56" x2="47" y2="68" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 58 30 Q 64 38 58 46" fill="none" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        <path d="M 64 26 Q 72 38 64 50" fill="none" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'servo-motor',
      nameKo: '서보 모터',
      nameEn: 'Micro Servo Motor (SG90)',
      category: '액추에이터 (Actuator)',
      symbol: 'Motor with Position Feedback',
      summary: '제어 펄스(PWM) 신호를 입력받아 0도에서 180도 사이의 특정 회전 각도로 정밀하게 축을 회전시키는 위치 제어 모터',
      function: '내부 DC 모터, 감속 기어박스, 위치 감지 가변저항, 피드백 제어 회로가 일체형으로 통합되어 목표 각도를 정확히 유지합니다.',
      purpose: '로봇 관절 작동, 스마트 도어락 빗장 개폐, 인형이나 카메라 틸트 헤드의 정밀 각도 움직임 구현에 사용됩니다.',
      circuitRole: '3가닥 전선(VCC 전원 붉은색, GND 접지 갈색, Signal 펄스 주황색)을 사용하여 미세 위치를 제어하는 정밀 구동기입니다.',
      specs: '타워프로 SG90 (동작 전압 4.8V~6V, 토크 1.8kg·cm, 작동 각도 180도)',
      caution: '손으로 서보 모터의 축을 억지로 비틀어 돌리면 내부 플라스틱 기어가 부러질 수 있으며, 기동 시 순간 전류(최대 500mA 이상)가 크므로 안정적인 전원 공급이 필요합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="20" y="30" width="40" height="28" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="14" y="38" width="52" height="6" rx="2" fill="#645E9D" stroke="#392B58" stroke-width="1.5"/>
        <circle cx="34" cy="30" r="8" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <circle cx="34" cy="30" r="3" fill="#FFFFFF"/>
        <path d="M 34 30 L 52 24" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="50" y1="58" x2="50" y2="68" stroke="#392B58" stroke-width="2" stroke-linecap="round"/>
        <line x1="53" y1="58" x2="53" y2="68" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        <line x1="56" y1="58" x2="56" y2="68" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
      </svg>`
    },

    // =====================================================================
    // 추가 기본 / 메이커 부품
    // =====================================================================

    {
      id: 'toggle-switch',
      nameKo: '토글 스위치',
      nameEn: 'SPDT Toggle Switch (MTS-102)',
      category: '입력 스위치 (Switch)',
      symbol: 'SPDT Toggle Lever',
      summary: '레버를 위아래로 올리거나 내려 회로를 연결하거나 차단하는 유지형(Maintained) 토글 스위치.',
      function: '중앙 공통 단자(COM)를 레버 조작으로 접점 1 또는 접점 2에 고정 연결합니다. 손을 떼어도 상태를 유지합니다.',
      purpose: '패널 마운트 전원 스위치, 모드 전환(A/B 선택), 수동 제어 장치의 ON/OFF 토글에 사용됩니다.',
      circuitRole: '메인 전원 라인에 직렬 삽입되어 전류를 물리적으로 차단하거나 두 회로 경로 중 하나를 선택합니다.',
      specs: 'MTS-102 SPDT, 정격 6A 125VAC / 3A 250VAC, 레버 형상 단극 쌍투',
      caution: '정격 전류를 초과하는 부하를 연결하면 접점이 타거나 아크가 발생합니다. 패널에 나사로 고정 후 사용하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="28" y="30" width="24" height="30" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="34" y="22" width="12" height="10" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <line x1="40" y1="22" x2="40" y2="10" stroke="#645E9D" stroke-width="4" stroke-linecap="round"/>
        <circle cx="40" cy="10" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <line x1="34" y1="60" x2="34" y2="70" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <line x1="46" y1="60" x2="46" y2="70" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <text x="40" y="49" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">ON</text>
      </svg>`
    },

    {
      id: 'diode',
      nameKo: '다이오드',
      nameEn: 'Rectifier Diode (1N4007)',
      category: '수동 소자 (Passive)',
      symbol: 'Triangle with Bar (Anode → Cathode)',
      summary: '전류를 한 방향으로만 흐르게 하는 반도체 소자. 역방향 전압을 차단하여 회로를 보호합니다.',
      function: '순방향(Anode → Cathode)에서는 전류를 통과시키고, 역방향에서는 전류를 차단합니다. 순방향 전압강하는 약 0.7V입니다.',
      purpose: '정류 회로(AC→DC), 모터의 역기전력 보호(Flyback Diode), 전원 역극성 보호에 필수적으로 사용됩니다.',
      circuitRole: '전류 방향을 제한하는 단방향 밸브 역할을 합니다. 모터나 릴레이 코일의 역기전력으로부터 회로를 보호합니다.',
      specs: '1N4007 정류 다이오드, 최대 역전압 1000V, 최대 순방향 전류 1A, 순방향 전압강하 Vf ≈ 0.7V',
      caution: '극성을 반드시 확인하세요. 흰색 띠(Stripe) 쪽이 캐소드(K, 음극)입니다. 역방향 연결 시 전류가 흐르지 않습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <line x1="10" y1="40" x2="26" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="54" y1="40" x2="70" y2="40" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <polygon points="26,26 26,54 50,40" fill="#99D5C9" stroke="#392B58" stroke-width="2.2"/>
        <line x1="50" y1="26" x2="50" y2="54" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <line x1="54" y1="40" x2="54" y2="40" stroke="#392B58" stroke-width="2.5"/>
        <text x="28" y="68" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700">A</text>
        <text x="47" y="68" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700">K</text>
        <line x1="50" y1="27" x2="54" y2="27" stroke="#645E9D" stroke-width="2"/>
        <line x1="50" y1="53" x2="54" y2="53" stroke="#645E9D" stroke-width="2"/>
      </svg>`
    },

    {
      id: 'lamp',
      nameKo: '미니어처 램프',
      nameEn: 'Miniature Incandescent Lamp (E10)',
      category: '출력 소자 (Output)',
      symbol: 'Circle with X Filament',
      summary: '전류가 흐르면 텅스텐 필라멘트가 고온으로 가열되어 가시광선을 방출하는 소형 백열 전구.',
      function: '필라멘트(텅스텐 선)에 전류가 흐르면 저항에 의해 열이 발생하고, 고온(약 2700K)에서 빛을 발산합니다.',
      purpose: '인디케이터 조명, 모형 조명, 신호등 시뮬레이션, 미니어처 조명 연출에 사용됩니다.',
      circuitRole: '가시광선 출력 부하로 동작합니다. 전압과 전류에 비례하여 밝기가 변화하며 필라멘트 저항은 온도에 따라 변합니다.',
      specs: 'E10 소켓형, 2.5V~6V, 0.3W~1W, 소형 나사식 베이스(Edison 10mm)',
      caution: '백열등은 발열이 크므로 가연성 물체와 접촉하지 않도록 주의하세요. LED보다 전력 소모가 많습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="34" r="22" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="34" r="18" fill="rgba(255,250,220,0.6)" stroke="none"/>
        <line x1="32" y1="26" x2="48" y2="42" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/>
        <line x1="48" y1="26" x2="32" y2="42" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"/>
        <circle cx="40" cy="34" r="8" fill="rgba(255,230,100,0.4)"/>
        <rect x="32" y="56" width="16" height="8" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="1.8"/>
        <line x1="36" y1="64" x2="36" y2="72" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="44" y1="64" x2="44" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },

    {
      id: 'ammeter',
      nameKo: '전류계',
      nameEn: 'DC Ammeter',
      category: '계측기 (Measurement)',
      symbol: 'Circle with A',
      summary: '회로에 흐르는 전류의 크기를 측정하여 디지털 또는 아날로그 디스플레이로 표시하는 계측 장치.',
      function: '분류기(Shunt 저항)를 이용해 전류에 비례하는 미소 전압을 측정하여 전류값으로 환산합니다.',
      purpose: '회로 작동 상태 모니터링, 전류 소모 측정, 과전류 여부 확인, 전자 실험 계측에 사용됩니다.',
      circuitRole: '측정하려는 회로에 직렬(Series)로 삽입합니다. 내부 저항이 매우 낮아 회로에 미치는 영향이 최소화됩니다.',
      specs: 'DC 0~10A 범위, 디지털 표시형, 측정 정확도 ±0.5%, 내부 저항 약 0.01Ω',
      caution: '전류계는 반드시 직렬로 연결해야 합니다. 병렬 연결 시 내부 저항이 낮아 쇼트 발생, 계기 파손의 위험이 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="12" y="18" width="56" height="44" rx="6" fill="#FFF9E6" stroke="#392B58" stroke-width="2.5"/>
        <rect x="12" y="18" width="56" height="12" rx="4" fill="#645E9D" stroke="#392B58" stroke-width="2"/>
        <text x="40" y="27" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">AMMETER</text>
        <text x="40" y="48" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="20" font-weight="800" text-anchor="middle">A</text>
        <text x="40" y="58" fill="#6C969D" font-family="'JetBrains Mono', monospace" font-size="7" text-anchor="middle">0.00 mA</text>
        <circle cx="22" cy="68" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="22" y="70.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="58" cy="68" r="4" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="58" y="70.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
      </svg>`
    },

    {
      id: 'voltmeter',
      nameKo: '전압계',
      nameEn: 'DC Voltmeter',
      category: '계측기 (Measurement)',
      symbol: 'Circle with V',
      summary: '두 측정 지점 간의 전위차(전압)를 측정하여 디지털 또는 아날로그 디스플레이로 표시하는 계측 장치.',
      function: '고저항 분압기를 통해 측정 지점의 전압을 감지하여 수치로 표시합니다. 회로에 거의 영향을 주지 않습니다.',
      purpose: '전원 전압 확인, 부품 양단 전압 측정, 회로 이상 진단, 배터리 충전 상태 확인에 사용됩니다.',
      circuitRole: '측정하려는 두 지점에 병렬(Parallel)로 연결합니다. 내부 저항이 매우 높아 측정 대상 회로의 전류에 거의 영향을 주지 않습니다.',
      specs: 'DC 0~100V 범위, 디지털 표시형, 측정 정확도 ±0.5%, 내부 저항 약 10MΩ',
      caution: '전압계는 반드시 병렬로 연결해야 합니다. 직렬 연결 시 내부 저항이 높아 회로 전체에 전류가 거의 흐르지 않습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="12" y="18" width="56" height="44" rx="6" fill="#EDF8F6" stroke="#392B58" stroke-width="2.5"/>
        <rect x="12" y="18" width="56" height="12" rx="4" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <text x="40" y="27" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">VOLTMETER</text>
        <text x="40" y="48" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="20" font-weight="800" text-anchor="middle">V</text>
        <text x="40" y="58" fill="#6C969D" font-family="'JetBrains Mono', monospace" font-size="7" text-anchor="middle">0.00 V</text>
        <circle cx="22" cy="68" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="22" y="70.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="58" cy="68" r="4" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="58" y="70.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
      </svg>`
    },

    // =====================================================================
    // 배터리 변형 (전압별)
    // =====================================================================

    {
      id: 'battery-1v5',
      nameKo: '배터리 홀더 (1.5V · AA×1)',
      nameEn: 'AA Battery Holder 1×1.5V',
      category: '전원 (Power)',
      symbol: '+ / - 1.5V DC Source',
      summary: 'AA 건전지 1개를 장착하여 1.5V 직류 전원을 공급하는 소형 배터리 홀더.',
      function: '알칼라인 또는 니켈수소(NiMH) AA 건전지 1개로 1.5V의 직류 전압을 출력합니다.',
      purpose: '초저전압 센서 회로, 단일 셀 테스트, 교육용 기초 회로 실험에 적합합니다.',
      circuitRole: '회로의 전원 공급원. 1.5V는 대부분의 LED를 직접 구동하기에 부족하므로 직렬 연결로 전압을 높이는 방식을 사용합니다.',
      specs: 'AA(LR6) × 1셀, 공칭 전압 1.5V, 용량 약 2500mAh (알칼라인)',
      caution: '1.5V는 일반 LED 순방향 전압(2V 이상)보다 낮아 LED가 점등되지 않을 수 있습니다. 복수 셀을 직렬 연결하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="28" y="20" width="24" height="48" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="34" y="14" width="12" height="6" rx="1.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <rect x="28" y="30" width="24" height="10" fill="#6C969D"/>
        <text x="40" y="38" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">1.5V</text>
        <circle cx="33" cy="54" r="3.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="33" y="56.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="47" cy="54" r="3.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="47" y="56.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
        <text x="40" y="74" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600" text-anchor="middle">AA × 1</text>
      </svg>`
    },

    {
      id: 'battery-3v',
      nameKo: '배터리 홀더 (3V · AA×2)',
      nameEn: 'AA Battery Holder 2×1.5V = 3V',
      category: '전원 (Power)',
      symbol: '+ / - 3V DC Source',
      summary: 'AA 건전지 2개를 직렬로 장착하여 3V 직류 전원을 공급하는 배터리 홀더.',
      function: 'AA 건전지 2개를 직렬 연결하여 합산 전압 3V를 출력합니다.',
      purpose: 'LED 1~2개 구동, 소형 센서 회로, 아두이노 3.3V 계열 보드의 전원 공급에 적합합니다.',
      circuitRole: '기초 회로 실습에서 가장 많이 사용되는 전원 조합. CR2032 코인셀의 대안으로도 사용됩니다.',
      specs: 'AA(LR6) × 2셀 직렬, 공칭 전압 3.0V, 용량 약 2500mAh (알칼라인)',
      caution: '3V 이상의 순방향 전압이 필요한 청색·백색 LED는 보호 저항 없이도 과전류가 흐를 수 있으니 주의하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="20" width="36" height="48" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="30" y="14" width="20" height="6" rx="1.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <rect x="22" y="30" width="36" height="10" fill="#6C969D"/>
        <text x="40" y="38" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">3V DC</text>
        <line x1="40" y1="40" x2="40" y2="68" stroke="#C0C0C0" stroke-width="1.5" stroke-dasharray="2,2"/>
        <circle cx="30" cy="56" r="3.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="30" y="58.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="50" cy="56" r="3.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="50" y="58.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
        <text x="40" y="74" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600" text-anchor="middle">AA × 2</text>
      </svg>`
    },

    {
      id: 'battery-6v',
      nameKo: '배터리 홀더 (6V · AA×4)',
      nameEn: 'AA Battery Holder 4×1.5V = 6V',
      category: '전원 (Power)',
      symbol: '+ / - 6V DC Source',
      summary: 'AA 건전지 4개를 직렬로 장착하여 6V 직류 전원을 공급하는 배터리 홀더.',
      function: 'AA 건전지 4개를 직렬 연결하여 합산 전압 6V를 출력합니다.',
      purpose: 'DC 모터 구동, 서보 모터 전원, SG90 서보의 안정적인 전원 공급에 적합합니다.',
      circuitRole: '소형 모터 및 액추에이터에 적합한 중간 전압 전원. 아두이노 Vin 단자에 직접 공급 가능합니다.',
      specs: 'AA(LR6) × 4셀 직렬, 공칭 전압 6.0V, 용량 약 2500mAh (알칼라인)',
      caution: '서보 모터는 기동 시 순간 전류가 크므로(최대 500mA 이상) 용량이 충분한 배터리를 사용하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="16" y="20" width="48" height="48" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="26" y="14" width="28" height="6" rx="1.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <rect x="16" y="30" width="48" height="10" fill="#645E9D"/>
        <text x="40" y="38" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">6V DC</text>
        <circle cx="27" cy="54" r="3.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="27" y="56.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="53" cy="54" r="3.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="53" y="56.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
        <text x="40" y="74" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600" text-anchor="middle">AA × 4</text>
      </svg>`
    },

    {
      id: 'battery-12v',
      nameKo: '배터리 홀더 (12V · AA×8)',
      nameEn: 'AA Battery Holder 8×1.5V = 12V',
      category: '전원 (Power)',
      symbol: '+ / - 12V DC Source',
      summary: 'AA 건전지 8개를 직렬로 장착하여 12V 직류 전원을 공급하는 배터리 홀더.',
      function: 'AA 건전지 8개를 직렬 연결하여 합산 전압 12V를 출력합니다.',
      purpose: '릴레이 코일 구동, 12V LED 스트립, 솔레노이드 밸브, 고출력 모터 제어에 사용됩니다.',
      circuitRole: '산업용/메이커 프로젝트에서 12V 계열 부품을 구동하기 위한 휴대용 고전압 전원입니다.',
      specs: 'AA(LR6) × 8셀 직렬, 공칭 전압 12.0V, 용량 약 2500mAh (알칼라인)',
      caution: '12V는 감전 위험이 증가하므로 노출 단자에 주의하세요. 단락 시 큰 전류가 흘러 화재 위험이 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="12" y="22" width="56" height="44" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="24" y="16" width="32" height="6" rx="1.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <rect x="12" y="32" width="56" height="10" fill="#392B58"/>
        <text x="40" y="40" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700" text-anchor="middle">12V DC</text>
        <circle cx="24" cy="54" r="3.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="24" y="56.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="56" cy="54" r="3.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="56" y="56.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
        <text x="40" y="72" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600" text-anchor="middle">AA × 8</text>
      </svg>`
    },

    {
      id: 'battery-24v',
      nameKo: 'SMPS 전원 공급기 (24V)',
      nameEn: 'Switching Mode Power Supply 24V 5A',
      category: '전원 (Power)',
      symbol: '+ / - 24V DC Source (SMPS)',
      summary: '교류(AC) 220V를 직류(DC) 24V로 변환하는 스위칭 방식 전원 공급기. 산업용 제어 회로의 표준 전원.',
      function: '고주파 스위칭 회로로 AC 입력을 고효율로 DC 24V/5A 출력으로 변환합니다. 출력 전압 안정도가 높습니다.',
      purpose: '릴레이, 접촉기, 타이머 등 산업용 제어 부품의 전원 공급, 자동화 패널 내 주 전원으로 사용됩니다.',
      circuitRole: '전체 제어 시스템의 메인 전원 공급원. 복수의 부하를 동시에 구동할 수 있는 충분한 출력 용량을 가집니다.',
      specs: 'AC 85~264V 입력, DC 24V 5A (120W) 출력, 보호 기능: 과전류/단락/과온도',
      caution: '220V 교류를 직접 사용하므로 반드시 자격자가 배선하고 절연 처리해야 합니다. 임의 개조는 절대 금지합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="10" y="18" width="60" height="44" rx="5" fill="#D0D8DC" stroke="#392B58" stroke-width="2.5"/>
        <rect x="10" y="18" width="60" height="10" rx="3" fill="#392B58" stroke="#392B58" stroke-width="1"/>
        <text x="40" y="26" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">SMPS 24V 5A</text>
        <rect x="18" y="34" width="22" height="20" rx="2" fill="#B0B8BC" stroke="#6C969D" stroke-width="1.5"/>
        <text x="29" y="47" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="600" text-anchor="middle">AC IN</text>
        <circle cx="56" cy="38" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="56" y="40.5" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">+</text>
        <circle cx="56" cy="52" r="4" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="56" y="54.5" fill="#FFFFFF" font-size="7" font-weight="bold" text-anchor="middle">-</text>
        <text x="40" y="70" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">DC 24V OUT</text>
      </svg>`
    },

    // =====================================================================
    // 산업용 제어 부품 (11종 — INDUSTRIAL_PARTS)
    // =====================================================================

    {
      id: 'relay',
      nameKo: '릴레이',
      nameEn: 'Automotive Relay (5-Pin)',
      category: '산업용 (Industrial)',
      symbol: 'Coil + Contacts',
      summary: '소신호(코일)로 대전류 접점을 제어하는 전자기 스위치. 소전력 신호로 고전력 회로를 안전하게 제어합니다.',
      function: '코일(A1~A2)에 전압이 인가되면 전자기력으로 가동 접점을 움직여 COM-NO 또는 COM-NC 연결을 전환합니다.',
      purpose: '마이크로컨트롤러가 대전류 모터나 220V 가전을 제어할 때, 저전압과 고전압 회로를 절연하며 연결합니다.',
      circuitRole: '입력(코일)과 출력(접점)이 완전히 분리된 절연 스위칭 소자. 디지털 신호로 아날로그/대전류 부하를 제어합니다.',
      specs: '12V DC 코일, 접점 용량 30A/12V DC, 5핀(A1·A2·COM·NO·NC), 작동 시간 약 10ms',
      caution: '코일 소자이므로 역기전력 보호 다이오드를 반드시 병렬 연결하세요. 접점 용량을 초과하는 부하 연결은 접점 융착 위험이 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="12" y="20" width="56" height="40" rx="5" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <rect x="16" y="26" width="22" height="28" rx="3" fill="#E8EEF0" stroke="#6C969D" stroke-width="1.5"/>
        <text x="27" y="38" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">COIL</text>
        <path d="M 20 44 Q 23 40 27 44 T 34 44" fill="none" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        <line x1="44" y1="28" x2="66" y2="28" stroke="#392B58" stroke-width="2" stroke-linecap="round"/>
        <line x1="44" y1="40" x2="66" y2="34" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="44" y1="52" x2="66" y2="52" stroke="#6C969D" stroke-width="2" stroke-dasharray="4,2" stroke-linecap="round"/>
        <circle cx="44" cy="40" r="3" fill="#392B58"/>
        <text x="40" y="68" fill="#645E9D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">RELAY</text>
      </svg>`
    },

    {
      id: 'capacitor',
      nameKo: '전해 콘덴서 (캐패시터)',
      nameEn: 'Electrolytic Capacitor',
      category: '산업용 (Industrial)',
      symbol: 'Two Parallel Plates (Polarized)',
      summary: '두 도체 판 사이에 전기 에너지를 일시 저장하고, 필요 시 방출하는 에너지 저장 소자.',
      function: '직류를 차단하고 교류를 통과시키는 특성을 이용합니다. 전원의 맥동 전압을 평활화하고 순간 에너지를 공급합니다.',
      purpose: '전원 평활(ripple 제거), 타이밍 회로, 디커플링(노이즈 제거), 고주파 필터링에 광범위하게 사용됩니다.',
      circuitRole: '전압 변화를 완충하는 완충기(Buffer) 역할. 전원 라인에 병렬로 배치하여 전압 안정화에 기여합니다.',
      specs: '전해 콘덴서, 100μF 25V / 10μF 50V (극성 있음), 세라믹 콘덴서 0.1μF (무극성)',
      caution: '전해 콘덴서는 극성이 있습니다. 긴 리드가 양극(+). 역방향 연결 시 폭발 위험이 있으므로 반드시 극성 확인 후 연결하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="30" y="16" width="20" height="44" rx="3" fill="#2D3A8C" stroke="#392B58" stroke-width="2.5"/>
        <rect x="30" y="16" width="20" height="6" rx="2" fill="#C0C8F0" stroke="#392B58" stroke-width="1.5"/>
        <line x1="40" y1="10" x2="40" y2="16" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="40" y1="60" x2="40" y2="68" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <text x="40" y="38" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">100μF</text>
        <text x="40" y="50" fill="#C0C8F0" font-family="'Space Grotesk', sans-serif" font-size="7" text-anchor="middle">25V</text>
        <text x="44" y="13" fill="#99D5C9" font-size="8" font-weight="bold">+</text>
      </svg>`
    },

    {
      id: 'selector-switch',
      nameKo: '셀렉터 스위치',
      nameEn: 'Rotary Selector Switch (22mm)',
      category: '산업용 (Industrial)',
      symbol: 'Rotary Dial COM→1 or 2',
      summary: '원형 노브를 회전하여 여러 접점 중 하나를 선택하는 산업용 패널 마운트 셀렉터 스위치.',
      function: '공통 단자(COM)를 회전 각도에 따라 접점 1 또는 접점 2(이상 N개)에 연결합니다.',
      purpose: '제어판 모드 선택(자동/수동), 속도 단계 변경, 가열 출력 단계 선택 등 복수 옵션 선택에 사용됩니다.',
      circuitRole: '복수의 제어 경로를 하나의 조작으로 선택·전환하는 멀티포지션 스위칭 소자입니다.',
      specs: '22mm 패널컷, 2단/3단 셀렉터, 정격 10A 600VAC, IP65 방진·방수 등급',
      caution: '잠금 가능한 모델은 열쇠가 없으면 회전하지 않습니다. 운전 중 모드를 갑자기 전환하면 기기 손상이 발생할 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="36" r="26" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="36" r="18" fill="#392B58" stroke="#2D0320" stroke-width="1.5"/>
        <circle cx="40" cy="36" r="8" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <line x1="40" y1="22" x2="40" y2="30" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <circle cx="27" cy="44" r="3" fill="#99D5C9"/>
        <circle cx="53" cy="44" r="3" fill="#645E9D"/>
        <text x="22" y="58" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700">1</text>
        <text x="53" y="58" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700">2</text>
        <text x="40" y="72" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">SELECTOR</text>
      </svg>`
    },

    {
      id: 'emergency-stop',
      nameKo: '비상 정지 버튼',
      nameEn: 'Emergency Stop Switch',
      category: '산업용 (Industrial)',
      symbol: 'Large Red Mushroom Button',
      summary: '위험 상황 발생 시 버섯 모양의 큰 버튼을 눌러 기계나 설비의 작동을 즉시 정지시키는 안전 장치.',
      function: '버튼을 누르면 접점이 열리며(NC → Open) 전원 회로를 차단합니다. 잠금 기능으로 복구 전까지 재가동이 불가합니다.',
      purpose: '공장 기계 긴급 정지, 로봇 팔 동작 정지, 컨베이어 벨트 비상 차단 등 안전 필수 장치로 사용됩니다.',
      circuitRole: '제어 회로의 NC 접점에 직렬 삽입하여 평상시 통전, 비상 시 차단하는 Fail-Safe 방식으로 배선합니다.',
      specs: '지름 40mm 적색 버섯형, NC 접점, 1/4 회전 잠금 해제, 정격 10A 600VAC, IEC 60947-5-1 준수',
      caution: '비상 정지 버튼은 절대 단순 ON/OFF 스위치로 사용하지 마세요. 한 번 누른 후 반드시 원인 파악 후 해제해야 합니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="44" width="36" height="20" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <text x="40" y="57" fill="#B52B2B" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">EMERGENCY</text>
        <ellipse cx="40" cy="40" rx="24" ry="10" fill="#D33" stroke="#392B58" stroke-width="2.5"/>
        <ellipse cx="40" cy="30" rx="24" ry="14" fill="#E83030" stroke="#392B58" stroke-width="2.5"/>
        <ellipse cx="40" cy="30" rx="20" ry="10" fill="#FF4444" stroke="none"/>
        <text x="40" y="34" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="800" text-anchor="middle">STOP</text>
        <line x1="30" y1="64" x2="30" y2="72" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="50" y1="64" x2="50" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },

    {
      id: 'timer-relay',
      nameKo: '타이머 릴레이',
      nameEn: 'Timer Relay (12V DC)',
      category: '산업용 (Industrial)',
      symbol: 'Relay with Clock Symbol',
      summary: '설정한 시간이 경과하면 자동으로 접점을 동작시키는 시한 제어 릴레이. 지연 동작, 간헐 동작 등 다양한 타이밍 제어가 가능합니다.',
      function: '내부 RC 회로 또는 디지털 타이머로 설정 시간을 계측하고, 경과 후 출력 접점(COM-NO)을 절환합니다.',
      purpose: '부하 지연 기동, 일정 시간 후 자동 차단, 순차 제어, 반복 사이클 타이밍 제어에 사용됩니다.',
      circuitRole: '시간 기반 자동화 제어의 핵심 소자. 사람 없이도 정해진 시간에 부하를 on/off합니다.',
      specs: '12V DC 코일, 타이머 범위 0.1초~10분 가변, 출력 접점 10A/250VAC, DIN 레일 장착형',
      caution: '전원 투입 후 설정 시간이 경과해야 동작합니다. 타이머 범위를 초과하는 부하를 접점에 연결하면 과열될 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="10" y="14" width="60" height="52" rx="5" fill="#E8EEF0" stroke="#392B58" stroke-width="2.5"/>
        <rect x="10" y="14" width="60" height="12" rx="4" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
        <text x="40" y="23" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">TIMER RELAY</text>
        <circle cx="30" cy="40" r="10" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
        <line x1="30" y1="34" x2="30" y2="40" stroke="#392B58" stroke-width="2" stroke-linecap="round"/>
        <line x1="30" y1="40" x2="34" y2="40" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        <rect x="46" y="30" width="18" height="20" rx="3" fill="#FFFFFF" stroke="#6C969D" stroke-width="1.5"/>
        <text x="55" y="43" fill="#392B58" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="700" text-anchor="middle">00s</text>
        <line x1="22" y1="66" x2="22" y2="72" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="34" y1="66" x2="34" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="58" y1="66" x2="58" y2="72" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },

    {
      id: 'pilot-lamp',
      nameKo: '파일럿 램프',
      nameEn: 'Pilot Lamp 22mm',
      category: '산업용 (Industrial)',
      symbol: 'Round Panel Indicator Light',
      summary: '제어 패널에 설치하여 기기의 작동 상태(전원 투입, 운전 중, 오류 등)를 색상으로 표시하는 표시등.',
      function: '인가된 전압으로 내부 LED(또는 소형 전구)를 점등하여 작동 상태를 직관적으로 알려줍니다.',
      purpose: '전원 ON 표시(녹색), 운전 중(적색), 경보(황색), 고장(적색 점멸) 등 제어반 상태 표시에 사용됩니다.',
      circuitRole: '병렬로 감시 대상 회로에 연결하여 해당 회로의 통전 여부를 시각적으로 표시합니다.',
      specs: '22mm 패널컷, AC/DC 24V, LED 타입, IP65 방진·방수, 색상: 녹/적/황/백/청 선택 가능',
      caution: '전압 사양을 반드시 확인하세요. AC 220V 모델에 DC 24V를 인가하면 점등되지 않거나 소손될 수 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <circle cx="40" cy="36" r="26" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <circle cx="40" cy="36" r="20" fill="#28A745" stroke="#1a7a30" stroke-width="1.5"/>
        <circle cx="40" cy="36" r="14" fill="rgba(255,255,255,0.3)"/>
        <circle cx="34" cy="30" r="4" fill="rgba(255,255,255,0.6)"/>
        <text x="40" y="40" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">ON</text>
        <line x1="32" y1="62" x2="32" y2="72" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="48" y1="62" x2="48" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
    },

    {
      id: 'alarm',
      nameKo: '사이렌 알람',
      nameEn: 'Siren Alarm 12V',
      category: '산업용 (Industrial)',
      symbol: 'Bell / Rotating Light Horn',
      summary: '이상 상태 발생 시 큰 소리와 빛으로 주변에 위험을 알리는 경보 장치.',
      function: '전원이 인가되면 내부 발진 회로가 고음의 사이렌 소리를 발생시키고, 적색 경광등이 회전 또는 점멸합니다.',
      purpose: '공장 비상 경보, 침입 감지 알람, 화재 경보, 기계 이상 경고 신호에 사용됩니다.',
      circuitRole: '릴레이나 제어 신호에 의해 구동되는 최종 경보 출력 소자. 큰 전류를 소비하므로 릴레이를 통해 간접 구동합니다.',
      specs: 'DC 12V, 소비 전류 약 400mA, 음압 110dB@1m, 경광등 내장, IP65 방수',
      caution: '110dB 이상의 소음은 청각 손상을 유발할 수 있습니다. 테스트 시 귀마개를 착용하고 짧게 작동시키세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <ellipse cx="40" cy="40" rx="28" ry="26" fill="#E83030" stroke="#392B58" stroke-width="2.5"/>
        <ellipse cx="40" cy="40" rx="20" ry="18" fill="#C72020" stroke="#2D0320" stroke-width="1.5"/>
        <ellipse cx="40" cy="36" rx="12" ry="10" fill="#FF6060" stroke="none"/>
        <path d="M 24 28 Q 16 40 24 52" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="3" stroke-linecap="round"/>
        <path d="M 56 28 Q 64 40 56 52" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="3" stroke-linecap="round"/>
        <line x1="32" y1="66" x2="32" y2="74" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="48" y1="66" x2="48" y2="74" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <text x="40" y="44" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="800" text-anchor="middle">ALARM</text>
      </svg>`
    },

    {
      id: 'limit-switch',
      nameKo: '리밋 스위치',
      nameEn: 'Limit Switch with Roller',
      category: '산업용 (Industrial)',
      symbol: 'Switch with Roller Actuator',
      summary: '기계적 움직임의 끝점(한계 위치)을 감지하여 접점을 전환하는 위치 감지 스위치.',
      function: '롤러 또는 레버형 액추에이터가 물체에 접촉되면 내부 스프링 기구가 접점(COM·NO·NC)을 순간적으로 전환합니다.',
      purpose: '컨베이어 끝단 감지, 로봇 팔 과이동 방지, 엘리베이터 층 감지, CNC 기계 원점 복귀에 사용됩니다.',
      circuitRole: '물리적 위치 정보를 전기 신호로 변환하는 센서 역할. NC 접점 사용 시 단선 고장도 감지 가능합니다.',
      specs: '롤러 레버형, COM·NO·NC 3접점, 정격 10A/250VAC, IP67 방수·방진',
      caution: '과도한 충격이나 반복 접촉 하중은 액추에이터 수명을 단축시킵니다. 허용 접촉 각도와 속도를 준수하세요.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="12" y="30" width="40" height="34" rx="4" fill="#F8FAFA" stroke="#392B58" stroke-width="2.5"/>
        <text x="32" y="50" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">LIMIT</text>
        <line x1="52" y1="40" x2="68" y2="30" stroke="#645E9D" stroke-width="3" stroke-linecap="round"/>
        <circle cx="68" cy="30" r="6" fill="#6C969D" stroke="#392B58" stroke-width="2"/>
        <line x1="16" y1="64" x2="16" y2="72" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="28" y1="64" x2="28" y2="72" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="40" y1="64" x2="40" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <text x="16" y="78" fill="#392B58" font-size="6" text-anchor="middle">C</text>
        <text x="28" y="78" fill="#99D5C9" font-size="6" text-anchor="middle">NO</text>
        <text x="40" y="78" fill="#6C969D" font-size="6" text-anchor="middle">NC</text>
      </svg>`
    },

    {
      id: 'breaker',
      nameKo: 'DC 차단기 (브레이커)',
      nameEn: 'DC Circuit Breaker 1P',
      category: '산업용 (Industrial)',
      symbol: 'Switch Box with Trip Mechanism',
      summary: '과전류 또는 단락 사고 발생 시 자동으로 회로를 차단하고, 수동으로 재투입 가능한 자동 보호 차단기.',
      function: '바이메탈(과전류 열동)과 전자석(단락 순시)의 이중 트립 기구로 과부하 및 단락 전류를 감지하여 접점을 개방합니다.',
      purpose: '태양광 패널, 배터리 시스템, DC 전원 공급 라인의 과전류 보호 및 수동 on/off에 사용됩니다.',
      circuitRole: '전원 최전단의 1차 과전류 보호 소자. 퓨즈와 달리 트립 후 재투입이 가능하여 반복 사용에 유리합니다.',
      specs: 'DC 1P, 정격 전류 10A/16A/32A 선택, 정격 전압 DC 60~125V, IEC 60898-2 준수',
      caution: '트립 후 반드시 과전류 원인을 파악하고 제거한 후에 재투입하세요. 원인 불명 시 반복 재투입은 화재 위험이 있습니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="22" y="12" width="36" height="60" rx="5" fill="#D0D8DC" stroke="#392B58" stroke-width="2.5"/>
        <rect x="22" y="12" width="36" height="10" rx="4" fill="#392B58" stroke="#2D0320" stroke-width="1"/>
        <text x="40" y="20" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="6" font-weight="700" text-anchor="middle">BREAKER</text>
        <rect x="30" y="26" width="20" height="28" rx="3" fill="#E8EEF0" stroke="#6C969D" stroke-width="1.5"/>
        <rect x="34" y="30" width="12" height="10" rx="2" fill="#6C969D"/>
        <line x1="40" y1="40" x2="40" y2="50" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <line x1="34" y1="62" x2="34" y2="72" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <line x1="46" y1="62" x2="46" y2="72" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },

    {
      id: 'contactor',
      nameKo: '전자 접촉기 (마그네틱 컨택터)',
      nameEn: 'Magnetic Contactor',
      category: '산업용 (Industrial)',
      symbol: 'Large Multi-Contact Relay',
      summary: '코일 전자석으로 대용량 주접점(3상)과 보조접점을 동시에 개폐하는 산업용 전자기 개폐기.',
      function: '코일(A1·A2)에 전압 인가 시 전자기력으로 가동 철심이 흡인되어 주접점(1·2, 13·14, 21·22) 및 보조접점(NO/NC)을 동시 절환합니다.',
      purpose: '3상 모터 기동/정지 제어, 대용량 부하의 원격 On/Off, 역전 제어, 스타-델타 기동에 핵심적으로 사용됩니다.',
      circuitRole: '주회로(대전류)와 제어회로(소전류)를 분리하여 PLC, 릴레이 등 소전력 신호로 대용량 부하를 안전하게 제어합니다.',
      specs: 'AC 220V 코일, 주접점 3극 20A/440VAC, 보조접점 NO 2개·NC 2개, IEC 60947-4-1',
      caution: '코일 전압과 전원 전압을 반드시 일치시키세요. AC 코일에 DC를 인가하거나 반대 상황은 소손 원인이 됩니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="10" y="10" width="60" height="60" rx="6" fill="#2D2D2D" stroke="#392B58" stroke-width="2.5"/>
        <rect x="16" y="16" width="48" height="20" rx="3" fill="#392B58" stroke="#645E9D" stroke-width="1.5"/>
        <text x="40" y="29" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="7" font-weight="700" text-anchor="middle">CONTACTOR</text>
        <line x1="22" y1="40" x2="22" y2="56" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="40" y1="40" x2="40" y2="56" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="58" y1="40" x2="58" y2="56" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
        <line x1="22" y1="66" x2="22" y2="74" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="40" y1="66" x2="40" y2="74" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="58" y1="66" x2="58" y2="74" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="15" y="56" width="50" height="10" rx="2" fill="#6C969D" stroke="#392B58" stroke-width="1"/>
      </svg>`
    },

    {
      id: 'thermal-relay',
      nameKo: '열 과부하 중계기 (써멀 릴레이)',
      nameEn: 'Thermal Overload Relay (THR)',
      category: '산업용 (Industrial)',
      symbol: 'Bimetallic Element with Contacts',
      summary: '모터에 과부하 전류가 흐를 때 바이메탈의 열변형으로 접점을 차단하여 모터를 보호하는 과열 보호 계전기.',
      function: '바이메탈 소자가 과전류의 열로 굽혀지면 트립 기구를 작동시켜 95·96 접점(NC)을 개방하고 97·98 접점(NO)을 닫습니다.',
      purpose: '3상 유도 전동기의 과부하 보호, 결상(1상 단선) 보호, 모터 소손 예방에 필수적으로 사용됩니다.',
      circuitRole: '전자 접촉기와 조합하여 모터 제어 회로를 구성합니다. 95·96 접점을 접촉기 코일 직렬에 삽입합니다.',
      specs: '정격 전류 범위 조정 가능(예: 4~6A), 접촉기 직결형, 수동/자동 복귀 선택, IEC 60947-4-1',
      caution: '트립 후 모터가 충분히 냉각된 뒤에 복귀(Reset)하세요. 즉시 복귀 반복은 모터 권선 소손의 원인이 됩니다.',
      svgIcon: `<svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="10" y="12" width="60" height="56" rx="5" fill="#2D2D2D" stroke="#392B58" stroke-width="2.5"/>
        <rect x="16" y="18" width="48" height="14" rx="3" fill="#392B58" stroke="#645E9D" stroke-width="1.5"/>
        <text x="40" y="28" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="6" font-weight="700" text-anchor="middle">THERMAL RELAY</text>
        <path d="M 24 36 Q 28 42 24 48 Q 28 54 24 60" fill="none" stroke="#E83030" stroke-width="3" stroke-linecap="round"/>
        <path d="M 40 36 Q 44 42 40 48 Q 44 54 40 60" fill="none" stroke="#E83030" stroke-width="3" stroke-linecap="round"/>
        <path d="M 56 36 Q 60 42 56 48 Q 60 54 56 60" fill="none" stroke="#E83030" stroke-width="3" stroke-linecap="round"/>
        <line x1="24" y1="62" x2="24" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="40" y1="62" x2="40" y2="72" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="56" y1="62" x2="56" y2="72" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        <text x="24" y="78" fill="#6C969D" font-size="5.5" text-anchor="middle">1</text>
        <text x="40" y="78" fill="#99D5C9" font-size="5.5" text-anchor="middle">95</text>
        <text x="56" y="78" fill="#6C969D" font-size="5.5" text-anchor="middle">2</text>
      </svg>`
    }
  , ...VOLTAIC_EXTRA_COMPONENTS],

  // 5 Main Circuit Learning Levels & Circuits
  learningLevels: [
    {
      levelId: 'beginner',
      badge: 'LEVEL 01',
      titleKo: '초급자 BEGINNER',
      summary: '전기 회로의 가장 기초인 전압, 전류, 저항의 흐름을 이해하고 첫 폐회로를 완성합니다.',
      coreConcepts: ['전압 (Voltage)', '전류 (Current)', '저항 (Resistance)', 'LED 극성 (Polarity)'],
      circuitCount: 4,
      tagColor: '#6C969D',
      representativeCircuitId: 'led-basic',
      topics: [
        'LED 조명 만들기',
        '버튼으로 LED 켜기',
        '직렬 회로 이해하기',
        '병렬 회로 이해하기'
      ],
      // 2D Vector Illustration for Beginner Card (Unique, Completed, Closed Loop)
      cardSvg: `<svg viewBox="0 0 380 200" width="100%" height="100%" class="circuit-card-svg">
        <rect width="380" height="200" fill="#F8FAFA" rx="10"/>
        <!-- Background Grid Subtlety -->
        <defs>
          <pattern id="grid-bg-1" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="380" height="200" fill="url(#grid-bg-1)" rx="10"/>
        
        <!-- Wire Paths (Unified Stroke, Realistic Closed Loop) -->
        <!-- Top Wire: Battery (+) to Switch -->
        <path d="M 85 65 L 140 65" fill="none" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Switch to Resistor -->
        <path d="M 180 65 L 230 65" fill="none" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Resistor to LED (+) -->
        <path d="M 285 65 L 315 65 L 315 110" fill="none" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <!-- LED (-) back to Battery (-) Return Wire -->
        <path d="M 315 140 L 315 155 L 65 155 L 65 115" fill="none" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        
        <!-- Component 1: 9V / 3V Battery -->
        <g transform="translate(45, 55)">
          <rect x="0" y="0" width="40" height="60" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <rect x="12" y="-6" width="16" height="6" rx="1.5" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
          <text x="20" y="24" fill="#645E9D" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700" text-anchor="middle">3V DC</text>
          <circle cx="12" cy="45" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
          <text x="12" y="47.5" fill="#392B58" font-size="8" font-weight="bold" text-anchor="middle">+</text>
          <circle cx="28" cy="45" r="4" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
          <text x="28" y="47.5" fill="#FFFFFF" font-size="8" font-weight="bold" text-anchor="middle">-</text>
        </g>
        
        <!-- Component 2: Tactile Button Switch -->
        <g transform="translate(140, 50)">
          <rect x="0" y="0" width="40" height="30" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <circle cx="20" cy="15" r="8" fill="#645E9D"/>
          <circle cx="20" cy="15" r="4" fill="#99D5C9"/>
          <text x="20" y="-6" fill="#392B58" font-family="'Noto Sans KR', sans-serif" font-size="9" font-weight="600" text-anchor="middle">스위치</text>
        </g>
        
        <!-- Component 3: 220Ω Resistor -->
        <g transform="translate(230, 56)">
          <rect x="0" y="0" width="55" height="18" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <line x1="12" y1="0" x2="12" y2="18" stroke="#645E9D" stroke-width="3"/>
          <line x1="22" y1="0" x2="22" y2="18" stroke="#645E9D" stroke-width="3"/>
          <line x1="32" y1="0" x2="32" y2="18" stroke="#6C969D" stroke-width="3"/>
          <line x1="42" y1="0" x2="42" y2="18" stroke="#99D5C9" stroke-width="2"/>
          <text x="27.5" y="-6" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="600" text-anchor="middle">220Ω</text>
        </g>
        
        <!-- Component 4: 5mm LED -->
        <g transform="translate(300, 105)">
          <path d="M 0 15 A 15 15 0 0 1 30 15 Z" fill="#99D5C9" stroke="#392B58" stroke-width="2"/>
          <rect x="-2" y="15" width="34" height="4" rx="1.5" fill="#645E9D" stroke="#392B58" stroke-width="1.5"/>
          <!-- Soft LED Glow Halo -->
          <circle cx="15" cy="8" r="18" fill="rgba(153, 213, 201, 0.25)"/>
          <text x="15" y="32" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700" text-anchor="middle">LED</text>
        </g>
        
        <!-- Flow Direction Indicators (Editorial Dots) -->
        <circle cx="110" cy="65" r="2.5" fill="#99D5C9"/>
        <circle cx="210" cy="65" r="2.5" fill="#99D5C9"/>
        <circle cx="190" cy="155" r="2.5" fill="#6C969D"/>
        
        <!-- Status Label -->
        <rect x="20" y="168" width="90" height="20" rx="4" fill="#6C969D" fill-opacity="0.15"/>
        <text x="65" y="182" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">CLOSED LOOP</text>
      </svg>`
    },

    {
      levelId: 'intermediate',
      badge: 'LEVEL 02',
      titleKo: '중급자 INTERMEDIATE',
      summary: '센서와 가변저항을 활용하여 주변 환경에 반응하고 출력을 가변하는 제어 회로를 구축합니다.',
      coreConcepts: ['저항 변화 (Resistance Variation)', '센서 감응 (Sensing)', '스위칭 제어 (Switching)'],
      circuitCount: 4,
      tagColor: '#645E9D',
      representativeCircuitId: 'cds-auto-light',
      topics: [
        '가변저항으로 LED 밝기 조절',
        'CDS 센서 자동 조명',
        '버튼과 부저 회로',
        '스위치로 모터 제어하기'
      ],
      // 2D Vector Illustration for Intermediate Card (Voltage Divider + Transistor Switch)
      cardSvg: `<svg viewBox="0 0 380 200" width="100%" height="100%" class="circuit-card-svg">
        <rect width="380" height="200" fill="#F8FAFA" rx="10"/>
        <defs>
          <pattern id="grid-bg-2" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="380" height="200" fill="url(#grid-bg-2)" rx="10"/>
        
        <!-- Main Power Rails -->
        <path d="M 40 45 L 340 45" fill="none" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M 40 165 L 340 165" fill="none" stroke="#6C969D" stroke-width="2.5" stroke-linecap="round"/>
        
        <!-- Power Labels -->
        <text x="35" y="38" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700">+5V VCC</text>
        <text x="35" y="180" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700">GND (0V)</text>
        
        <!-- Branch 1: CDS Sensor to Node A -->
        <path d="M 100 45 L 100 65" fill="none" stroke="#392B58" stroke-width="2"/>
        <path d="M 100 100 L 100 115" fill="none" stroke="#392B58" stroke-width="2"/>
        <!-- Branch 1: 10k Potentiometer to GND -->
        <path d="M 100 145 L 100 165" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Node A Connection to Transistor Base -->
        <circle cx="100" cy="115" r="3.5" fill="#645E9D"/>
        <path d="M 100 115 L 190 115" fill="none" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        
        <!-- CDS Sensor Component -->
        <g transform="translate(85, 65)">
          <circle cx="15" cy="15" r="14" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <path d="M 6 12 Q 10 9 15 12 T 24 12 Q 20 18 15 18 T 6 22" fill="none" stroke="#645E9D" stroke-width="1.6"/>
          <path d="M 2 4 L 7 9 M 7 9 L 4 9 M 7 9 L 7 6" stroke="#99D5C9" stroke-width="1.5" stroke-linecap="round"/>
          <text x="35" y="16" fill="#392B58" font-family="'Noto Sans KR', sans-serif" font-size="8" font-weight="600">CDS 광센서</text>
        </g>
        
        <!-- 10k Potentiometer Component -->
        <g transform="translate(82, 118)">
          <rect x="0" y="0" width="36" height="26" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <circle cx="18" cy="13" r="8" fill="#F8FAFA" stroke="#6C969D" stroke-width="1.5"/>
          <line x1="18" y1="8" x2="18" y2="14" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
          <text x="42" y="16" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600">10kΩ POT</text>
        </g>
        
        <!-- NPN Transistor Component -->
        <g transform="translate(190, 95)">
          <circle cx="20" cy="20" r="18" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <line x1="10" y1="12" x2="10" y2="28" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Base input -->
          <line x1="0" y1="20" x2="10" y2="20" stroke="#645E9D" stroke-width="2"/>
          <!-- Collector output -->
          <line x1="10" y1="15" x2="26" y2="8" stroke="#392B58" stroke-width="2"/>
          <!-- Emitter to GND with arrow -->
          <line x1="10" y1="25" x2="26" y2="32" stroke="#6C969D" stroke-width="2"/>
          <polygon points="26,32 20,29 23,26" fill="#6C969D"/>
          <text x="20" y="-4" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">NPN BJT</text>
        </g>
        
        <!-- Collector path up through Resistor and LED -->
        <path d="M 216 103 L 280 103 L 280 75" fill="none" stroke="#392B58" stroke-width="2"/>
        <path d="M 280 45 L 280 55" fill="none" stroke="#392B58" stroke-width="2"/>
        <!-- Emitter path down to GND -->
        <path d="M 216 127 L 240 127 L 240 165" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Resistor + LED in Branch 2 -->
        <g transform="translate(268, 55)">
          <rect x="0" y="0" width="24" height="18" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <text x="12" y="12" fill="#645E9D" font-size="7" font-weight="bold" text-anchor="middle">330Ω</text>
        </g>
        <g transform="translate(268, 80)">
          <path d="M 2 12 A 10 10 0 0 1 22 12 Z" fill="#99D5C9" stroke="#392B58" stroke-width="1.8"/>
          <circle cx="12" cy="7" r="12" fill="rgba(153, 213, 201, 0.3)"/>
        </g>
        
        <!-- Status Indicator -->
        <rect x="20" y="168" width="115" height="20" rx="4" fill="#645E9D" fill-opacity="0.15"/>
        <text x="77" y="182" fill="#645E9D" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">VOLTAGE DIVIDER</text>
      </svg>`
    },

    {
      levelId: 'advanced',
      badge: 'LEVEL 03',
      titleKo: '상급자 ADVANCED',
      summary: '제어 신호와 서보 모터, 센서, 피에조 부저를 조합하여 복합적인 물리 인터랙션을 제어합니다.',
      coreConcepts: ['제어 신호 (Control Signals)', '부품 조합 (Component Synergy)', '회로 응용 (Applied Systems)'],
      circuitCount: 4,
      tagColor: '#392B58',
      representativeCircuitId: 'button-servo',
      topics: [
        '센서를 활용한 자동 제어 회로',
        '버튼과 서보 모터 제어',
        '센서와 부저를 조합한 회로',
        '복합 회로 구성'
      ],
      // 2D Vector Illustration for Advanced Card (Micro/Signal Logic + Servo + Buzzer Alarm)
      cardSvg: `<svg viewBox="0 0 380 200" width="100%" height="100%" class="circuit-card-svg">
        <rect width="380" height="200" fill="#F8FAFA" rx="10"/>
        <defs>
          <pattern id="grid-bg-3" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="380" height="200" fill="url(#grid-bg-3)" rx="10"/>
        
        <!-- Central Logic / Controller MCU Block -->
        <g transform="translate(130, 45)">
          <rect x="0" y="0" width="90" height="95" rx="6" fill="#392B58" stroke="#2D0320" stroke-width="2"/>
          <text x="45" y="24" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">MCU CORE</text>
          <text x="45" y="38" fill="#E6EEF0" font-family="'Space Grotesk', sans-serif" font-size="7" text-anchor="middle">ATmega / Logic</text>
          <!-- Pin Labels -->
          <text x="8" y="58" fill="#99D5C9" font-family="monospace" font-size="7">D2 (IN)</text>
          <text x="8" y="78" fill="#6C969D" font-family="monospace" font-size="7">A0 (SENS)</text>
          <text x="52" y="58" fill="#99D5C9" font-family="monospace" font-size="7">PWM 9</text>
          <text x="52" y="78" fill="#645E9D" font-family="monospace" font-size="7">D8 (BUZ)</text>
        </g>
        
        <!-- Input Block: Button + Sensor on Left -->
        <path d="M 45 70 L 130 70" fill="none" stroke="#392B58" stroke-width="2" stroke-linecap="round"/>
        <circle cx="95" cy="70" r="3" fill="#99D5C9"/>
        <path d="M 45 110 L 130 110" fill="none" stroke="#6C969D" stroke-width="2" stroke-linecap="round"/>
        
        <g transform="translate(30, 55)">
          <rect x="0" y="0" width="30" height="26" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <circle cx="15" cy="13" r="5" fill="#645E9D"/>
          <text x="15" y="-5" fill="#392B58" font-family="'Noto Sans KR', sans-serif" font-size="8" font-weight="600" text-anchor="middle">트리거 버튼</text>
        </g>
        
        <!-- Output Block 1: Servo Motor (Top Right) -->
        <path d="M 220 70 L 260 70 L 260 55 L 285 55" fill="none" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Signal PWM pulse visual -->
        <path d="M 235 66 L 238 66 L 238 62 L 243 62 L 243 66 L 248 66" fill="none" stroke="#99D5C9" stroke-width="1.5"/>
        
        <g transform="translate(285, 35)">
          <rect x="0" y="0" width="55" height="36" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <circle cx="16" cy="18" r="8" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
          <circle cx="16" cy="18" r="3" fill="#FFFFFF"/>
          <line x1="16" y1="18" x2="36" y2="12" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/>
          <text x="27" y="46" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">SG90 SERVO</text>
        </g>
        
        <!-- Output Block 2: Piezo Buzzer (Bottom Right) -->
        <path d="M 220 110 L 285 110" fill="none" stroke="#645E9D" stroke-width="2" stroke-linecap="round"/>
        
        <g transform="translate(285, 95)">
          <circle cx="18" cy="18" r="16" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <circle cx="18" cy="18" r="6" fill="#2D0320"/>
          <path d="M 36 10 Q 42 18 36 26" fill="none" stroke="#99D5C9" stroke-width="1.8"/>
          <text x="18" y="46" fill="#645E9D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">BUZZER</text>
        </g>
        
        <!-- Ground / Power bus underneath -->
        <path d="M 70 160 L 310 160" fill="none" stroke="#6C969D" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="190" y="174" fill="#6C969D" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="600" text-anchor="middle">COMMON GND &amp; REGULATED 5V BUS</text>
        
        <!-- Status Indicator -->
        <rect x="20" y="168" width="125" height="20" rx="4" fill="#392B58" fill-opacity="0.12"/>
        <text x="82" y="182" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">PWM MOTOR + AUDIO</text>
      </svg>`
    },

    {
      levelId: 'expert',
      badge: 'LEVEL 04',
      titleKo: '전문가 EXPERT',
      summary: '전기 역학과 옴의 법칙 계산, 퓨즈 기반 전원 보호, 안정화 레귤레이터 및 고장 진단을 수행합니다.',
      coreConcepts: ['회로 설계 (Circuit Design)', '전기 계산 (Calculations)', '보호 및 문제 해결 (Protection & Debugging)'],
      circuitCount: 4,
      tagColor: '#2D0320',
      representativeCircuitId: 'fuse-protection',
      topics: [
        '전압과 전류 계산',
        '저항값 설계',
        '퓨즈를 활용한 보호 회로',
        '회로 오류 분석 및 진단'
      ],
      // 2D Vector Illustration for Expert Card (Fuse Protection + LM7805 Voltage Regulator + Dual Decoupling Caps + Test Points)
      cardSvg: `<svg viewBox="0 0 380 200" width="100%" height="100%" class="circuit-card-svg">
        <rect width="380" height="200" fill="#F8FAFA" rx="10"/>
        <defs>
          <pattern id="grid-bg-4" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="380" height="200" fill="url(#grid-bg-4)" rx="10"/>
        
        <!-- 12V DC Unregulated Input Line -->
        <path d="M 25 55 L 55 55" fill="none" stroke="#392B58" stroke-width="2.5" stroke-linecap="round"/>
        <text x="25" y="44" fill="#2D0320" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700">12V IN</text>
        
        <!-- Component 1: Quick-Blow Glass Fuse 1A -->
        <g transform="translate(55, 45)">
          <rect x="0" y="0" width="34" height="20" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/>
          <rect x="-3" y="-2" width="6" height="24" rx="1.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
          <rect x="31" y="-2" width="6" height="24" rx="1.5" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
          <path d="M 4 10 Q 17 4 30 10" fill="none" stroke="#99D5C9" stroke-width="2"/>
          <text x="17" y="-6" fill="#2D0320" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">FUSE 1A</text>
        </g>
        
        <!-- Trace from Fuse to Reverse Diode & Cap C1 -->
        <path d="M 95 55 L 140 55" fill="none" stroke="#392B58" stroke-width="2.5"/>
        <!-- Test Point 1 (TP1) -->
        <circle cx="115" cy="55" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="115" y="42" fill="#392B58" font-family="monospace" font-size="7" font-weight="bold" text-anchor="middle">TP1</text>
        
        <!-- Decoupling Cap C1 (100uF) to GND -->
        <path d="M 130 55 L 130 85" fill="none" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(122, 85)">
          <rect x="0" y="0" width="16" height="22" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <line x1="0" y1="5" x2="16" y2="5" stroke="#6C969D" stroke-width="2"/>
          <text x="8" y="17" fill="#645E9D" font-size="6" font-weight="bold" text-anchor="middle">C1</text>
        </g>
        <path d="M 130 107 L 130 145" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Component 2: LM7805 Linear Voltage Regulator -->
        <g transform="translate(160, 35)">
          <rect x="0" y="0" width="65" height="42" rx="4" fill="#392B58" stroke="#2D0320" stroke-width="2"/>
          <rect x="18" y="-6" width="30" height="6" fill="#6C969D" stroke="#392B58" stroke-width="1.5"/>
          <text x="32" y="22" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="700" text-anchor="middle">LM7805</text>
          <text x="32" y="34" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="7" text-anchor="middle">+5V REGULATOR</text>
        </g>
        <path d="M 140 55 L 160 55" fill="none" stroke="#392B58" stroke-width="2.5"/>
        
        <!-- Regulator GND Pin -->
        <path d="M 192 77 L 192 145" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Regulator VOUT Trace -->
        <path d="M 225 55 L 270 55" fill="none" stroke="#99D5C9" stroke-width="2.5"/>
        <!-- Test Point 2 (TP2) -->
        <circle cx="245" cy="55" r="4" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        <text x="245" y="42" fill="#392B58" font-family="monospace" font-size="7" font-weight="bold" text-anchor="middle">TP2 (+5.0V)</text>
        
        <!-- Decoupling Cap C2 (10uF) -->
        <path d="M 260 55 L 260 85" fill="none" stroke="#99D5C9" stroke-width="2"/>
        <g transform="translate(252, 85)">
          <rect x="0" y="0" width="16" height="22" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <text x="8" y="15" fill="#6C969D" font-size="6" font-weight="bold" text-anchor="middle">C2</text>
        </g>
        <path d="M 260 107 L 260 145" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Regulated 5V Rail Output -->
        <path d="M 270 55 L 345 55" fill="none" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        <text x="350" y="44" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="800">5.0V STABLE</text>
        
        <!-- Protection Zener / Diagnostic Load -->
        <g transform="translate(300, 75)">
          <rect x="0" y="0" width="22" height="18" rx="2" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/>
          <text x="11" y="12" fill="#392B58" font-size="7" font-weight="bold" text-anchor="middle">1kΩ</text>
        </g>
        <path d="M 311 55 L 311 75" fill="none" stroke="#99D5C9" stroke-width="2"/>
        <path d="M 311 93 L 311 110" fill="none" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(303, 110)">
          <path d="M 2 10 A 8 8 0 0 1 16 10 Z" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/>
        </g>
        <path d="M 311 120 L 311 145" fill="none" stroke="#6C969D" stroke-width="2"/>
        
        <!-- Master Heavy Ground Bus -->
        <path d="M 25 145 L 345 145" fill="none" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        <!-- Earth Ground Symbol -->
        <g transform="translate(192, 145)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#6C969D" stroke-width="2.5"/>
          <line x1="-12" y1="10" x2="12" y2="10" stroke="#6C969D" stroke-width="2.5"/>
          <line x1="-8" y1="14" x2="8" y2="14" stroke="#6C969D" stroke-width="2"/>
          <line x1="-4" y1="18" x2="4" y2="18" stroke="#6C969D" stroke-width="1.5"/>
        </g>
        
        <!-- Status Indicator -->
        <rect x="20" y="168" width="135" height="20" rx="4" fill="#2D0320" fill-opacity="0.12"/>
        <text x="87" y="182" fill="#2D0320" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">REGULATED / FUSE PROTECTED</text>
      </svg>`
    },

    {
      levelId: 'free-create',
      badge: 'SPECIAL',
      titleKo: '자유로 만들기 FREE CREATE',
      summary: '정형화된 가이드에서 벗어나 원하는 부품을 선택하고 나만의 창의적인 인터랙티브 회로를 조립합니다.',
      coreConcepts: ['원하는 부품 선택', '나만의 회로 구성', '회로 제작 추천', '다양한 회로 조합 시도'],
      circuitCount: '무제한 샌드박스',
      tagColor: '#99D5C9',
      isHighlight: true, // Visually highlighted card
      representativeCircuitId: 'custom-sandbox',
      topics: [
        '원하는 부품 드래그 & 선택',
        '상황별 최적 회로 자동 추천',
        '실시간 폐회로 유효성 검증',
        '나만의 맞춤형 BOM 견적 산출'
      ],
      // 2D Vector Illustration for Free Create Card (Modular Breadboard Grid with Snap Slots)
      cardSvg: `<svg viewBox="0 0 380 200" width="100%" height="100%" class="circuit-card-svg">
        <!-- Distinct Deep Dark Amethyst Background for Highlight Card -->
        <rect width="380" height="200" fill="#392B58" rx="10"/>
        
        <!-- Breadboard Pin Grid Pattern in Aqua -->
        <defs>
          <pattern id="bb-pins" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="1.5" fill="#6C969D" fill-opacity="0.6"/>
          </pattern>
        </defs>
        <rect x="15" y="15" width="350" height="170" rx="6" fill="#2D0320" stroke="#645E9D" stroke-width="1.5"/>
        <rect x="25" y="25" width="330" height="150" fill="url(#bb-pins)"/>
        
        <!-- Aqua Power Bus Strip on Breadboard -->
        <line x1="35" y1="35" x2="345" y2="35" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
        <line x1="35" y1="165" x2="345" y2="165" stroke="#6C969D" stroke-width="2" stroke-linecap="round"/>
        
        <!-- Modular Snap Slots with Glowing Wire Links -->
        <g transform="translate(50, 60)">
          <!-- Slot 1: Sensor Slot -->
          <rect x="0" y="0" width="60" height="60" rx="6" fill="#392B58" stroke="#99D5C9" stroke-width="2" stroke-dasharray="3 2"/>
          <text x="30" y="26" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">SLOT 01</text>
          <text x="30" y="42" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="9" font-weight="600" text-anchor="middle">센서/입력</text>
        </g>
        
        <!-- Dynamic Wire 1 to 2 -->
        <path d="M 110 90 Q 135 60 160 90" fill="none" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        
        <g transform="translate(160, 60)">
          <!-- Slot 2: Controller / Logic -->
          <rect x="0" y="0" width="60" height="60" rx="6" fill="#2D0320" stroke="#99D5C9" stroke-width="2.5"/>
          <text x="30" y="26" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">SLOT 02</text>
          <text x="30" y="42" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="9" font-weight="600" text-anchor="middle">연산/조절</text>
        </g>
        
        <!-- Dynamic Wire 2 to 3 -->
        <path d="M 220 90 Q 245 120 270 90" fill="none" stroke="#99D5C9" stroke-width="2.5" stroke-linecap="round"/>
        
        <g transform="translate(270, 60)">
          <!-- Slot 3: Actuator / Output -->
          <rect x="0" y="0" width="60" height="60" rx="6" fill="#392B58" stroke="#99D5C9" stroke-width="2" stroke-dasharray="3 2"/>
          <text x="30" y="26" fill="#99D5C9" font-family="'Space Grotesk', sans-serif" font-size="8" font-weight="700" text-anchor="middle">SLOT 03</text>
          <text x="30" y="42" fill="#FFFFFF" font-family="'Noto Sans KR', sans-serif" font-size="9" font-weight="600" text-anchor="middle">구동/액션</text>
        </g>
        
        <!-- Status Indicator Pill -->
        <rect x="130" y="145" width="120" height="22" rx="11" fill="#99D5C9"/>
        <text x="190" y="159" fill="#2D0320" font-family="'Space Grotesk', sans-serif" font-size="9" font-weight="800" text-anchor="middle">CREATE &amp; SIMULATE</text>
      </svg>`
    }
  ],

  // Detailed Circuits Data (Each circuit matches Requirement 6 Layout exactly)
  circuits: [
    {
      id: 'led-basic',
      name: 'LED 조명 만들기 (기본 점등 회로)',
      level: 'beginner',
      levelLabel: '초급자 BEGINNER',
      summary: '배터리의 양극에서 출발한 전류가 보호 저항을 지나 LED를 밝히고 음극으로 복귀하는 가장 완벽하고 직관적인 기초 폐회로입니다.',
      duration: '15분 소요',
      difficulty: '★☆☆☆☆',
      coreConcepts: ['폐회로(Closed Loop)', '순방향 전압(Vf)', '전류 제한 저항(Limiting Resistor)', 'LED 극성(Polarity)'],
      
      // Required Components (Part 3 of Detail Spec)
      components: [
        {
          name: '9V 배터리 (또는 3V 코인 전지)',
          spec: '9V 6F22 알카라인 또는 CR2032',
          role: '회로에 전위차를 부여하여 지속적인 직류 전류를 밀어주는 주 전원 공급원',
          qty: '1개'
        },
        {
          name: '고정 저항',
          spec: '330Ω~470Ω (1/4W)',
          role: 'LED가 허용 전류(20mA)를 초과하여 파손되지 않도록 전류를 일정하게 억제하는 전류 제한 보호기',
          qty: '1개'
        },
        {
          name: '5mm 고휘도 LED',
          spec: 'Green/Aqua, Vf = 2.2V, If = 20mA',
          role: '전기에너지를 아름다운 빛에너지로 직접 변환하여 회로 동작 상태를 시각화하는 반도체 광원',
          qty: '1개'
        },
        {
          name: '연결 전선 & 브레드보드',
          spec: '단심 점퍼 와이어 22AWG',
          role: '부품의 단자들을 물리적 손상 없이 견고하고 깔끔하게 연결해주는 전류의 이동 고속도로',
          qty: '1세트'
        }
      ],

      // Operating Principle (Part 5 of Detail Spec)
      operatingPrinciple: `배터리의 양극(+)에서 출발한 전하는 도선을 타고 이동하여 먼저 직렬 연결된 저항을 통과합니다. 
저항 내부의 탄소 피막을 통과하면서 옴의 법칙(V = I × R)에 의해 배터리의 9V 전압 중 약 6.8V가 저항 양단에 전압 강하(Voltage Drop)로 소모되고, 회로 전체를 흐르는 전류량은 약 20mA(0.02A)로 안전하게 제한됩니다.
이렇게 적정 수준으로 정류된 전류는 LED의 긴 다리(애노드, 양극)로 진입하여 반도체 접합면(P-N Junction)에서 전자와 정공의 재결합을 일으키며 2.2V의 순방향 전압을 소모하고 순수한 빛 에너지를 방출합니다.
빛을 낸 전류는 LED의 짧은 다리(캐소드, 음극)를 거쳐 다시 전선 경로를 따라 배터리의 음극(-)으로 막힘없이 복귀합니다. 이처럼 시작점부터 끝점까지 단선이나 누락 없이 완벽한 루프가 형성될 때 이를 '폐회로(Closed Loop)'라고 부르며, 지속적으로 안정적인 점등 상태를 유지합니다.`,

      // Assembly Steps (Part 6 of Detail Spec)
      assemblySteps: [
        {
          step: 1,
          title: '브레드보드 전원 라인 점검 및 배터리 클립 연결',
          desc: '브레드보드의 양쪽 붉은색(+) 레일에 배터리의 양극 빨간 선을, 파란색(-) 레일에 배터리의 음극 검은 선을 삽입합니다. 아직 배터리 스냅은 체결하지 않고 전원이 꺼진 상태에서 배선을 진행합니다.'
        },
        {
          step: 2,
          title: '보호 저항 삽입 (전류 제한)',
          desc: '330Ω 저항의 한쪽 다리를 (+) 전원 레일에 꽂고, 반대쪽 다리를 브레드보드 중앙의 임의의 단자 행(예: 10번 열 A핀)에 단단히 꽂습니다. 저항은 방향성이 없으므로 좌우 구분 없이 연결할 수 있습니다.'
        },
        {
          step: 3,
          title: 'LED 극성 확인 및 직렬 배치',
          desc: 'LED의 두 다리를 밝은 빛 아래에서 확인합니다. 더 긴 다리(양극, +)를 저항과 연결된 10번 열(예: 10번 열 B핀)에 꽂고, 더 짧은 다리(음극, -)를 다음 행인 11번 열에 꽂습니다.'
        },
        {
          step: 4,
          title: '접지선(GND) 루프 완성 및 전원 체결',
          desc: '점퍼 와이어를 사용하여 LED의 짧은 다리가 꽂힌 11번 열과 브레드보드의 파란색(-) 레일을 연결하여 폐회로를 완성합니다. 마지막으로 배터리 스냅을 체결하면 LED가 선명하게 켜집니다.'
        }
      ],

      // Precautions (Part 7 of Detail Spec)
      precautions: [
        'LED의 극성(긴 다리=양극, 짧은 다리=음극)이 바뀌면 다이오드의 역방향 차단 특성으로 인해 불이 들어오지 않습니다. (역전압이 5V를 크게 초과하면 소자가 영구 파손될 수 있습니다.)',
        '보호 저항을 생략하고 9V 배터리를 LED에 직접 연결하면 수백 mA의 과전류가 순식간에 흘러 LED 내부 본딩 와이어가 타버리거나 펑 소리와 함께 파열되므로 반드시 보호 저항을 직렬로 연결해야 합니다.',
        '배터리의 (+)극과 (-)극 전선이 부하(저항이나 LED) 없이 서로 직접 맞닿지 않도록 주의하세요. 이는 "단락(Short Circuit)" 상태로 배터리 급격 과열 및 화재를 유발합니다.'
      ],

      // Completed 2D Vector Illustration (Part 2 of Detail Spec)
      circuitSvg: `<svg viewBox="0 0 540 320" width="100%" height="100%" class="detail-circuit-svg">
        <rect width="540" height="320" fill="#F8FAFA" rx="12" stroke="#6C969D" stroke-width="1" stroke-opacity="0.3"/>
        <defs>
          <pattern id="detail-grid-1" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E6EEF0" stroke-width="0.8"/>
          </pattern>
        </defs>
        <rect width="540" height="320" fill="url(#detail-grid-1)" rx="12"/>
        
        <!-- Technical Spec Header Overlay -->
        <text x="30" y="35" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700">SCHEMATIC: LED-01 BASIC CLOSED LOOP</text>
        <text x="510" y="35" fill="#6C969D" font-family="monospace" font-size="10" text-anchor="end">DC 9.0V | 20.6mA | 330Ω</text>
        
        <!-- Positive Wire Trace (Battery + to Resistor) -->
        <path d="M 120 120 L 120 80 L 220 80" fill="none" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <!-- Resistor to LED Anode (+) -->
        <path d="M 290 80 L 390 80 L 390 120" fill="none" stroke="#392B58" stroke-width="3" stroke-linecap="round"/>
        <!-- LED Cathode (-) Return Trace to Battery (-) -->
        <path d="M 390 200 L 390 240 L 90 240 L 90 190" fill="none" stroke="#6C969D" stroke-width="3" stroke-linecap="round"/>
        
        <!-- Live Current Flow Arrows / Dots -->
        <circle cx="170" cy="80" r="3.5" fill="#99D5C9"/>
        <polygon points="175,80 167,76 167,84" fill="#99D5C9"/>
        <circle cx="340" cy="80" r="3.5" fill="#99D5C9"/>
        <polygon points="345,80 337,76 337,84" fill="#99D5C9"/>
        <circle cx="240" cy="240" r="3.5" fill="#6C969D"/>
        <polygon points="235,240 243,236 243,244" fill="#6C969D"/>
        
        <!-- Component 1: 9V Heavy Duty Battery -->
        <g transform="translate(70, 110)">
          <rect x="0" y="0" width="55" height="85" rx="6" fill="#FFFFFF" stroke="#392B58" stroke-width="2.5"/>
          <rect x="15" y="-10" width="25" height="10" rx="3" fill="#99D5C9" stroke="#392B58" stroke-width="2"/>
          <rect x="0" y="22" width="55" height="24" fill="#645E9D"/>
          <text x="27.5" y="38" fill="#FFFFFF" font-family="'Space Grotesk', sans-serif" font-size="11" font-weight="800" text-anchor="middle">VOLTAIC 9V</text>
          <!-- Positive / Negative Terminal Circles -->
          <circle cx="16" cy="65" r="6" fill="#99D5C9" stroke="#392B58" stroke-width="1.8"/>
          <text x="16" y="68.5" fill="#392B58" font-family="monospace" font-size="9" font-weight="bold" text-anchor="middle">+</text>
          <circle cx="39" cy="65" r="6" fill="#6C969D" stroke="#392B58" stroke-width="1.8"/>
          <text x="39" y="68.5" fill="#FFFFFF" font-family="monospace" font-size="9" font-weight="bold" text-anchor="middle">-</text>
          <text x="27.5" y="105" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700" text-anchor="middle">9V DC SOURCE</text>
        </g>
        
        <!-- Component 2: 330Ω Limiting Resistor -->
        <g transform="translate(220, 68)">
          <line x1="-15" y1="12" x2="0" y2="12" stroke="#392B58" stroke-width="2.5"/>
          <line x1="70" y1="12" x2="85" y2="12" stroke="#392B58" stroke-width="2.5"/>
          <rect x="0" y="0" width="70" height="24" rx="6" fill="#FFFFFF" stroke="#392B58" stroke-width="2.5"/>
          <!-- Color bands: Orange-Orange-Brown-Gold (330Ω 5%) -->
          <line x1="15" y1="0" x2="15" y2="24" stroke="#645E9D" stroke-width="4"/>
          <line x1="28" y1="0" x2="28" y2="24" stroke="#645E9D" stroke-width="4"/>
          <line x1="41" y1="0" x2="41" y2="24" stroke="#6C969D" stroke-width="4"/>
          <line x1="55" y1="0" x2="55" y2="24" stroke="#99D5C9" stroke-width="3"/>
          <text x="35" y="-12" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="11" font-weight="700" text-anchor="middle">R1: 330Ω (1/4W)</text>
          <text x="35" y="42" fill="#6C969D" font-family="'Noto Sans KR', sans-serif" font-size="9" text-anchor="middle">전류 제한 저항</text>
        </g>
        
        <!-- Component 3: 5mm High-Luminance LED -->
        <g transform="translate(370, 120)">
          <!-- Glowing Radial Light Dispersion -->
          <circle cx="20" cy="30" r="38" fill="rgba(153, 213, 201, 0.22)"/>
          <circle cx="20" cy="30" r="24" fill="rgba(153, 213, 201, 0.4)"/>
          <!-- LED Body -->
          <path d="M 5 45 A 22 22 0 0 1 35 45 Z" fill="#99D5C9" stroke="#392B58" stroke-width="2.5"/>
          <rect x="3" y="45" width="34" height="6" rx="2" fill="#645E9D" stroke="#392B58" stroke-width="2"/>
          <!-- Long Anode (+) Pin -->
          <line x1="12" y1="-40" x2="12" y2="45" stroke="#392B58" stroke-width="2.5"/>
          <!-- Cathode (-) Flat rim Short Pin -->
          <line x1="28" y1="51" x2="28" y2="80" stroke="#6C969D" stroke-width="2.5"/>
          <!-- Polarity Labels -->
          <text x="-8" y="10" fill="#392B58" font-family="monospace" font-size="10" font-weight="bold">+ Anode</text>
          <text x="45" y="70" fill="#6C969D" font-family="monospace" font-size="10" font-weight="bold">- Cathode</text>
          <!-- Radiating Light Rays -->
          <path d="M 40 18 L 52 10 M 52 10 L 46 10 M 52 10 L 52 16" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
          <path d="M 36 2 L 48 -6 M 48 -6 L 42 -6 M 48 -6 L 48 0" stroke="#99D5C9" stroke-width="2" stroke-linecap="round"/>
        </g>
        
        <!-- Technical Callout Box (Editorial Aesthetic) -->
        <g transform="translate(20, 275)">
          <rect x="0" y="0" width="500" height="32" rx="6" fill="#392B58" fill-opacity="0.06" stroke="#392B58" stroke-width="1" stroke-opacity="0.15"/>
          <text x="15" y="20" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="10" font-weight="700">OHM'S LAW PROOF:</text>
          <text x="145" y="20" fill="#645E9D" font-family="monospace" font-size="10">I = (V_supply - V_led) / R = (9.0V - 2.2V) / 330Ω = 20.6mA (OPTIMAL RANGE)</text>
        </g>
      </svg>`
    },

    {
      id: 'button-led',
      name: '버튼으로 LED 켜기 (순간 접점 제어)',
      level: 'beginner',
      levelLabel: '초급자 BEGINNER',
      summary: '누르는 순간에만 전류가 흐르는 푸시 버튼을 직렬로 연결하여 물리적 상호작용(터치)으로 조명을 제어하는 기초 제어 회로입니다.',
      duration: '15분 소요',
      difficulty: '★☆☆☆☆',
      coreConcepts: ['상시 개방(Normally Open)', '스위칭 접점', '순간 트리거', '인터랙션 피드백'],
      components: [
        { name: '9V 배터리', spec: '9V DC 전원', role: '전력 공급', qty: '1개' },
        { name: '4핀 택트 스위치', spec: 'Momentary Tact Switch 6x6mm', role: '기계적 누름에 의해 회로를 닫아 전류를 통전시키는 스위치', qty: '1개' },
        { name: '330Ω 보호 저항', spec: '1/4W 5%', role: 'LED 보호', qty: '1개' },
        { name: '5mm LED', spec: 'Aqua/White LED', role: '시각 피드백 발광', qty: '1개' }
      ],
      operatingPrinciple: '평상시 버튼 내부의 금속 돔 접점은 위로 솟아 있어 회로가 끊어진 개방 회로(Open Circuit) 상태로 전류가 흐르지 않습니다. 손가락으로 버튼을 누르면 돔이 눌려 마주보는 핀이 단락되어 폐회로가 형성되며, 이 순간 LED가 즉시 켜집니다.',
      assemblySteps: [
        { step: 1, title: '배터리 전원 라인 구성', desc: '배터리의 (+)극을 브레드보드 전원 레일에 연결합니다.' },
        { step: 2, title: '택트 스위치 연결', desc: '브레드보드 중앙 분리 홈에 걸쳐 4핀 스위치를 삽입하여 좌우 핀이 독립되도록 합니다.' },
        { step: 3, title: '저항 및 LED 직렬 연결', desc: '스위치 출력단에 330Ω 저항을 잇고, 저항 끝에 LED 긴 다리(+)를 연결합니다.' },
        { step: 4, title: 'GND 회로 연결 및 테스트', desc: 'LED 짧은 다리(-)를 배터리 (-)극에 연결한 뒤 버튼을 눌러 점등을 확인합니다.' }
      ],
      precautions: [
        '택트 스위치의 4핀 중 같은 축 핀은 내부에서 상시 연결되어 있으므로 올바른 스위칭 축을 확인하세요.',
        '스위치를 세게 내리누르면 브레드보드 내부 금속 클립이 헐거워질 수 있으니 부드럽게 누릅니다.'
      ],
      circuitSvg: `<svg viewBox="0 0 540 320" width="100%" height="100%" class="detail-circuit-svg">
        <rect width="540" height="320" fill="#F8FAFA" rx="12" stroke="#6C969D" stroke-width="1" stroke-opacity="0.3"/>
        <text x="30" y="35" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700">SCHEMATIC: TACTILE BUTTON CONTROL</text>
        <path d="M 100 130 L 100 80 L 170 80" fill="none" stroke="#392B58" stroke-width="3"/>
        <path d="M 230 80 L 290 80" fill="none" stroke="#392B58" stroke-width="3"/>
        <path d="M 350 80 L 420 80 L 420 130" fill="none" stroke="#392B58" stroke-width="3"/>
        <path d="M 420 190 L 420 240 L 70 240 L 70 190" fill="none" stroke="#6C969D" stroke-width="3"/>
        <g transform="translate(50, 120)"><rect width="50" height="70" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="25" y="40" fill="#645E9D" font-size="10" font-weight="bold" text-anchor="middle">9V DC</text></g>
        <g transform="translate(170, 60)"><rect width="60" height="40" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><circle cx="30" cy="20" r="10" fill="#645E9D"/><circle cx="30" cy="20" r="5" fill="#99D5C9"/><text x="30" y="-8" fill="#392B58" font-size="10" font-weight="bold" text-anchor="middle">PUSH BUTTON</text></g>
        <g transform="translate(290, 70)"><rect width="60" height="20" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="30" y="14" fill="#392B58" font-size="9" font-weight="bold" text-anchor="middle">330Ω</text></g>
        <g transform="translate(400, 130)"><path d="M 5 25 A 15 15 0 0 1 35 25 Z" fill="#99D5C9" stroke="#392B58" stroke-width="2"/><circle cx="20" cy="18" r="22" fill="rgba(153, 213, 201, 0.3)"/><text x="20" y="42" fill="#392B58" font-size="10" font-weight="bold" text-anchor="middle">LED</text></g>
      </svg>`
    },

    {
      id: 'cds-auto-light',
      name: 'CDS 센서 자동 조명 (스마트 어두움 감지등)',
      level: 'intermediate',
      levelLabel: '중급자 INTERMEDIATE',
      summary: '주변 조도에 따라 저항이 변하는 황화카드뮴(CDS) 광센서와 트랜지스터를 연동하여 방이 어두워지면 스스로 점등되는 스마트 무드등 회로입니다.',
      duration: '25분 소요',
      difficulty: '★★☆☆☆',
      coreConcepts: ['광도전 효과(Photoconductivity)', '전압 분배(Voltage Divider)', '트랜지스터 베이스 바이어스', '자동 센싱 스위칭'],
      components: [
        { name: '5V 또는 9V 전원', spec: '안정화 DC 전원', role: '센서 및 액추에이터 주 전력', qty: '1개' },
        { name: 'CDS 조도 센서 (GL5528)', spec: '명저항 10kΩ / 암저항 1MΩ', role: '빛의 양을 실시간 전기 저항값으로 변환', qty: '1개' },
        { name: '10kΩ 가변저항 (Potentiometer)', spec: 'Rotary Linear Type', role: '조명이 켜지는 어두움 기준점(임계치 감도) 조절', qty: '1개' },
        { name: 'NPN 범용 트랜지스터', spec: '2N2222 또는 2N3904', role: '센서의 미세 신호를 증폭하여 LED 주 전류를 개폐하는 전자식 스위치', qty: '1개' },
        { name: '330Ω 저항 & LED', spec: '5mm Warm White LED', role: '야간 자동 조명 출력 부하', qty: '1세트' }
      ],
      operatingPrinciple: `CDS 센서와 10kΩ 가변저항이 직렬로 연결되어 전압 분배기(Voltage Divider)를 구성합니다. 
주변이 밝을 때 CDS의 저항은 매우 낮아져(수백 옴) 트랜지스터 베이스로 인가되는 전압이 0.7V 미만으로 떨어집니다. 따라서 트랜지스터는 OFF 상태를 유지하고 LED는 꺼져 있습니다.
반면 방이 어두워지면 CDS 내부 저항이 수백 kΩ으로 급상승합니다. 이로 인해 중앙 분배 노드의 전압이 상승하여 0.7V를 넘어서는 순간 트랜지스터 베이스로 미세 전류가 흐르게 됩니다. 
트랜지스터는 즉시 컬렉터-에미터 경로를 도통(ON)시켜 큰 전류를 LED로 통과시키며 환하게 점등됩니다.`,
      assemblySteps: [
        { step: 1, title: '전원 레일 배치', desc: '5V VCC와 GND 라인을 브레드보드 상하단에 설정합니다.' },
        { step: 2, title: '전압 분배 회로(CDS + 가변저항) 결합', desc: 'CDS의 한 핀을 VCC에, 다른 핀을 10k 가변저항과 결합하고 가변저항 끝을 GND에 연결합니다.' },
        { step: 3, title: '트랜지스터 베이스 연결', desc: 'CDS와 저항의 사이 노드선을 NPN 트랜지스터의 중앙 핀(Base)에 연결합니다.' },
        { step: 4, title: '컬렉터 부하(LED) 및 에미터 접지 연결', desc: '트랜지스터의 컬렉터 핀에 LED 짧은 다리를, LED 긴 다리를 330Ω 저항을 통해 VCC에 연결하고 에미터를 접지합니다.' },
        { step: 5, title: '감도 조율', desc: '손으로 CDS 센서를 가려 어둡게 만든 상태에서 가변저항을 돌려 원하는 조도에서 불이 들어오도록 영점을 맞춥니다.' }
      ],
      precautions: [
        '트랜지스터의 세 다리(Emitter, Base, Collector) 핀맵을 거꾸로 꽂지 않도록 반원 평평한 면의 방향을 확인하세요.',
        '점등된 LED 불빛이 다시 CDS 센서로 들어가면 빛을 감지해 꺼졌다가 켜지는 "깜빡임 현상(Hunting)"이 생기므로 센서가 LED 빛을 직접 바라보지 않게 차광합니다.'
      ],
      circuitSvg: `<svg viewBox="0 0 540 320" width="100%" height="100%" class="detail-circuit-svg">
        <rect width="540" height="320" fill="#F8FAFA" rx="12" stroke="#6C969D" stroke-width="1" stroke-opacity="0.3"/>
        <text x="30" y="35" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700">SCHEMATIC: CDS DARK-TRIGGER AUTOMATIC LIGHT</text>
        <path d="M 50 60 L 490 60" fill="none" stroke="#392B58" stroke-width="2.5"/>
        <path d="M 50 260 L 490 260" fill="none" stroke="#6C969D" stroke-width="2.5"/>
        <path d="M 140 60 L 140 90" fill="none" stroke="#392B58" stroke-width="2"/>
        <path d="M 140 140 L 140 170" fill="none" stroke="#392B58" stroke-width="2"/>
        <path d="M 140 220 L 140 260" fill="none" stroke="#6C969D" stroke-width="2"/>
        <circle cx="140" cy="155" r="4" fill="#645E9D"/>
        <path d="M 140 155 L 260 155" fill="none" stroke="#645E9D" stroke-width="2.5"/>
        <g transform="translate(115, 90)"><circle cx="25" cy="25" r="22" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="25" y="29" fill="#392B58" font-size="9" font-weight="bold" text-anchor="middle">CDS</text></g>
        <g transform="translate(110, 170)"><rect width="60" height="45" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="30" y="26" fill="#6C969D" font-size="9" font-weight="bold" text-anchor="middle">10k POT</text></g>
        <g transform="translate(260, 125)"><circle cx="30" cy="30" r="28" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="30" y="34" fill="#392B58" font-size="9" font-weight="bold" text-anchor="middle">2N2222</text></g>
        <path d="M 290 135 L 390 135 L 390 115" fill="none" stroke="#392B58" stroke-width="2"/>
        <path d="M 390 60 L 390 85" fill="none" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(370, 85)"><rect width="40" height="25" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/><text x="20" y="16" fill="#392B58" font-size="8" font-weight="bold" text-anchor="middle">330Ω</text></g>
        <g transform="translate(370, 120)"><path d="M 5 25 A 15 15 0 0 1 35 25 Z" fill="#99D5C9" stroke="#392B58" stroke-width="2"/><circle cx="20" cy="18" r="22" fill="rgba(153, 213, 201, 0.3)"/></g>
        <path d="M 290 175 L 320 175 L 320 260" fill="none" stroke="#6C969D" stroke-width="2"/>
      </svg>`
    },

    {
      id: 'button-servo',
      name: '버튼과 서보 모터 제어 (정밀 각도 메커니즘)',
      level: 'advanced',
      levelLabel: '상급자 ADVANCED',
      summary: '사용자의 버튼 입력에 맞춰 0도와 90도, 180도 사이를 신속하고 정밀하게 오가는 서보 모터 물리 구동 메커니즘 회로입니다.',
      duration: '40분 소요',
      difficulty: '★★★☆☆',
      coreConcepts: ['PWM(펄스 폭 변조)', '피드백 각도 제어', '유도성 서지 전원 분리', '디바운싱(Debounce)'],
      components: [
        { name: '5V 2A 안정화 전원', spec: '모터 구동용 고전류 어댑터', role: '서보 기동 시 전압 강하를 방지하는 넉넉한 전력 공급', qty: '1개' },
        { name: '마이크로 서보 모터', spec: 'SG90 9g Mini Servo', role: '0~180도 회전축 물리 구동', qty: '1개' },
        { name: '모멘터리 푸시 버튼', spec: 'Tact Switch 4pin', role: '각도 전환 입력 신호 트리거', qty: '2개' },
        { name: '풀다운 저항 (10kΩ)', spec: '1/4W 5%', role: '신호 핀의 부유(Floating) 상태를 방지하여 노이즈 차단', qty: '2개' },
        { name: '신호 컨트롤러 / 마이크로프로세서', spec: '5V Logic Controller', role: '1ms~2ms 주기의 PWM 제어 펄스 생성', qty: '1개' }
      ],
      operatingPrinciple: `서보 모터는 20ms(50Hz) 주기로 반복되는 제어 펄스(PWM)의 High 신호 유지 시간에 따라 목표 각도를 결정합니다. 
High 신호가 1.0ms이면 0도, 1.5ms이면 90도(중립), 2.0ms이면 180도로 모터 내부 PID 제어기가 감속 기어축의 가변저항 값을 읽어가며 실시간 오차를 0으로 보정합니다. 
버튼을 누르면 풀다운 저항으로 접지되어 있던 디지털 핀이 5V HIGH로 전환되며, 컨트롤러가 이를 감지하여 해당 목표 각도의 펄스를 즉시 송출합니다.`,
      assemblySteps: [
        { step: 1, title: '공통 GND 및 전원 라인 분리', desc: '모터의 VCC와 로직 컨트롤러의 전원을 연결하되 접지선(GND)을 하나로 묶어 공통 기준 전위를 맞춥니다.' },
        { step: 2, title: '서보 3선 케이블 결선', desc: '서보 모터의 갈색(GND), 빨간색(VCC 5V), 주황색(PWM 신호핀 D9)을 올바르게 꽂습니다.' },
        { step: 3, title: '입력 버튼 및 10k 풀다운 저항 구성', desc: '버튼 한 단자를 5V에 연결하고, 다른 단자를 컨트롤러 D2핀 및 10k 저항을 통해 GND로 묶습니다.' },
        { step: 4, title: '회전 암 장착 및 시연', desc: '전원을 켜 모터가 초기 90도 위치로 자리 잡은 뒤 서보 혼(플라스틱 날개)을 결합하고 버튼을 눌러 테스트합니다.' }
      ],
      precautions: [
        '서보 모터는 구동 순간 최대 500mA 이상의 피크 전류를 소모합니다. USB 포트 전원만 사용할 경우 리셋될 수 있으므로 전원 바이패스 커패시터(100uF)를 병렬로 달아주는 것이 좋습니다.',
        '모터 동작 중 손으로 서보 혼을 강제로 억누르면 내부 나일론 기어의 이가 부러져 헛돌 수 있습니다.'
      ],
      circuitSvg: `<svg viewBox="0 0 540 320" width="100%" height="100%" class="detail-circuit-svg">
        <rect width="540" height="320" fill="#F8FAFA" rx="12" stroke="#6C969D" stroke-width="1" stroke-opacity="0.3"/>
        <text x="30" y="35" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700">SCHEMATIC: PWM SERVO MOTOR POSITION CONTROL</text>
        <g transform="translate(180, 80)"><rect width="110" height="120" rx="6" fill="#392B58" stroke="#2D0320" stroke-width="2"/><text x="55" y="35" fill="#99D5C9" font-size="11" font-weight="bold" text-anchor="middle">CONTROLLER</text><text x="55" y="55" fill="#FFFFFF" font-size="8" text-anchor="middle">PWM ENGINE</text><text x="15" y="85" fill="#99D5C9" font-size="8">D2 (IN)</text><text x="65" y="85" fill="#99D5C9" font-size="8">PWM 9</text></g>
        <path d="M 60 165 L 180 165" fill="none" stroke="#392B58" stroke-width="2.5"/>
        <g transform="translate(60, 140)"><rect width="45" height="35" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><circle cx="22" cy="17" r="7" fill="#645E9D"/><text x="22" y="-6" fill="#392B58" font-size="9" font-weight="bold" text-anchor="middle">BUTTON</text></g>
        <path d="M 290 165 L 370 165" fill="none" stroke="#99D5C9" stroke-width="3"/>
        <g transform="translate(370, 115)"><rect width="90" height="60" rx="5" fill="#FFFFFF" stroke="#392B58" stroke-width="2.5"/><circle cx="30" cy="30" r="14" fill="#6C969D"/><circle cx="30" cy="30" r="5" fill="#FFFFFF"/><line x1="30" y1="30" x2="70" y2="20" stroke="#99D5C9" stroke-width="4" stroke-linecap="round"/><text x="45" y="75" fill="#392B58" font-size="9" font-weight="bold" text-anchor="middle">SG90 SERVO</text></g>
      </svg>`
    },

    {
      id: 'fuse-protection',
      name: '퓨즈를 활용한 전원 보호 회로 (신뢰성 회로 설계)',
      level: 'expert',
      levelLabel: '전문가 EXPERT',
      summary: '외부 과전압, 역전압 극성 오삽입, 과부하 쇼트 발생 시 소중한 내부 부품들을 안전하게 격리 및 보호하는 산업용 수준의 보호 전원단 설계입니다.',
      duration: '50분 소요',
      difficulty: '★★★★☆',
      coreConcepts: ['급속 차단 퓨즈(Fast-blow Fuse)', '역극성 보호 다이오드(Schottky)', '선형 전압 레귤레이터', '디커플링 필터링'],
      components: [
        { name: '12V DC 어댑터 입력', spec: '12V 2A Switching Adapter', role: '시스템 입력 원천 전원', qty: '1개' },
        { name: '유리관 퓨즈 & 소켓', spec: '5x20mm 1A Fast-Acting', role: '1A 초과 전류 지속 시 0.1초 내 융단되어 전원 완전 차단', qty: '1개' },
        { name: '역전압 보호 쇼트키 다이오드', spec: '1N5819 (40V 1A, 낮은 Vf)', role: '극성을 거꾸로 꽂았을 때 전기가 거꾸로 흘러 칩이 타는 것을 원천 방지', qty: '1개' },
        { name: '선형 전압 레귤레이터 IC', spec: 'LM7805 TO-220', role: '불안정한 12V를 정밀하고 깨끗한 5.0V 직류 전압으로 강하 안정화', qty: '1개' },
        { name: '전해 커패시터 & 세라믹 커패시터', spec: '100uF 25V / 0.1uF 50V', role: '전원 스위칭 노이즈 흡수 및 과도 응답 안정성 확보', qty: '2개' }
      ],
      operatingPrinciple: `입력단에 유입된 12V 전원은 제일 먼저 1A 급속 차단 퓨즈를 거칩니다. 
회로 어딘가에 실수로 쇼트가 발생하여 순간 전류가 1A를 초과하면 퓨즈 내부의 아연 합금선이 줄열(I²R)에 의해 즉시 녹아내리며 물리적 개방 상태를 만들어 뒤쪽 회로를 보호합니다.
이어지는 쇼트키 다이오드는 0.3V의 극히 낮은 순방향 전압 강하만을 소모하며 역방향 전압이 인가되면 전류를 100% 차단합니다.
정류된 전원은 100uF 대용량 전해 커패시터를 통해 저주파 리플이 평활된 후 LM7805 전압 레귤레이터로 입력되어 오차 1% 미만의 정밀한 5.0V 직류로 안정화됩니다. 
출력단의 0.1uF 고주파 세라믹 커패시터는 미세한 스위칭 노이즈를 접지로 바이패스시켜 고감도 센서와 마이크로컨트롤러에 가장 깨끗한 에너지를 제공합니다.`,
      assemblySteps: [
        { step: 1, title: '퓨즈 소켓 직렬 배치', desc: 'DC 잭의 (+) 단자 바로 다음 라인에 퓨즈 홀더를 직렬로 연결하고 1A 퓨즈를 장착합니다.' },
        { step: 2, title: '쇼트키 다이오드 역극성 보호 결선', desc: '다이오드의 은색 띠(캐소드)가 레귤레이터 방향을 향하도록 순방향으로 배치합니다.' },
        { step: 3, title: '입력단 평활 커패시터 결합', desc: '100uF 전해 커패시터의 (+)를 다이오드 출력단에, (-)를 접지선에 극성을 확인하여 병렬 연결합니다.' },
        { step: 4, title: 'LM7805 레귤레이터 실장', desc: '1번 핀(Input)에 정류된 12V를, 2번 핀(GND)을 접지에, 3번 핀(Output)에서 5V를 추출합니다.' },
        { step: 5, title: '출력단 고주파 세라믹 캡 및 전원 테스트', desc: '0.1uF 세라믹 캡을 5V 출력과 GND 사이에 달고 멀티미터로 5.00V 출력 전압을 최종 검증합니다.' }
      ],
      precautions: [
        '전해 커패시터는 극성 소자입니다. (-) 극성 띠를 반대로 연결하면 내부 전해액이 끓어 캔이 터질 수 있으니 주의하세요.',
        'LM7805는 12V에서 5V로 강하하면서 전압 차(7V)에 전류를 곱한 만큼의 에너지를 열로 방출합니다. 200mA 이상 사용할 경우 알루미늄 방열판을 반드시 부착하세요.'
      ],
      circuitSvg: `<svg viewBox="0 0 540 320" width="100%" height="100%" class="detail-circuit-svg">
        <rect width="540" height="320" fill="#F8FAFA" rx="12" stroke="#6C969D" stroke-width="1" stroke-opacity="0.3"/>
        <text x="30" y="35" fill="#392B58" font-family="'Space Grotesk', sans-serif" font-size="12" font-weight="700">SCHEMATIC: INDUSTRIAL OVERCURRENT &amp; REGULATOR PROTECTION</text>
        <path d="M 40 90 L 80 90" fill="none" stroke="#392B58" stroke-width="3"/>
        <g transform="translate(80, 75)"><rect width="50" height="30" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><text x="25" y="19" fill="#2D0320" font-size="9" font-weight="bold" text-anchor="middle">FUSE 1A</text></g>
        <path d="M 130 90 L 170 90" fill="none" stroke="#392B58" stroke-width="3"/>
        <g transform="translate(170, 75)"><polygon points="0,5 0,25 25,15" fill="#645E9D" stroke="#392B58" stroke-width="2"/><line x1="25" y1="5" x2="25" y2="25" stroke="#392B58" stroke-width="3"/><text x="12" y="38" fill="#392B58" font-size="8" text-anchor="middle">1N5819</text></g>
        <path d="M 195 90 L 250 90" fill="none" stroke="#392B58" stroke-width="3"/>
        <g transform="translate(250, 60)"><rect width="80" height="60" rx="4" fill="#392B58" stroke="#2D0320" stroke-width="2"/><text x="40" y="30" fill="#99D5C9" font-size="10" font-weight="bold" text-anchor="middle">LM7805</text><text x="40" y="46" fill="#FFFFFF" font-size="8" text-anchor="middle">+5V REG</text></g>
        <path d="M 330 90 L 480 90" fill="none" stroke="#99D5C9" stroke-width="3"/>
        <text x="480" y="80" fill="#99D5C9" font-size="10" font-weight="bold" text-anchor="end">5.0V OUTPUT</text>
        <path d="M 40 230 L 480 230" fill="none" stroke="#6C969D" stroke-width="3"/>
        <text x="480" y="248" fill="#6C969D" font-size="10" font-weight="bold" text-anchor="end">COMMON GROUND</text>
        <path d="M 290 120 L 290 230" fill="none" stroke="#6C969D" stroke-width="2"/>
        <path d="M 225 90 L 225 150" fill="none" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(215, 150)"><rect width="20" height="30" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.8"/><text x="10" y="18" fill="#645E9D" font-size="7" font-weight="bold" text-anchor="middle">100u</text></g>
        <path d="M 225 180 L 225 230" fill="none" stroke="#6C969D" stroke-width="2"/>
      </svg>`
    }
  ],

  // Free Create Recommendation Goals (Requirement 8)
  freeCreateGoals: [
    {
      id: 'auto-night-light',
      title: '어두워지면 자동으로 켜지는 조명',
      category: '스마트 홈 / 환경 반응형',
      summary: '주변 조도를 감지하여 어두운 밤에만 부드럽게 켜지는 인테리어 무드 램프입니다.',
      difficulty: '중급 (Intermediate)',
      estimatedTime: '20분',
      requiredComponents: ['CDS 센서', '고정 저항 (10kΩ, 330Ω)', 'NPN 트랜지스터', 'LED', '9V 배터리'],
      corePrinciple: 'CDS 센서의 암저항 상승에 따른 전압 분배기 출력 전압 상승으로 트랜지스터 게이트 도통',
      svgBlueprint: `<svg viewBox="0 0 340 180" width="100%" height="100%">
        <rect width="340" height="180" fill="#F8FAFA" rx="8" stroke="#6C969D" stroke-width="1"/>
        <path d="M 30 40 L 310 40" stroke="#392B58" stroke-width="2"/>
        <path d="M 30 140 L 310 140" stroke="#6C969D" stroke-width="2"/>
        <g transform="translate(70, 50)"><circle cx="15" cy="15" r="14" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><text x="15" y="18" font-size="7" font-weight="bold" text-anchor="middle">CDS</text></g>
        <g transform="translate(160, 75)"><circle cx="18" cy="18" r="16" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><text x="18" y="21" font-size="7" font-weight="bold" text-anchor="middle">BJT</text></g>
        <g transform="translate(240, 60)"><path d="M 2 14 A 12 12 0 0 1 26 14 Z" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/><circle cx="14" cy="9" r="16" fill="rgba(153, 213, 201, 0.25)"/><text x="14" y="26" font-size="7" font-weight="bold" text-anchor="middle">LED</text></g>
      </svg>`
    },
    {
      id: 'button-dc-motor',
      title: '버튼을 누르면 움직이는 모터',
      category: '물리 동력 / 액추에이터 제어',
      summary: '스위치 트리거를 통해 직류 모터를 안전하게 기동시키고 플라이백 서지를 보호하는 기초 동력 회로입니다.',
      difficulty: '중급 (Intermediate)',
      estimatedTime: '25분',
      requiredComponents: ['푸시 버튼', 'DC 모터', '역방향 보호 다이오드', 'NPN 트랜지스터', '배터리'],
      corePrinciple: '스위치 신호로 대전류 트랜지스터를 구동하며 모터 역기전력을 다이오드로 소산',
      svgBlueprint: `<svg viewBox="0 0 340 180" width="100%" height="100%">
        <rect width="340" height="180" fill="#F8FAFA" rx="8" stroke="#6C969D" stroke-width="1"/>
        <path d="M 30 40 L 310 40" stroke="#392B58" stroke-width="2"/>
        <path d="M 30 140 L 310 140" stroke="#6C969D" stroke-width="2"/>
        <g transform="translate(60, 70)"><rect width="36" height="26" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><circle cx="18" cy="13" r="6" fill="#645E9D"/><text x="18" y="-4" font-size="7" font-weight="bold" text-anchor="middle">BTN</text></g>
        <g transform="translate(210, 60)"><rect width="45" height="40" rx="4" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><circle cx="22" cy="20" r="12" fill="#645E9D"/><text x="22" y="24" fill="#FFF" font-size="9" font-weight="bold" text-anchor="middle">M</text></g>
      </svg>`
    },
    {
      id: 'pot-led-dimmer',
      title: 'LED 밝기 조절 장치 (아날로그 디머)',
      category: '조명 연출 / 아날로그 가변',
      summary: '다이얼 노브를 부드럽게 돌려 빛의 밝기를 미세하게 조절하는 감성 무드 조명 컨트롤러입니다.',
      difficulty: '초급+ (Beginner Plus)',
      estimatedTime: '15분',
      requiredComponents: ['10kΩ 가변저항', '고정 저항 (220Ω)', 'LED', '배터리'],
      corePrinciple: '가변저항 와이퍼 위치에 따른 직렬 전체 저항값 변화로 회로 통과 전류량(mA) 조절',
      svgBlueprint: `<svg viewBox="0 0 340 180" width="100%" height="100%">
        <rect width="340" height="180" fill="#F8FAFA" rx="8" stroke="#6C969D" stroke-width="1"/>
        <path d="M 40 90 L 100 90" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(100, 70)"><circle cx="20" cy="20" r="18" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><line x1="20" y1="10" x2="20" y2="20" stroke="#99D5C9" stroke-width="2.5"/><text x="20" y="48" font-size="7" font-weight="bold" text-anchor="middle">10k POT</text></g>
        <path d="M 140 90 L 220 90" stroke="#99D5C9" stroke-width="2"/>
        <g transform="translate(220, 75)"><path d="M 2 15 A 12 12 0 0 1 26 15 Z" fill="#99D5C9" stroke="#392B58" stroke-width="1.5"/><circle cx="14" cy="9" r="16" fill="rgba(153, 213, 201, 0.3)"/></g>
        <path d="M 250 90 L 300 90" stroke="#6C969D" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'buzzer-alarm',
      title: '소리로 알림을 주는 부저 (비프 경보기)',
      category: '경보 시스템 / 청각 인터페이스',
      summary: '침입 감지 스위치나 버튼이 눌렸을 때 선명한 경보음을 발생시켜 위험을 알리는 오디오 알람 장치입니다.',
      difficulty: '초급 (Beginner)',
      estimatedTime: '15분',
      requiredComponents: ['피에조 부저', '슬라이드 스위치 또는 버튼', '배터리', '상태 표시 LED'],
      corePrinciple: '스위칭 접점 폐합 시 압전판에 직류 전압이 인가되어 내장 발진 주파수(2.3kHz)로 진동음 발생',
      svgBlueprint: `<svg viewBox="0 0 340 180" width="100%" height="100%">
        <rect width="340" height="180" fill="#F8FAFA" rx="8" stroke="#6C969D" stroke-width="1"/>
        <path d="M 40 90 L 110 90" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(110, 75)"><rect width="40" height="30" rx="3" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><text x="20" y="19" font-size="8" font-weight="bold" text-anchor="middle">SW</text></g>
        <path d="M 150 90 L 220 90" stroke="#392B58" stroke-width="2"/>
        <g transform="translate(220, 68)"><circle cx="22" cy="22" r="20" fill="#FFFFFF" stroke="#392B58" stroke-width="1.5"/><circle cx="22" cy="22" r="7" fill="#2D0320"/><text x="22" y="52" font-size="8" font-weight="bold" text-anchor="middle">BUZZER</text></g>
        <path d="M 265 90 L 310 90" stroke="#6C969D" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'servo-motion-arm',
      title: '서보 모터를 이용한 움직이는 장치 (키네틱 인터랙션)',
      category: '피지컬 컴퓨팅 / 키네틱 디자인',
      summary: '센서 감지 값에 반응하여 도어락을 열거나 날개를 퍼덕이는 정밀 각도 모션 키네틱 장치입니다.',
      difficulty: '상급 (Advanced)',
      estimatedTime: '45분',
      requiredComponents: ['서보 모터', '센서 입력 모듈', '5V 전원 레귤레이터', '제어 프로세서'],
      corePrinciple: '센서의 아날로그 전압을 PWM 듀티 사이클로 맵핑(Mapping)하여 서보의 회전축 각도와 일대일 동기화',
      svgBlueprint: `<svg viewBox="0 0 340 180" width="100%" height="100%">
        <rect width="340" height="180" fill="#F8FAFA" rx="8" stroke="#6C969D" stroke-width="1"/>
        <g transform="translate(60, 60)"><rect width="50" height="60" rx="4" fill="#392B58"/><text x="25" y="34" fill="#99D5C9" font-size="8" font-weight="bold" text-anchor="middle">INPUT</text></g>
        <path d="M 110 90 L 190 90" stroke="#99D5C9" stroke-width="2.5"/>
        <g transform="translate(190, 55)"><rect width="80" height="70" rx="5" fill="#FFFFFF" stroke="#392B58" stroke-width="2"/><circle cx="25" cy="35" r="14" fill="#6C969D"/><line x1="25" y1="35" x2="60" y2="25" stroke="#99D5C9" stroke-width="3" stroke-linecap="round"/><text x="40" y="80" font-size="8" font-weight="bold" text-anchor="middle">SERVO</text></g>
      </svg>`
    }
  ],

  // Initial My Work Projects (Requirement 9)
  sampleProjects: [
    {
      id: 'proj-01',
      title: '스마트 침대 무드등 프로토타입 v2',
      category: '중급자 INTERMEDIATE',
      updatedAt: '2026.11.16',
      progress: 100,
      status: '제작 완료 (Verified)',
      componentsCount: 5,
      notes: 'CDS 광센서와 가변저항 튜닝 완료. 방 불을 끄면 3초 내로 부드럽게 점등 확인.'
    },
    {
      id: 'proj-02',
      title: '초인종 알림 벨 & LED 피드백 시스템',
      category: '초급자 BEGINNER',
      updatedAt: '2026.11.14',
      progress: 75,
      status: '조립 중 (In Progress)',
      componentsCount: 4,
      notes: '버튼 입력 시 부저와 LED가 동시 작동하도록 병렬 배선 완료. 볼륨 조절 저항 추가 예정.'
    },
    {
      id: 'proj-03',
      title: '스마트 화분 토양 수분 & 서보 급수기',
      category: '상급자 ADVANCED',
      updatedAt: '2026.11.10',
      progress: 40,
      status: '설계 단계 (Schematic)',
      componentsCount: 7,
      notes: '수분 센서 아날로그 입력 값에 따른 서보 밸브 90도 회동 알고리즘 작성 중.'
    }
  ]
,
  stepLearnMissions: [
  {
    "id": "b1",
    "level": "beginner",
    "levelName": "BEGINNER — 초급자",
    "index": 1,
    "title": "LED 조명 만들기",
    "subtitle": "기본 폐회로 구성과 LED 점등",
    "concepts": [
      "전압(Voltage)",
      "전류(Current)",
      "보호 저항",
      "LED 극성",
      "폐회로(Closed Loop)"
    ],
    "summary": "배터리와 저항, LED를 전선으로 연결하여 안정적으로 빛을 내는 가장 기초적인 폐회로를 완성합니다.",
    "duration": "10분",
    "difficulty": "★☆☆☆☆",
    "principle": "전류는 배터리의 양극(+)에서 출발하여 전선을 타고 저항과 LED를 순서대로 통과한 후 음극(-)으로 복귀합니다. 단절 없는 완전한 폐회로(Closed Loop)가 형성될 때 비로소 전류가 흘러 LED가 점등됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전위차(전압)를 제공하여 전류를 공급하는 주 전원"
      },
      {
        "type": "resistor",
        "name": "330Ω 고정 저항",
        "spec": "330Ω 1/4W",
        "role": "LED가 허용 전류(20mA)를 초과해 파손되지 않도록 보호"
      },
      {
        "type": "led",
        "name": "5mm LED",
        "spec": "Green (Vf=2.2V)",
        "role": "전기에너지를 빛으로 변환하는 발광 소자"
      }
    ],
    "guideSteps": [
      "1. 9V 배터리의 양극(+) 단자를 330Ω 저항의 한쪽 단자에 전선으로 연결합니다.",
      "2. 저항의 반대쪽 단자를 LED의 긴 다리(애노드, +)에 연결합니다.",
      "3. LED의 짧은 다리(캐소드, -)를 배터리의 음극(-) 단자에 연결하여 폐회로를 완성합니다.",
      "4. [회로 실행 (RUN)] 버튼을 눌러 전류 흐름과 LED 점등을 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 120,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 290,
          "y": 130,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 460,
          "y": 190,
          "rot": 0,
          "val": "Green"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "폐회로(Closed Loop)가 완성되어 9V 전압에 330Ω 저항을 거쳐 약 20.6mA의 안전한 전류가 LED를 안정적으로 점등시켰습니다."
  },
  {
    "id": "b2",
    "level": "beginner",
    "levelName": "BEGINNER — 초급자",
    "index": 2,
    "title": "버튼으로 LED 켜기",
    "subtitle": "기계식 접점 스위칭 제어",
    "concepts": [
      "스위치(Switch)",
      "상시 개방(Normally Open)",
      "접점 연결",
      "수동 제어"
    ],
    "summary": "푸시 버튼 접점을 LED 회로에 직렬로 넣고 접점이 열리고 닫힐 때 회로 상태가 바뀌는 것을 확인합니다.",
    "duration": "15분",
    "difficulty": "★☆☆☆☆",
    "principle": "평상시 버튼 접점은 떨어져 있어 개방 회로(Open Circuit) 상태로 전류가 흐르지 않습니다. 작업 화면에서 푸시 버튼을 선택한 뒤 스위치 ON으로 접점을 닫으면 폐회로가 되어 LED가 켜지고, OFF로 바꾸면 다시 꺼집니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원 공급"
      },
      {
        "type": "push-button",
        "name": "푸시 버튼",
        "spec": "Tact Switch",
        "role": "물리적 누름에 의해 회로를 개폐하는 스위치"
      },
      {
        "type": "resistor",
        "name": "330Ω 고정 저항",
        "spec": "330Ω",
        "role": "LED 전류 제한"
      },
      {
        "type": "led",
        "name": "5mm LED",
        "spec": "Aqua LED",
        "role": "상태 시각화"
      }
    ],
    "guideSteps": [
      "1. 배터리(+) 단자를 푸시 버튼의 1번 단자에 연결합니다.",
      "2. 버튼의 반대쪽 접점(2A)을 330Ω 저항에 연결합니다. 4핀 버튼은 1A–1B와 2A–2B가 각각 내부 연결되고, 작업 화면에서 ON으로 바꾸면 두 쌍 사이가 이어집니다.",
      "3. 저항 출력을 LED 양극(+)에, LED 음극(-)을 배터리(-)에 연결합니다.",
      "4. 푸시 버튼을 선택하고 스위치 켜기 버튼을 눌러 ON으로 만든 다음 회로를 실행해 LED 점등을 확인합니다. 스위치를 OFF로 바꾸고 다시 실행해 회로가 끊기는 것도 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 100,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "btn-1",
          "type": "push-button",
          "x": 240,
          "y": 130,
          "rot": 0,
          "val": "BTN"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 380,
          "y": 130,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 500,
          "y": 190,
          "rot": 0,
          "val": "Aqua"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "btn-1",
          "toPin": 0
        },
        {
          "fromComp": "btn-1",
          "fromPin": 2,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "스위치를 통과하는 단일 직렬 경로를 통해 물리적 인터랙션으로 전류를 ON/OFF 제어할 수 있게 되었습니다."
  },
  {
    "id": "b3",
    "level": "beginner",
    "levelName": "BEGINNER — 초급자",
    "index": 3,
    "title": "직렬 회로 이해하기",
    "subtitle": "단일 전류 경로와 전압 분할",
    "concepts": [
      "직렬 회로(Series)",
      "전압 분배",
      "단일 전류",
      "상호 의존성"
    ],
    "summary": "2개의 LED와 저항을 단일 경로로 연결하여, 전류는 전체가 동일하게 흐르고 각 부품에 전압이 나뉘어 걸리는 특성을 배웁니다.",
    "duration": "15분",
    "difficulty": "★★☆☆☆",
    "principle": "직렬 회로에서는 전류가 흐를 수 있는 길이 오직 하나뿐입니다. 따라서 어느 한 부품이라도 끊어지면 회로 전체에 전류가 흐르지 않아 모든 LED가 동시에 소등됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원 공급"
      },
      {
        "type": "resistor",
        "name": "220Ω 저항",
        "spec": "220Ω",
        "role": "직렬 전류 제한"
      },
      {
        "type": "led",
        "name": "LED 1 (Green)",
        "spec": "Vf=2.2V",
        "role": "직렬 첫 번째 부하"
      },
      {
        "type": "led",
        "name": "LED 2 (Aqua)",
        "spec": "Vf=2.2V",
        "role": "직렬 두 번째 부하"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)에서 220Ω 저항으로 연결합니다.",
      "2. 저항에서 첫 번째 LED의 양극(+)으로 연결합니다.",
      "3. 첫 번째 LED의 음극(-)에서 두 번째 LED의 양극(+)으로 연결합니다.",
      "4. 두 번째 LED의 음극(-)을 배터리(-)로 연결하여 단일 직렬 루프를 완성합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 90,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 220,
          "y": 130,
          "rot": 0,
          "val": "220Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 350,
          "y": 130,
          "rot": 0,
          "val": "LED1"
        },
        {
          "id": "led-2",
          "type": "led",
          "x": 480,
          "y": 190,
          "rot": 0,
          "val": "LED2"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "led-2",
          "toPin": 0
        },
        {
          "fromComp": "led-2",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "직렬 연결 시 각 LED에 약 2.2V씩 총 4.4V가 분배되고, 220Ω 저항에 약 4.6V가 걸려 안정적으로 두 LED가 동시 점등되었습니다."
  },
  {
    "id": "b4",
    "level": "beginner",
    "levelName": "BEGINNER — 초급자",
    "index": 4,
    "title": "병렬 회로 이해하기",
    "subtitle": "독립 분기 경로와 동일 전압 인가",
    "concepts": [
      "병렬 회로(Parallel)",
      "키르히호프 전류 법칙(KCL)",
      "독립 구동",
      "동일 전압"
    ],
    "summary": "2개의 독립된 분기 경로를 만들어 하나의 전원에서 두 LED가 서로 간섭 없이 독립적으로 최대 밝기로 점등되도록 구성합니다.",
    "duration": "15분",
    "difficulty": "★★☆☆☆",
    "principle": "병렬 회로에서는 전원 양단 전압이 모든 분기 라인에 동일하게(9V) 그대로 걸립니다. 한쪽 LED 라인이 끊어져도 다른 분기 라인은 영향을 받지 않고 계속 점등됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원 공급"
      },
      {
        "type": "resistor",
        "name": "저항 1 (330Ω)",
        "spec": "330Ω",
        "role": "분기 1 전류 제한"
      },
      {
        "type": "led",
        "name": "LED 1",
        "spec": "Green",
        "role": "분기 1 독립 광원"
      },
      {
        "type": "resistor",
        "name": "저항 2 (330Ω)",
        "spec": "330Ω",
        "role": "분기 2 전류 제한"
      },
      {
        "type": "led",
        "name": "LED 2",
        "spec": "Aqua",
        "role": "분기 2 독립 광원"
      }
    ],
    "guideSteps": [
      "1. 배터리(+) 단자를 분기 노드로 삼아 저항 1과 저항 2의 입력단에 각각 연결합니다.",
      "2. 저항 1의 출력을 LED 1(+)에, 저항 2의 출력을 LED 2(+)에 연결합니다.",
      "3. LED 1(-)와 LED 2(-)를 하나로 묶어 배터리(-)에 연결하여 병렬 분기를 완성합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 240,
          "y": 110,
          "rot": 0,
          "val": "R1"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 410,
          "y": 110,
          "rot": 0,
          "val": "LED1"
        },
        {
          "id": "res-2",
          "type": "resistor",
          "x": 240,
          "y": 240,
          "rot": 0,
          "val": "R2"
        },
        {
          "id": "led-2",
          "type": "led",
          "x": 410,
          "y": 240,
          "rot": 0,
          "val": "LED2"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-2",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "res-2",
          "fromPin": 1,
          "toComp": "led-2",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "led-2",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "배터리에서 공급된 총 전류가 두 분기 라인으로 나뉘어 흐르며, 각 LED는 독립적으로 밝은 빛을 발산합니다."
  },
  {
    "id": "i1",
    "level": "intermediate",
    "levelName": "INTERMEDIATE — 중급자",
    "index": 1,
    "title": "가변저항으로 LED 밝기 조절",
    "subtitle": "아날로그 저항 변화와 조명 디밍",
    "concepts": [
      "가변저항(Potentiometer)",
      "연속적 저항 변화",
      "전류 가변",
      "아날로그 디머"
    ],
    "summary": "10kΩ 가변저항의 노브를 돌려 회로 전체의 합성 저항을 변경함으로써 LED 밝기를 부드럽게 조절하는 아날로그 디머를 구현합니다.",
    "duration": "20분",
    "difficulty": "★★☆☆☆",
    "principle": "가변저항 내부의 슬라이더 위치에 따라 0Ω에서 10kΩ까지 저항이 연속적으로 변합니다. 옴의 법칙(I = V / R)에 따라 저항이 커지면 전류가 줄어 LED가 어두워지고, 저항이 작아지면 전류가 늘어 밝아집니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원 공급"
      },
      {
        "type": "potentiometer",
        "name": "10kΩ 가변저항",
        "spec": "Rotary Linear",
        "role": "저항값 연속 조절기"
      },
      {
        "type": "resistor",
        "name": "220Ω 고정 저항",
        "spec": "220Ω",
        "role": "가변저항이 0Ω일 때의 최소 안전 보호 저항"
      },
      {
        "type": "led",
        "name": "5mm LED",
        "spec": "High-Bright LED",
        "role": "밝기 변화 표시기"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 10kΩ 가변저항의 1번 단자에 연결합니다.",
      "2. 가변저항의 중앙 2번(와이퍼) 단자를 220Ω 고정 저항에 연결합니다.",
      "3. 고정 저항을 LED 양극(+)에, LED 음극(-)을 배터리(-)에 연결합니다.",
      "4. 회로를 실행한 후 가변저항 노브를 마우스로 회전시켜 밝기가 실시간 변화하는 것을 관찰합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 90,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "pot-1",
          "type": "potentiometer",
          "x": 230,
          "y": 130,
          "rot": 0,
          "val": "10k"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 380,
          "y": 130,
          "rot": 0,
          "val": "220Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 500,
          "y": 190,
          "rot": 0,
          "val": "LED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "pot-1",
          "toPin": 0
        },
        {
          "fromComp": "pot-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "고정 보호 저항과 가변저항을 결합하여 쇼트 위험 없이 2mA~20mA 사이의 안전한 아날로그 조명 밝기 제어를 완성했습니다."
  },
  {
    "id": "i2",
    "level": "intermediate",
    "levelName": "INTERMEDIATE — 중급자",
    "index": 2,
    "title": "CDS 센서 자동 조명",
    "subtitle": "광도전 효과 기반 스마트 야간등",
    "concepts": [
      "CDS 센서(LDR)",
      "광도전 효과",
      "전압 분배기",
      "센서 감응 스위칭"
    ],
    "summary": "주변 조도에 따라 저항이 변하는 황화카드뮴(CDS) 광센서를 전압 분배 회로에 배치하여 어두워지면 스스로 켜지는 조명을 만듭니다.",
    "duration": "25분",
    "difficulty": "★★★☆☆",
    "principle": "밝은 곳에서는 CDS 센서의 저항이 수백 옴으로 매우 낮아 전류가 접지로 빠져나가지만, 어두워지면 저항이 1MΩ 이상으로 급상승하여 LED 경로로 전류가 집중되어 자동으로 점등됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원 공급"
      },
      {
        "type": "cds-sensor",
        "name": "CDS 조도 센서",
        "spec": "GL5528",
        "role": "빛 감지 저항 소자"
      },
      {
        "type": "potentiometer",
        "name": "10kΩ 감도 가변저항",
        "spec": "10kΩ",
        "role": "점등 감도 조절"
      },
      {
        "type": "resistor",
        "name": "330Ω 저항",
        "spec": "330Ω",
        "role": "LED 보호"
      },
      {
        "type": "led",
        "name": "5mm LED",
        "spec": "Warm White",
        "role": "야간 조명 출력"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 CDS 센서의 한 핀과 LED 보호 라인에 연결합니다.",
      "2. CDS 센서의 반대 핀을 10k 가변저항에 연결하여 전압 분배기를 구성합니다.",
      "3. 분배 노드 신호로 LED 제어 라인을 형성하고 접지(-)를 연결합니다.",
      "4. 시뮬레이션에서 [주변 조도 슬라이더]를 어둡게 조절하여 자동으로 불이 들어오는지 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "cds-1",
          "type": "cds-sensor",
          "x": 230,
          "y": 110,
          "rot": 0,
          "val": "CDS"
        },
        {
          "id": "pot-1",
          "type": "potentiometer",
          "x": 230,
          "y": 240,
          "rot": 0,
          "val": "10k"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 390,
          "y": 140,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 500,
          "y": 190,
          "rot": 0,
          "val": "NightLight"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "cds-1",
          "toPin": 0
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "pot-1",
          "toPin": 0
        },
        {
          "fromComp": "pot-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "빛의 유무를 감지하여 인간의 조작 없이도 환경 변화에 지능적으로 반응하는 기초 센서 자동화 시스템을 완성했습니다."
  },
  {
    "id": "i3",
    "level": "intermediate",
    "levelName": "INTERMEDIATE — 중급자",
    "index": 3,
    "title": "버튼과 부저 회로",
    "subtitle": "청각적 오디오 알람 시스템",
    "concepts": [
      "피에조 부저(Piezo Buzzer)",
      "압전 세라믹 진동",
      "순간 트리거",
      "사운드 피드백"
    ],
    "summary": "누르면 2.3kHz 가청 주파수 비프음과 LED 경보가 함께 작동하는 호출 알림 벨 회로를 구성합니다.",
    "duration": "20분",
    "difficulty": "★★☆☆☆",
    "principle": "피에조 부저는 전압이 인가되면 내부 압전 세라믹 판이 고속으로 진동하여 공기 파동(소리)을 생성합니다. 버튼 접점을 닫는 순간 전원이 직류 부저에 공급되어 뚜렷한 경보음을 방출합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원"
      },
      {
        "type": "push-button",
        "name": "푸시 버튼",
        "spec": "Tact Switch",
        "role": "호출 벨 트리거"
      },
      {
        "type": "piezo-buzzer",
        "name": "피에조 부저",
        "spec": "Active 5V~9V",
        "role": "소리 발생"
      },
      {
        "type": "resistor",
        "name": "330Ω 저항",
        "spec": "330Ω",
        "role": "LED 보호"
      },
      {
        "type": "led",
        "name": "LED",
        "spec": "Red",
        "role": "시각 알람"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 푸시 버튼의 입력단에 연결합니다.",
      "2. 버튼 출력단에서 피에조 부저(+)와 저항-LED 라인을 병렬로 분기합니다.",
      "3. 부저(-)와 LED(-)를 배터리(-)에 연결하여 완성합니다.",
      "4. 실행 후 버튼을 누르면 브라우저 스피커에서 실제 비프음이 연주되는 것을 청취합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "btn-1",
          "type": "push-button",
          "x": 220,
          "y": 160,
          "rot": 0,
          "val": "BTN"
        },
        {
          "id": "buz-1",
          "type": "piezo-buzzer",
          "x": 380,
          "y": 110,
          "rot": 0,
          "val": "Buzzer"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 380,
          "y": 230,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 500,
          "y": 230,
          "rot": 0,
          "val": "RedLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "btn-1",
          "toPin": 0
        },
        {
          "fromComp": "btn-1",
          "fromPin": 1,
          "toComp": "buz-1",
          "toPin": 0
        },
        {
          "fromComp": "btn-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "buz-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "소리와 빛이 동시에 작동하여 시각과 청각을 모두 활용하는 멀티모달 알림 인터페이스를 구현했습니다."
  },
  {
    "id": "i4",
    "level": "intermediate",
    "levelName": "INTERMEDIATE — 중급자",
    "index": 4,
    "title": "스위치로 모터 제어하기",
    "subtitle": "전자기력을 이용한 회전 동력 제어",
    "concepts": [
      "DC 모터(Brushed Motor)",
      "로런츠 전자기력",
      "지속형 스위치",
      "기계적 동력 변환"
    ],
    "summary": "슬라이드 스위치로 직류 모터의 전원을 개폐하여 날개가 회전하는 기초 전동 팬 구동 회로를 완성합니다.",
    "duration": "20분",
    "difficulty": "★★☆☆☆",
    "principle": "자기장 내부의 코일에 직류 전류가 흐르면 플레밍의 왼손 법칙에 따라 전자기 회전 토크가 발생합니다. 슬라이드 스위치를 ON으로 밀면 폐회로가 유지되어 모터가 고속 회전합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "6V 또는 9V 배터리",
        "spec": "DC 전원",
        "role": "동력 공급원"
      },
      {
        "type": "slide-switch",
        "name": "슬라이드 스위치",
        "spec": "SPDT",
        "role": "지속형 모드 스위치"
      },
      {
        "type": "dc-motor",
        "name": "DC 130 모터",
        "spec": "3V~6V 150mA",
        "role": "회전 운동 액추에이터"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 슬라이드 스위치 중앙 공통(COM) 단자에 연결합니다.",
      "2. 스위치의 ON 출력 단자를 DC 모터의 (+) 단자에 연결합니다.",
      "3. 모터의 (-) 단자를 배터리(-)에 연결합니다.",
      "4. 실행 후 스위치를 토글하여 모터 팬이 힘차게 회전하는 모습을 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 100,
          "y": 190,
          "rot": 0,
          "val": "6V"
        },
        {
          "id": "sw-1",
          "type": "slide-switch",
          "x": 260,
          "y": 140,
          "rot": 0,
          "val": "Switch"
        },
        {
          "id": "mot-1",
          "type": "dc-motor",
          "x": 440,
          "y": 160,
          "rot": 0,
          "val": "Motor"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "sw-1",
          "toPin": 0
        },
        {
          "fromComp": "sw-1",
          "fromPin": 1,
          "toComp": "mot-1",
          "toPin": 0
        },
        {
          "fromComp": "mot-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "빛과 소리에 이어 기계적 회전 동력을 만들어내는 액추에이터 제어의 기본 메커니즘을 습득했습니다."
  },
  {
    "id": "a1",
    "level": "advanced",
    "levelName": "ADVANCED — 상급자",
    "index": 1,
    "title": "센서를 활용한 자동 제어 회로",
    "subtitle": "환경 감응형 듀얼 알람 시스템",
    "concepts": [
      "센서 신호 라우팅",
      "임계치 비교",
      "다중 액추에이터",
      "폐쇄형 제어"
    ],
    "summary": "CDS 센서와 가변저항으로 주변 밝기를 실시간 감지하여 어두워지면 조명과 함께 경보 부저를 동시에 작동시키는 보안 방범 회로를 구성합니다.",
    "duration": "30분",
    "difficulty": "★★★☆☆",
    "principle": "센서 분기 노드에서 감지된 전압 신호가 기준치를 넘어설 때, LED 조명 라인과 피에조 부저 라인이 동시에 활성화되는 다중 부하 제어 구조를 이룹니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "주 전력 공급"
      },
      {
        "type": "cds-sensor",
        "name": "CDS 센서",
        "spec": "조도 감지",
        "role": "입력 감지기"
      },
      {
        "type": "potentiometer",
        "name": "10k 가변저항",
        "spec": "10kΩ",
        "role": "감도 조절기"
      },
      {
        "type": "piezo-buzzer",
        "name": "부저",
        "spec": "Audio Output",
        "role": "침입 경보음"
      },
      {
        "type": "led",
        "name": "비상 LED",
        "spec": "Red",
        "role": "비상 점등"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)에서 CDS 센서와 부하 입력 레일로 전원을 공급합니다.",
      "2. CDS 센서와 10k 가변저항으로 기준 전압 분배기를 구성합니다.",
      "3. 제어 신호선을 부저(+)와 보호 저항을 거친 LED(+)에 병렬 연결합니다.",
      "4. 접지(-)를 묶어 회로를 실행하고 조도를 조절하여 듀얼 알람 동작을 검증합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "cds-1",
          "type": "cds-sensor",
          "x": 220,
          "y": 100,
          "rot": 0,
          "val": "CDS"
        },
        {
          "id": "pot-1",
          "type": "potentiometer",
          "x": 220,
          "y": 240,
          "rot": 0,
          "val": "10k"
        },
        {
          "id": "buz-1",
          "type": "piezo-buzzer",
          "x": 390,
          "y": 100,
          "rot": 0,
          "val": "Buzzer"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 390,
          "y": 220,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 510,
          "y": 220,
          "rot": 0,
          "val": "AlarmLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "cds-1",
          "toPin": 0
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "pot-1",
          "toPin": 0
        },
        {
          "fromComp": "pot-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "buz-1",
          "toPin": 0
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "buz-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "하나의 센서 입력 신호로 서로 다른 특성을 가진 두 액추에이터(빛과 소리)를 유기적으로 제어하는 복합 시스템을 구축했습니다."
  },
  {
    "id": "a2",
    "level": "advanced",
    "levelName": "ADVANCED — 상급자",
    "index": 2,
    "title": "버튼과 서보 모터 제어",
    "subtitle": "정밀 각도 위치 제어 메커니즘",
    "concepts": [
      "서보 모터(Servo Motor)",
      "PWM 펄스 신호",
      "각도 변위(0~180°)",
      "키네틱 제어"
    ],
    "summary": "버튼을 눌러 0도에서 90도, 180도로 서보 모터의 혼(Horn)이 정확한 각도로 회전하는 스마트 도어락 빗장 메커니즘을 구현합니다.",
    "duration": "35분",
    "difficulty": "★★★☆☆",
    "principle": "서보 모터는 VCC, GND 전원과 더불어 제어 펄스(PWM) 신호를 입력받습니다. 버튼 입력 시 펄스 폭이 전환되어 모터 내부 감속 기어와 피드백 저항이 정확한 목표 각도를 찾아 안착합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "6V 안정화 배터리",
        "spec": "6V 1A",
        "role": "모터 구동 전력"
      },
      {
        "type": "push-button",
        "name": "트리거 버튼",
        "spec": "4pin Switch",
        "role": "각도 전환 입력"
      },
      {
        "type": "servo-motor",
        "name": "서보 모터 SG90",
        "spec": "0~180도 정밀 모터",
        "role": "물리 각도 회동"
      },
      {
        "type": "resistor",
        "name": "10k 풀다운 저항",
        "spec": "10kΩ",
        "role": "신호 노이즈 방지"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 서보 모터 VCC(붉은선)와 버튼 입력단에 연결합니다.",
      "2. 배터리(-)를 서보 모터 GND(갈색선)에 연결하여 공통 전위를 맞춥니다.",
      "3. 버튼 출력단을 서보 모터 Signal(주황선)과 10k 풀다운 저항에 연결합니다.",
      "4. 회로 실행 후 버튼을 클릭하여 서보 혼이 0도에서 90도, 180도로 부드럽게 회전하는 것을 관찰합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 90,
          "y": 190,
          "rot": 0,
          "val": "6V"
        },
        {
          "id": "btn-1",
          "type": "push-button",
          "x": 250,
          "y": 120,
          "rot": 0,
          "val": "BTN"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 250,
          "y": 240,
          "rot": 0,
          "val": "10k"
        },
        {
          "id": "srv-1",
          "type": "servo-motor",
          "x": 440,
          "y": 160,
          "rot": 0,
          "val": "SG90"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "btn-1",
          "toPin": 0
        },
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "srv-1",
          "toPin": 0
        },
        {
          "fromComp": "btn-1",
          "fromPin": 1,
          "toComp": "srv-1",
          "toPin": 2
        },
        {
          "fromComp": "btn-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "srv-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "단순 회전이 아닌 물리적 위치(각도)를 사용자가 프로그래밍하듯 제어하는 피지컬 컴퓨팅 메커니즘을 완성했습니다."
  },
  {
    "id": "a3",
    "level": "advanced",
    "levelName": "ADVANCED — 상급자",
    "index": 3,
    "title": "센서와 부저를 조합한 회로",
    "subtitle": "환경 임계치 기반 오디오 경보 시스템",
    "concepts": [
      "센서 인터페이싱",
      "경보 알고리즘",
      "입출력 조화",
      "모듈 통합"
    ],
    "summary": "센서의 감지 범위에 따라 부저의 알람 주기와 상태 LED의 점멸이 변화하는 복합 방범 센싱 회로를 제작합니다.",
    "duration": "35분",
    "difficulty": "★★★☆☆",
    "principle": "환경 센서의 저항 변화가 임계치 전압을 초과하면 발진 회로를 통해 피에조 부저로 전달되어 긴급 비프음을 울리며, 동시에 상태 LED가 점등됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "전원"
      },
      {
        "type": "cds-sensor",
        "name": "CDS 센서",
        "spec": "조도 감지",
        "role": "트리거"
      },
      {
        "type": "piezo-buzzer",
        "name": "부저",
        "spec": "Active Buzzer",
        "role": "경보음"
      },
      {
        "type": "resistor",
        "name": "330Ω 저항",
        "spec": "330Ω",
        "role": "LED 보호"
      },
      {
        "type": "led",
        "name": "LED",
        "spec": "Red",
        "role": "경보등"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 센서와 부저 VCC 라인에 연결합니다.",
      "2. 센서 신호선으로 부저와 LED 라인을 구동하도록 결선합니다.",
      "3. 공통 접지를 연결하고 시뮬레이션에서 센서 값을 변경하여 경보 작동을 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "cds-1",
          "type": "cds-sensor",
          "x": 240,
          "y": 120,
          "rot": 0,
          "val": "CDS"
        },
        {
          "id": "buz-1",
          "type": "piezo-buzzer",
          "x": 410,
          "y": 100,
          "rot": 0,
          "val": "Buzzer"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 410,
          "y": 230,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 520,
          "y": 230,
          "rot": 0,
          "val": "LED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "cds-1",
          "toPin": 0
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "buz-1",
          "toPin": 0
        },
        {
          "fromComp": "cds-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "buz-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "환경 감지와 오디오 알람이 즉각적으로 연동되는 센서 응용 시스템의 핵심을 정복했습니다."
  },
  {
    "id": "a4",
    "level": "advanced",
    "levelName": "ADVANCED — 상급자",
    "index": 4,
    "title": "복합 회로 구성",
    "subtitle": "스위치+가변저항+모터+LED 멀티 인터랙션 머신",
    "concepts": [
      "시스템 통합(System Integration)",
      "부하 분배",
      "멀티 액추에이션",
      "전원 분기망"
    ],
    "summary": "슬라이드 스위치로 메인 전원을 켜고, 가변저항으로 DC 모터 팬의 속도와 LED 조명을 동시에 제어하는 키네틱 복합 머신을 완성합니다.",
    "duration": "40분",
    "difficulty": "★★★★☆",
    "principle": "메인 스위치 후단에 가변저항을 배치하여 전체 부하에 분배되는 전류를 통합 조율합니다. 모터 회전 속도와 LED 밝기가 다이얼 하나로 부드럽게 동기화됩니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 배터리",
        "spec": "9V DC",
        "role": "주 전원"
      },
      {
        "type": "slide-switch",
        "name": "메인 스위치",
        "spec": "SPDT",
        "role": "전체 전원 ON/OFF"
      },
      {
        "type": "potentiometer",
        "name": "10k 가변저항",
        "spec": "10kΩ",
        "role": "통합 속도/조명 제어 노브"
      },
      {
        "type": "dc-motor",
        "name": "DC 모터 팬",
        "spec": "6V~9V",
        "role": "회전 동력"
      },
      {
        "type": "resistor",
        "name": "220Ω 저항",
        "spec": "220Ω",
        "role": "LED 보호"
      },
      {
        "type": "led",
        "name": "상태 LED",
        "spec": "Green",
        "role": "속도 연동 조명"
      }
    ],
    "guideSteps": [
      "1. 배터리(+)를 슬라이드 스위치에 연결합니다.",
      "2. 스위치 출력을 10k 가변저항의 입력단에 연결합니다.",
      "3. 가변저항 와이퍼 출력단에서 DC 모터(+)와 저항-LED(+) 라인으로 병렬 분기합니다.",
      "4. 모터(-)와 LED(-)를 배터리(-)에 연결하여 통합 시스템을 완성합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 70,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "sw-1",
          "type": "slide-switch",
          "x": 200,
          "y": 120,
          "rot": 0,
          "val": "MainSW"
        },
        {
          "id": "pot-1",
          "type": "potentiometer",
          "x": 330,
          "y": 120,
          "rot": 0,
          "val": "MasterPot"
        },
        {
          "id": "mot-1",
          "type": "dc-motor",
          "x": 470,
          "y": 90,
          "rot": 0,
          "val": "Motor"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 430,
          "y": 240,
          "rot": 0,
          "val": "220Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 530,
          "y": 240,
          "rot": 0,
          "val": "SpeedLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "sw-1",
          "toPin": 0
        },
        {
          "fromComp": "sw-1",
          "fromPin": 1,
          "toComp": "pot-1",
          "toPin": 0
        },
        {
          "fromComp": "pot-1",
          "fromPin": 1,
          "toComp": "mot-1",
          "toPin": 0
        },
        {
          "fromComp": "pot-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "mot-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "서로 다른 전기적 특성을 가진 모터(유도성)와 LED(광원)를 하나의 사용자 인터페이스 노브로 완벽하게 융합했습니다."
  },
  {
    "id": "e1",
    "level": "expert",
    "levelName": "EXPERT — 전문가",
    "index": 1,
    "title": "전압과 전류 계산",
    "subtitle": "옴의 법칙과 회로 수치 계측 검증",
    "concepts": [
      "옴의 법칙(V=IR)",
      "전압 강하 측정",
      "전류 루프 계측",
      "전력 계산"
    ],
    "summary": "배터리 9V와 330Ω 저항, LED 회로에서 각 단자의 이론 전압 강하와 전류를 직접 수학적으로 계산하고 시뮬레이터 계측기로 검증합니다.",
    "duration": "30분",
    "difficulty": "★★★★☆",
    "principle": "전체 전압(9V)에서 LED의 순방향 전압(2.2V)을 뺀 전압(6.8V)이 저항에 걸리며, 저항값(330Ω)으로 나눈 값인 20.6mA가 회로 전체에 흐르는 정확한 전류치입니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 정밀 전원",
        "spec": "9.00V DC",
        "role": "인가 전압원"
      },
      {
        "type": "resistor",
        "name": "330Ω 오차 1% 저항",
        "spec": "330Ω",
        "role": "전압 강하 분배"
      },
      {
        "type": "led",
        "name": "정격 LED",
        "spec": "Vf=2.2V",
        "role": "순방향 전압 소자"
      }
    ],
    "guideSteps": [
      "1. V_R = V_supply - V_led = 9.0V - 2.2V = 6.8V 공식을 확인합니다.",
      "2. I = 6.8V / 330Ω = 20.6mA 이론값을 도출합니다.",
      "3. 회로를 결선하고 실행하여 실시간 계측기 수치가 일치하는지 확인합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 100,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 280,
          "y": 130,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 450,
          "y": 190,
          "rot": 0,
          "val": "TestLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "이론적 전기 공식(V=IR)과 실제 회로의 계측 수치가 완벽하게 일치함을 수학적으로 증명했습니다."
  },
  {
    "id": "e2",
    "level": "expert",
    "levelName": "EXPERT — 전문가",
    "index": 2,
    "title": "저항값 설계",
    "subtitle": "목표 전류(20mA) 맞춤형 저항 산출",
    "concepts": [
      "저항 설계 공식",
      "R=(V_in-V_f)/I_f",
      "허용 전력(W)",
      "오차 범위"
    ],
    "summary": "12V 고전압 배터리를 사용할 때 LED가 손상되지 않고 최대 효율로 20mA를 유지하도록 적정 저항값(470Ω~560Ω)을 직접 설계하여 실장합니다.",
    "duration": "35분",
    "difficulty": "★★★★☆",
    "principle": "R = (12V - 2.2V) / 0.02A = 490Ω. 표준 저항 중 가장 가까운 510Ω 또는 470Ω을 선택하고 소비 전력(P = I²R = 약 0.2W)을 계산하여 1/4W(0.25W) 규격을 선정합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "12V DC 전원",
        "spec": "12V DC",
        "role": "고전압 입력"
      },
      {
        "type": "resistor",
        "name": "직접 설계한 470Ω/510Ω 저항",
        "spec": "1/4W",
        "role": "맞춤형 전류 제한기"
      },
      {
        "type": "led",
        "name": "5mm LED",
        "spec": "20mA 정격",
        "role": "목표 부하"
      }
    ],
    "guideSteps": [
      "1. 공식 R = (12V - 2.2V) / 0.02A = 490Ω을 계산합니다.",
      "2. 라이브러리에서 적정 저항을 골라 12V 배터리와 LED 사이에 직렬로 실장합니다.",
      "3. 회로를 실행하여 과전류 경고 없이 안정적인 20mA 전류가 공급되는지 검증합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 100,
          "y": 190,
          "rot": 0,
          "val": "12V"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 290,
          "y": 130,
          "rot": 0,
          "val": "470Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 470,
          "y": 190,
          "rot": 0,
          "val": "TargetLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "주어진 전원 전압에 맞춰 부품의 정격에 딱 맞는 최적의 저항값을 직접 수학적으로 설계하여 회로의 수명을 극대화했습니다."
  },
  {
    "id": "e3",
    "level": "expert",
    "levelName": "EXPERT — 전문가",
    "index": 3,
    "title": "퓨즈를 활용한 보호 회로",
    "subtitle": "과전류 차단 및 화재 예방 안전단",
    "concepts": [
      "1A 퓨즈(Cartridge Fuse)",
      "과전류 보호",
      "단락(Short) 차단",
      "안전 회로망"
    ],
    "summary": "갑작스러운 배선 단락(쇼트)이나 부품 고장 시 1A 급속 차단 퓨즈가 줄열로 융단되어 전원을 즉각 분리하는 신뢰성 보호 회로를 제작합니다.",
    "duration": "40분",
    "difficulty": "★★★★☆",
    "principle": "회로에 쇼트가 발생하면 저항이 거의 0이 되어 순간 수 암페어 이상의 폭발적 전류가 흐릅니다. 퓨즈 내부 합금 도선이 0.1초 내로 녹아 끊어짐으로써 전원 공급을 원천 차단해 화재를 방지합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "12V 2A 전원",
        "spec": "12V DC",
        "role": "전원"
      },
      {
        "type": "fuse",
        "name": "1A 유리관 퓨즈",
        "spec": "250V 1A Fast-Acting",
        "role": "안전 차단기"
      },
      {
        "type": "resistor",
        "name": "정상 부하 저항 (470Ω)",
        "spec": "470Ω",
        "role": "정상 부하"
      },
      {
        "type": "led",
        "name": "상태 LED",
        "spec": "Green",
        "role": "정상 작동 표시"
      }
    ],
    "guideSteps": [
      "1. 배터리(+) 바로 다음에 1A 퓨즈를 직렬로 연결합니다.",
      "2. 퓨즈 출력단에서 정상 부하(저항+LED)로 연결합니다.",
      "3. 정상 상태에서는 퓨즈를 통과해 LED가 안정적으로 켜지는 것을 확인합니다.",
      "4. 과전류 유입 시 퓨즈가 회로를 차단하여 고가 부품을 보호하는 원리를 학습합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 80,
          "y": 190,
          "rot": 0,
          "val": "12V"
        },
        {
          "id": "fus-1",
          "type": "fuse",
          "x": 220,
          "y": 130,
          "rot": 0,
          "val": "1A"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 370,
          "y": 130,
          "rot": 0,
          "val": "470Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 490,
          "y": 190,
          "rot": 0,
          "val": "SafeLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "fus-1",
          "toPin": 0
        },
        {
          "fromComp": "fus-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "고가의 소자와 배터리를 영구 손상과 화재로부터 지켜내는 산업용 안전 보호 회로의 핵심 철학을 완성했습니다."
  },
  {
    "id": "e4",
    "level": "expert",
    "levelName": "EXPERT — 전문가",
    "index": 4,
    "title": "회로 오류 분석 및 진단",
    "subtitle": "디버깅 및 결함 회로 진단 수리",
    "concepts": [
      "오류 진단(Fault Diagnosis)",
      "역극성 검출",
      "단락 및 개방 검사",
      "체계적 트러블슈팅"
    ],
    "summary": "의도적으로 결함이 주입된 회로(LED 극성 반대, 결선 누락)를 점검하여 원인을 찾고 정상 회로로 복구하는 전문가 디버깅 미션입니다.",
    "duration": "40분",
    "difficulty": "★★★★★",
    "principle": "회로가 작동하지 않을 때 (1) 전원 인가 여부 (2) 폐회로 단절 여부 (3) 부품 극성(Polarity) 일치 여부 (4) 저항값 과다 여부를 순서대로 추적하여 결함 부위를 특정하고 수리합니다.",
    "parts": [
      {
        "type": "battery",
        "name": "9V 전원",
        "spec": "9V DC",
        "role": "전원"
      },
      {
        "type": "slide-switch",
        "name": "스위치",
        "spec": "SPDT",
        "role": "메인 스위치"
      },
      {
        "type": "resistor",
        "name": "보호 저항",
        "spec": "330Ω",
        "role": "적정 저항"
      },
      {
        "type": "led",
        "name": "LED",
        "spec": "Green",
        "role": "점등 확인"
      }
    ],
    "guideSteps": [
      "1. 현재 회로를 실행하여 작동 불능(오류) 상태의 진단 메시지를 확인합니다.",
      "2. LED의 극성 단자와 전선 연결 경로를 추적하여 반대로 뒤집힌 결선을 찾아냅니다.",
      "3. 잘못된 전선을 삭제하고 올바른 애노드(+)/캐소드(-) 경로로 재결선합니다.",
      "4. 재실행하여 정상 폐회로 통전이 이루어지는지 최종 점검합니다."
    ],
    "defaultSetup": {
      "components": [
        {
          "id": "bat-1",
          "type": "battery",
          "x": 90,
          "y": 190,
          "rot": 0,
          "val": "9V"
        },
        {
          "id": "sw-1",
          "type": "slide-switch",
          "x": 230,
          "y": 130,
          "rot": 0,
          "val": "SW"
        },
        {
          "id": "res-1",
          "type": "resistor",
          "x": 370,
          "y": 130,
          "rot": 0,
          "val": "330Ω"
        },
        {
          "id": "led-1",
          "type": "led",
          "x": 500,
          "y": 190,
          "rot": 180,
          "val": "FaultLED"
        }
      ],
      "targetWires": [
        {
          "fromComp": "bat-1",
          "fromPin": 0,
          "toComp": "sw-1",
          "toPin": 0
        },
        {
          "fromComp": "sw-1",
          "fromPin": 1,
          "toComp": "res-1",
          "toPin": 0
        },
        {
          "fromComp": "res-1",
          "fromPin": 1,
          "toComp": "led-1",
          "toPin": 0
        },
        {
          "fromComp": "led-1",
          "fromPin": 1,
          "toComp": "bat-1",
          "toPin": 1
        }
      ]
    },
    "successTakeaways": "회로의 논리적 결함을 체계적인 점검 순서로 분석하고 직접 수리하여 전문가 수준의 회로 진단 능력을 증명했습니다."
  }
]
};

// Additional hands-on missions use the same component registry and validator
// as the base curriculum; these examples intentionally require manual wiring.
function makeStepLearnMission(extra) {
  const setupComponents = extra.parts.map(part => ({
    id: part.id, type: part.type, x: part.x, y: part.y, rot: 0, val: part.spec
  }));
  return {
    id: extra.id,
    level: extra.level,
    levelName: extra.levelName,
    index: extra.index,
    title: extra.title,
    subtitle: extra.subtitle,
    concepts: extra.concepts,
    summary: extra.summary,
    duration: extra.duration || '15분',
    difficulty: extra.difficulty,
    principle: extra.principle,
    parts: extra.parts.map(({ type, name, spec, role }) => ({ type, name, spec, role })),
    guideSteps: extra.guideSteps,
    defaultSetup: { components: setupComponents, targetWires: extra.targetWires },
    successTakeaways: extra.successTakeaways,
    ...(extra.requiredSwitchOn ? { requiredSwitchOn: extra.requiredSwitchOn } : {})
  };
}

const VOLTAIC_ADDITIONAL_STEP_MISSIONS = [
  makeStepLearnMission({
    id: 'b5', level: 'beginner', levelName: 'BEGINNER — 초급자', index: 5,
    title: '다이오드 방향 확인하기', subtitle: '한 방향으로만 흐르는 전류와 극성',
    concepts: ['다이오드', '애노드(A)', '캐소드(K)', '극성'],
    summary: '저항과 다이오드를 연결하고, 다이오드의 방향이 전류의 흐름을 어떻게 바꾸는지 확인합니다.',
    difficulty: '★★☆☆☆', principle: '다이오드는 애노드(A)에서 캐소드(K) 방향으로 전류를 통과시키고 반대 방향은 차단합니다. 전원을 반대로 연결하면 회로 검사에서 극성 오류가 표시됩니다.',
    parts: [
      { id: 'bat-1', type: 'battery', x: 70, y: 145, name: '9V 배터리', spec: '9V DC', role: '회로에 직류 전압을 공급합니다.' },
      { id: 'res-1', type: 'resistor', x: 280, y: 145, name: '220Ω 저항', spec: '220Ω', role: '전류를 제한합니다.' },
      { id: 'dio-1', type: 'diode', x: 490, y: 145, name: '정류 다이오드', spec: 'A → K', role: '전류가 한 방향으로 흐르도록 합니다.' }
    ],
    guideSteps: [
      '9V 배터리의 + 단자를 220Ω 저항의 한쪽 단자에 연결합니다.',
      '저항의 반대쪽을 다이오드의 A(애노드) 단자에 연결합니다.',
      '다이오드 K(캐소드) 단자를 배터리 − 단자에 연결합니다.',
      '회로를 실행해 CLOSED LOOP를 확인하고, 안내된 A/K 방향을 살펴봅니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'res-1', toPin: 0 },
      { fromComp: 'res-1', fromPin: 1, toComp: 'dio-1', toPin: 0 },
      { fromComp: 'dio-1', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '다이오드의 A에서 K 방향으로 전류가 흐르는 기본 극성을 확인했습니다.'
  }),
  makeStepLearnMission({
    id: 'b6', level: 'beginner', levelName: 'BEGINNER — 초급자', index: 6,
    title: '3V 배터리로 LED 회로 만들기', subtitle: '낮은 전압 전원과 LED 극성',
    concepts: ['3V 전원', '전류 제한 저항', 'LED 극성'],
    summary: '3V 배터리 홀더, 저항, LED를 연결해 전원 전압이 달라져도 폐회로와 극성을 확인하는 연습을 합니다.',
    difficulty: '★★☆☆☆', principle: '배터리가 회로에 전위차를 제공하고, 저항은 전류를 제한합니다. LED는 A(애노드)에서 K(캐소드) 방향으로 연결해야 켜집니다.',
    parts: [
      { id: 'bat-1', type: 'battery-3v', x: 70, y: 145, name: '3V 배터리 홀더', spec: '3V DC', role: 'AA 배터리 2개로 직류 전원을 공급합니다.' },
      { id: 'res-1', type: 'resistor', x: 280, y: 145, name: '220Ω 저항', spec: '220Ω', role: 'LED 회로의 전류를 제한합니다.' },
      { id: 'led-1', type: 'led', x: 490, y: 145, name: 'LED', spec: 'A → K', role: '전기에너지를 빛으로 바꿉니다.' }
    ],
    guideSteps: [
      '3V 배터리 홀더의 + 단자를 220Ω 저항의 한쪽 단자에 연결합니다.',
      '저항의 반대쪽 단자를 LED의 A(애노드)에 연결합니다.',
      'LED의 K(캐소드)를 배터리 홀더의 − 단자에 연결합니다.',
      '회로를 실행해 연결 상태와 LED 반응을 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'res-1', toPin: 0 },
      { fromComp: 'res-1', fromPin: 1, toComp: 'led-1', toPin: 0 },
      { fromComp: 'led-1', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '전원 전압과 무관하게 LED 극성과 직렬 저항이 필요하다는 점을 확인했습니다.'
  }),
  makeStepLearnMission({
    id: 'i5', level: 'intermediate', levelName: 'INTERMEDIATE — 중급자', index: 5,
    title: '두 모터를 병렬로 작동하기', subtitle: '분기 회로와 스위치 제어',
    concepts: ['병렬 분기', 'DC 모터', '유지형 스위치'],
    summary: '스위치 뒤에서 두 모터로 전원을 분기해 병렬 부하를 만들고 두 모터의 작동을 확인합니다.',
    difficulty: '★★★☆☆', principle: '병렬 회로의 각 가지는 전원 양극과 음극 사이에 별도의 경로를 만듭니다. 스위치를 열면 두 가지의 전류 경로가 함께 끊깁니다.',
    requiredSwitchOn: ['sw-1'],
    parts: [
      { id: 'bat-1', type: 'battery', x: 70, y: 145, name: '9V 배터리', spec: '9V DC', role: '두 부하에 전원을 공급합니다.' },
      { id: 'sw-1', type: 'slide-switch', x: 255, y: 145, name: '슬라이드 스위치', spec: 'SPDT', role: '두 병렬 가지의 전원을 함께 제어합니다.' },
      { id: 'motor-1', type: 'dc-motor', x: 465, y: 90, name: 'DC 모터 1', spec: 'DC', role: '전기에너지를 회전 운동으로 바꿉니다.' },
      { id: 'motor-2', type: 'dc-motor', x: 465, y: 215, name: 'DC 모터 2', spec: 'DC', role: '두 번째 병렬 부하로 작동합니다.' }
    ],
    guideSteps: [
      '배터리 +를 슬라이드 스위치 COM 단자에 연결합니다.',
      '스위치의 한쪽 출력 단자를 두 모터의 첫 번째 단자에 각각 연결합니다.',
      '두 모터의 남은 단자를 배터리 −에 각각 연결합니다.',
      '스위치를 ON으로 바꾸고 실행해 두 모터가 함께 작동하는지 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'sw-1', toPin: 1 },
      { fromComp: 'sw-1', fromPin: 2, toComp: 'motor-1', toPin: 0 },
      { fromComp: 'motor-1', fromPin: 1, toComp: 'bat-1', toPin: 1 },
      { fromComp: 'sw-1', fromPin: 2, toComp: 'motor-2', toPin: 0 },
      { fromComp: 'motor-2', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '하나의 스위치가 두 개의 병렬 모터 가지를 동시에 제어합니다.'
  }),
  makeStepLearnMission({
    id: 'i6', level: 'intermediate', levelName: 'INTERMEDIATE — 중급자', index: 6,
    title: '파일럿 램프 두 개 연결하기', subtitle: '병렬 표시등과 전원 스위치',
    concepts: ['파일럿 램프', '병렬 연결', '전원 제어'],
    summary: '제어 패널 표시등 두 개를 병렬로 연결하고 스위치로 함께 켜고 끕니다.',
    difficulty: '★★★☆☆', principle: '병렬 연결에서는 각 표시등이 전원에 나란히 연결됩니다. 어느 한 가지에 연결 문제가 생겨도 다른 가지의 경로는 별도로 유지됩니다.',
    requiredSwitchOn: ['sw-1'],
    parts: [
      { id: 'bat-1', type: 'battery', x: 70, y: 145, name: '9V 배터리', spec: '9V DC', role: '표시등 회로의 전원입니다.' },
      { id: 'sw-1', type: 'toggle-switch', x: 255, y: 145, name: '토글 스위치', spec: 'SPDT', role: '두 표시등에 공급되는 전원을 제어합니다.' },
      { id: 'lamp-1', type: 'pilot-lamp', x: 475, y: 90, name: '파일럿 램프 1', spec: '표시등', role: '첫 번째 작동 상태를 표시합니다.' },
      { id: 'lamp-2', type: 'pilot-lamp', x: 475, y: 215, name: '파일럿 램프 2', spec: '표시등', role: '두 번째 병렬 표시등입니다.' }
    ],
    guideSteps: [
      '배터리 +를 토글 스위치 COM 단자에 연결합니다.',
      '스위치의 출력 단자에서 두 파일럿 램프의 한쪽 단자로 각각 분기합니다.',
      '두 파일럿 램프의 남은 단자를 배터리 −에 연결합니다.',
      '스위치를 ON으로 바꾸고 실행해 표시등 두 개를 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'sw-1', toPin: 1 },
      { fromComp: 'sw-1', fromPin: 2, toComp: 'lamp-1', toPin: 0 },
      { fromComp: 'lamp-1', fromPin: 1, toComp: 'bat-1', toPin: 1 },
      { fromComp: 'sw-1', fromPin: 2, toComp: 'lamp-2', toPin: 0 },
      { fromComp: 'lamp-2', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '두 표시등이 병렬 가지로 연결되고 토글 스위치가 공통 전원을 제어합니다.'
  }),
  makeStepLearnMission({
    id: 'a5', level: 'advanced', levelName: 'ADVANCED — 상급자', index: 5,
    title: '릴레이 접점으로 표시등 제어하기', subtitle: '코일과 출력 접점의 역할',
    concepts: ['릴레이 코일', 'NO 접점', '파일럿 램프'],
    summary: '릴레이 코일에 전원을 공급하고 접점을 전환해 파일럿 램프를 제어합니다.',
    difficulty: '★★★★☆', principle: '릴레이 코일 A1/A2에 전원이 인가되면 내부 접점 COM(11)과 NO(14)가 연결됩니다. 이 학습 모델에서는 접점 상태를 부품 선택 후 스위치 제어 버튼으로 바꿉니다.',
    requiredSwitchOn: ['relay-1'],
    parts: [
      { id: 'bat-1', type: 'battery', x: 70, y: 145, name: '9V 배터리', spec: '9V DC', role: '릴레이 코일과 램프 회로의 전원입니다.' },
      { id: 'relay-1', type: 'relay', x: 280, y: 145, name: '5핀 릴레이', spec: 'A1/A2 · 11/14', role: '코일 동작으로 출력 접점을 전환합니다.' },
      { id: 'lamp-1', type: 'pilot-lamp', x: 500, y: 145, name: '파일럿 램프', spec: '표시등', role: '릴레이 출력 접점의 상태를 보여줍니다.' }
    ],
    guideSteps: [
      '배터리 +와 −를 릴레이 코일 A1, A2에 각각 연결합니다.',
      '배터리 +를 릴레이 COM(11) 접점에 연결합니다.',
      '릴레이 NO(14)를 파일럿 램프 한쪽에 연결하고 램프의 남은 단자를 배터리 −에 연결합니다.',
      '릴레이를 선택해 ON으로 바꾼 다음 실행해 램프의 작동을 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'relay-1', toPin: 0 },
      { fromComp: 'relay-1', fromPin: 1, toComp: 'bat-1', toPin: 1 },
      { fromComp: 'bat-1', fromPin: 0, toComp: 'relay-1', toPin: 2 },
      { fromComp: 'relay-1', fromPin: 4, toComp: 'lamp-1', toPin: 0 },
      { fromComp: 'lamp-1', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '릴레이 코일과 출력 접점의 배선을 구분하고 접점 상태에 따른 부하 제어를 확인했습니다.'
  }),
  makeStepLearnMission({
    id: 'e5', level: 'expert', levelName: 'EXPERT — 전문가', index: 5,
    title: '직렬 저항의 합성값 계산하기', subtitle: '직렬 저항과 옴의 법칙',
    concepts: ['직렬 저항', '합성 저항', '옴의 법칙'],
    summary: '220Ω과 330Ω 저항을 직렬로 연결하고 합성 저항과 이상적인 전류를 확인합니다.',
    difficulty: '★★★★☆', principle: '직렬 저항은 R합 = R1 + R2로 합산됩니다. 9V 전원에 220Ω과 330Ω을 직렬 연결하면 합성 저항은 550Ω이고, 이상적인 전류는 I = V/R = 9/550A입니다.',
    parts: [
      { id: 'bat-1', type: 'battery', x: 70, y: 145, name: '9V 배터리', spec: '9V DC', role: '회로 전압을 제공합니다.' },
      { id: 'res-1', type: 'resistor', x: 280, y: 145, name: '저항 1', spec: '220Ω', role: '첫 번째 직렬 저항입니다.' },
      { id: 'res-2', type: 'resistor', x: 490, y: 145, name: '저항 2', spec: '330Ω', role: '두 번째 직렬 저항입니다.' }
    ],
    guideSteps: [
      '배터리 +를 첫 번째 저항에 연결합니다.',
      '첫 번째 저항의 반대쪽을 두 번째 저항에 연결합니다.',
      '두 번째 저항의 남은 단자를 배터리 −에 연결해 폐회로를 만듭니다.',
      '두 저항을 각각 220Ω, 330Ω으로 설정하고 실행해 합성 저항과 계산 전류를 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'bat-1', fromPin: 0, toComp: 'res-1', toPin: 0 },
      { fromComp: 'res-1', fromPin: 1, toComp: 'res-2', toPin: 0 },
      { fromComp: 'res-2', fromPin: 1, toComp: 'bat-1', toPin: 1 }
    ],
    successTakeaways: '직렬 저항의 합성값과 전류를 작업판의 저항 설정에 따른 계산값으로 확인했습니다.'
  }),
  makeStepLearnMission({
    id: 'e6', level: 'expert', levelName: 'EXPERT — 전문가', index: 6,
    title: '24V 회로의 저항과 전류 계산하기', subtitle: '전원 사양을 반영한 옴의 법칙',
    concepts: ['24V DC 전원', '1kΩ 저항', '전류 계산'],
    summary: '24V 전원과 1kΩ 저항으로 폐회로를 만들고 전원 전압과 저항값으로 계산된 전류를 확인합니다.',
    difficulty: '★★★★☆', principle: '옴의 법칙에 따라 I = V/R입니다. 24V와 1kΩ을 사용하면 이상적인 계산 전류는 0.024A(24mA)입니다. 이 단순 모델은 전원과 저항 외의 실제 부하·전력 정격은 계산하지 않습니다.',
    parts: [
      { id: 'psu-1', type: 'battery-24v', x: 70, y: 145, name: '24V SMPS', spec: '24V DC', role: '작업판의 DC 전원 모델입니다.' },
      { id: 'res-1', type: 'resistor', x: 390, y: 145, name: '1kΩ 저항', spec: '1kΩ', role: '전류 계산을 위한 부하 저항입니다.' }
    ],
    guideSteps: [
      'SMPS의 DC + 출력 단자를 1kΩ 저항 한쪽에 연결합니다. AC 입력 단자는 사용하지 않습니다.',
      '저항의 반대쪽을 SMPS의 DC − 출력 단자에 연결합니다.',
      '저항값을 1kΩ으로 설정한 뒤 회로를 실행합니다.',
      '표시된 전압·저항·전류가 24V / 1kΩ / 24mA인지 확인합니다.'
    ],
    targetWires: [
      { fromComp: 'psu-1', fromPin: 2, toComp: 'res-1', toPin: 0 },
      { fromComp: 'res-1', fromPin: 1, toComp: 'psu-1', toPin: 3 }
    ],
    successTakeaways: '작업판에 지정한 24V 전원과 1kΩ 저항으로 계산된 이상적인 전류를 확인했습니다.'
  })
];

VOLTAIC_DATA.stepLearnMissions.push(...VOLTAIC_ADDITIONAL_STEP_MISSIONS);
for (const mission of VOLTAIC_ADDITIONAL_STEP_MISSIONS) {
  const level = VOLTAIC_DATA.learningLevels.find(item => item.levelId === mission.level);
  if (!level) continue;
  level.circuitCount += 1;
  level.topics.push(mission.title);
}
