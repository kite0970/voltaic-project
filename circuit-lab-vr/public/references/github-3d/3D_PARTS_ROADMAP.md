# 3D 부품 로드맵 및 회로별 필요 부품 분석서

본 문서는 아래 두 신규 대상의 회로·도면·코드를 전수 분석하여, 현재 `voltaic-project`가 보유 중인 3D 모델 자산(`public/models/*.glb`, `electronics_components/`)과 대조한 **필요 3D 부품 리스트 및 제작 우선순위**를 정리한 문서입니다.

- **대상 1**: `Smart-Door-Lock-System-main` (아두이노 RFID + 키패드 스마트 도어락)
- **대상 2**: `origin/circuit-diagram` 브랜치 (2025-2026 전기기능사 실기 공개문제 시퀀스 회로도 + PLC 래더 시뮬레이터)

---

## 1. `Smart-Door-Lock-System-main` 필요 3D 부품 리스트

### 분석 근거 파일
- `Smart-Door-Lock-System-main/README.md`
- `Smart-Door-Lock-System-main/Codes/Diagram.json` (Wokwi 네트리스트: 부품 8개, 배선 28개)
- `Smart-Door-Lock-System-main/Codes/Sketch.ino` (Arduino Uno 펌웨어)
- `Smart-Door-Lock-System-main/Images/Circuit-diagram.png`

### 핀 연결 요약 (Arduino Uno 기준 총 21핀 사용)
- **MFRC522 RFID (SPI)**: `SDA→D10`, `SCK→D13`, `MOSI→D11`, `MISO→D12`, `RST→D9`, `GND→GND`, `3.3V→3.3V`
- **4×4 키패드 (Matrix)**: `R1~R3→A1~A3`, `R4→D0(RX)`, `C1~C4→D2~D5`
- **16×2 I2C LCD**: `VCC→5V`, `GND→GND`, `SDA→A4`, `SCL→A5`
- **SG90 서보모터**: `SIG→D6`, `V+→5V`, `GND→GND`
- **상태 LED & 부저**: `Green LED(+)→D7`, `Red LED(+)→D8`, `Buzzer(+)→A0`, 공통 `GND`

### 필요 3D 부품 대조표

| # | 부품명 (Wokwi ID) | 수량 | 핀/단자 구성 | 권장 실치수 (mm, X×Y×Z) | 현재 보유 현황 | 비고 / 3D 구현 포인트 |
|---|---|---:|---|---|---|---|
| 1 | **Arduino Uno R3** (`wokwi-arduino-uno`) | 1 | 21핀 사용 (전체 헤더 `D0~D13, A0~A5, Power`) | `75.49 × 11.92 × 53.34` *(USB 포함)* | 🟢 **패키징 완료**<br>`public/models/arduinoUno.glb` (601.6 KB) | CC-BY-4.0 (`kakaeka`). Y-up·1mm 정규화·재질 통합(34→12)·텍스처 임베드 완료. 추후 `models3d.ts` 핀헤더 좌표 등록만 필요 |
| 2 | **MFRC522 RFID 리더 모듈** (`board-mfrc522`) | 1 | 8핀 헤더 (`SDA, SCK, MOSI, MISO, IRQ, GND, RST, 3.3V`) | `60.0 × 6.5 × 40.0` | 🟢 **신규 제작 완료**<br>`public/models/mfrc522.glb` (124.5 KB) | 파란색 PCB + 13.56MHz 루프 안테나 실크스크린 + QFN-32 칩 + 27.12MHz 크리스탈 + 8P 핀헤더 + `LED_Power` 동적 슬롯 |
| 3 | **RFID 카드 / 키태그** *(데모·인터랙션 소품)* | 1 | 비접촉 (13.56MHz) | `85.6 × 0.85 × 54.0` | 🟢 **신규 제작 완료**<br>`public/models/rfidCard.glb` (36.1 KB) | ISO/IEC 14443A 표준 라운드 코너(R3.18) 화이트 PVC 카드 + 전면 비접촉 그래픽 텍스처 |
| 4 | **4×4 멤브레인 키패드** (`wokwi-membrane-keypad`) | 1 | 8핀 (`R1~R4, C1~C4`) | `69.0 × 3.2 × 91.08` *(리본 포함)* | 🟢 **신규 제작 완료**<br>`public/models/keypad4x4.glb` (70.3 KB) | 라운드 외곽 + 16개 양각 돔 키(`1~9, 0, A~D, *, #`) + 하단 8선 플랫 리본 + 8P 2.54mm 암 커넥터 |
| 5 | **16×2 I2C LCD 모듈** (`wokwi-lcd1602` + PCF8574) | 1 | 4핀 (`GND, VCC, SDA, SCL`) | `80.0 × 19.0 × 36.0` | 🟢 **신규 제작 완료**<br>`public/models/lcd1602_i2c.glb` (118.0 KB) | 오목 금속 베젤 + 후면 PCF8574 I2C 백팩/트리머/4P 헤더 + 독립 `[0,1]` UV `LCD_Screen` 슬롯(동적 `CanvasTexture` 문자 교체 지원) |
| 6 | **SG90 서보모터** (`wokwi-servo`) | 1 | 3핀 (`V+, GND, SIG`) | `12.2 × 29.0 × 23.0` | 🟢 **보유 완료**<br>`public/models/servo.glb` | 즉시 재사용 가능 (`rotatableSlot: "Plastic_White"`로 0° 잠금 ↔ 90° 해제 회전) |
| 7 | **피에조 부저** (`wokwi-buzzer`) | 1 | 2핀 (`+, -`) | `12.0 × 14.65 × 12.0` | 🟢 **보유 완료**<br>`public/models/buzzer.glb` | 즉시 재사용 가능 (`tone()` 1000Hz 성공음 / 500Hz 3회 오류음) |
| 8 | **5mm LED (녹색 / 적색)** (`wokwi-led`) | 2 | 각 2핀 (`A, K`) | `5.37 × 5.63 × 24.29` | 🟢 **보유 완료**<br>`public/models/led.glb` | 단일 모델 재사용 (`emissiveSlot: "LED_Lens_Red"` 동적 색상 변경으로 녹/적 표시) |
| 9 | *(실물 조립 권장)* **220Ω 전류제한 저항** | 2 | 각 2핀 (`1, 2`) | `10.8 × 2.4 × 7.2` | 🟢 **보유 완료**<br>`public/models/resistor.glb` | Wokwi `Diagram.json`엔 생략되어 있으나 실물 5V GPIO LED 과전류 보호에 필수 (IEC 60062 색띠 UV 지원) |
| 10 | *(실물 조립 권장)* **400홀 브레드보드 / 점퍼 링크** | 1식 | 5V·GND 공통 버스 레일 (1~30행 + 상하 전원 레일) | 보드 `83.0 × 8.5 × 55.78` / 링크 `9.69 × 10.68 × 4.87` | 🟢 **패키징 완료**<br>`public/models/breadboard.glb` (153.9 KB)<br>`public/models/breadboard_link.glb` (261.7 KB) | `breadboard_arduino.glb`의 `KHR_materials_pbrSpecularGlossiness`를 표준 `pbrMetallicRoughness`로 변환·수평·1mm 정규화 완료 (CC-BY-4.0 `syukurmanhia3`) |

### Smart Door Lock 자산 집계
- **전체 11종 3D GLB 준비 완료 (🟢 100%)**: `arduinoUno.glb`, `mfrc522.glb`, `rfidCard.glb`, `keypad4x4.glb`, `lcd1602_i2c.glb`, `breadboard.glb`, `breadboard_link.glb`, `servo.glb`, `buzzer.glb`, `led.glb`, 실물용 `resistor.glb`
- **신규 제작 잔여 (🔴)**: 0종 (Smart Door Lock 3D 에셋 완비 ✅)

---

## 2. `origin/circuit-diagram` 회로도 필요 부품 리스트

### 분석 근거 파일 (`origin/circuit-diagram` 브랜치)
- `public/exam/sequence_01.png` (한국산업인력공단 2025-2026 전기기능사 공개문제 01번 시퀀스 회로도 7p)
- `public/exam/internal_wiring.png` (기구 내부 결선도 및 12P/8P 소켓 구성도 9p)
- `src/components/editor/ExamSequenceViewer.tsx` (공개문제 01번 네트리스트 `EXAM_Q01_FLS_TIMER` 및 공개문제 02~18번 선택 목록)
- `src/components/editor/PlcLadderViewer.tsx` (IEC 61131-3 PLC 래더 시뮬레이터: DOL / Fwd-Rev / 공개문제 01번 변환)

### A. 전기기능사 공개문제 01번 (`EXAM_Q01_FLS_TIMER`) 필수 부품

| # | 기호 / 부품명 | 수량 | 공인 규격 핀맵 (Q-Net 9p) | 현재 보유 현황 | 조치 필요 사항 |
|---|---|---:|---|---|---|
| 1 | **MCCB** (`MCCB_3P`, 배선용 차단기 3상 3극) | 1 | 입력 `1, 3, 5` / 출력 `2, 4, 6` (3P3W AC 220V) | 🟢 **신규 제작 완료**<br>`public/models/mccb_3p.glb` (89.4 KB) | `75.0 × 68.0 × 130.0 mm`, `MCCB_Lever` 동적 슬롯 + 3P 격벽·스크류 6단자 |
| 2 | **FUSE** (2P 제어용 퓨즈홀더, 갈/회) | 1세트 (2P) | `FUSE1(L1)`, `FUSE2(L3)` 각 `in/out` | 🟢 **신규 제작 완료**<br>`public/models/fuse_2p.glb` (70.3 KB) | `36.0 × 58.0 × 78.0 mm`, DIN 2P 10×38mm 카트리지형 (`F1 L1` 갈색 / `F2 L3` 회색) + `Fuse_Carrier` + `LED_Blown` |
| 3 | **EOCR** (`EOCR_12P`, 전자식 과전류계전기) | 1 | 주회로 `1,2,3→7,8,9`, 코일 `6-12`, 보조 `10(COM)-4(NC)-5(NO)` | 🟢 **신규 제작 완료**<br>`public/models/eocr_12p.glb` (77.0 KB) | `54.0 × 68.2 × 70.0 mm`, 3개 설정 다이얼 + TEST/RESET 버튼 + `LED_Power`/`LED_Trip` 슬롯 |
| 4 | **MC1, MC2** (`CONTACTOR_12P`, 전자접촉기) | 2 | 주회로 `1,2,3→7,8,9`, 코일 `6-12`, 보조 `4-10(NO)`, `5-11(NC)` | 🟢 **보유 완료**<br>`public/models/contactor.glb` | 모델 재사용 가능. `MODELS_3D` 단자 매핑을 현재 8핀에서 **12핀(3상 주접점 + a/b 보조접점)**으로 확장 |
| 5 | **X** (`RELAY_8P`, 8핀 전자계전기) | 1 | 코일 `2-7`, 접점 `1-3(NO)/1-4(NC)`, `8-6(NO)/8-5(NC)` | 🟢 **신규 제작 완료**<br>`public/models/relay_8p.glb` (83.3 KB) | `35.0 × 56.05 × 35.0 mm`, 투명 케이스(`Glass_Clear`) 내부 구리 코일·접점 구현 + 8P 옥탈 플러그 + `LED_Coil` |
| 6 | **T** (`TIMER_8P`, 8핀 한시동작 타이머) | 1 | 코일 `2-7`, 순시 `1-3(NO)`, 한시 `8-6(NO)/8-5(NC)` | 🟢 **보유 완료**<br>`public/models/timer.glb` | 모델 재사용 가능 (다이얼·LED 슬롯 보유). 4핀→**8핀 소켓 단자(`1~8`)** 확장 매핑 |
| 7 | **FR** (`FLICKER_8P`, 8핀 플리커 릴레이) | 1 | 코일 `2-7`, 한시 `8(COM)-5(NC, YL) / 6(NO, BZ)` | 🟢 **신규 제작 완료**<br>`public/models/flickerRelay_8p.glb` (84.9 KB) | `40.0 × 62.23 × 48.0 mm`, 0~10초 다이얼 + `LED_Power`/`LED_Flicker` + 8P 옥탈 플러그 |
| 8 | **FLS** (`FLOATLESS_8P`, 8핀 플로트레스 스위치) | 1 | 전원 `5-6`, 접점 `4(COM)-3(NO)-2(NC)`, 전극 `7(E1), 8(E2), 1(E3)` | 🟢 **신규 제작 완료**<br>`public/models/floatlessSwitch_8p.glb` (77.9 KB) | `40.0 × 62.0 × 48.0 mm`, E1/E2/E3 수위 다이어그램 명판 + `LED_Power`/`LED_Water` + 8P 옥탈 플러그 |
| 9 | **SS** (`SELECTOR`, 셀렉터 스위치 A/M) | 1 | `COM`, `A(자동 1시)`, `M(수동 11시)` | 🟢 **보유 완료**<br>`public/models/selectorSwitch.glb` | 즉시 재사용 가능 (회전 액추에이터 슬롯 보유) |
| 10 | **PB0 (적색 NC 정지) / PB1 (녹색 NO 기동)** | 2 | 각 2핀 (`1, 2`) | 🟢 **신규 제작 완료**<br>`public/models/pushButton_22mm.glb` (90.5 KB) | `30.0 × 54.0 × 29.6 mm`, Φ22mm 산업용 크롬 베젤 + 1a1b 4단자 + 동적 색상/눌림 `Button_Cap` 슬롯(적/녹 공용) |
| 11 | **RL / GL / YL** (적색·녹색·황색 파일럿 램프) | 3 | 각 2핀 (`1, 2`) | 🟢 **보유 완료**<br>`public/models/pilotLamp.glb` | 단일 모델 재사용 (`Lens_Green` 슬롯 동적 색상 변경으로 RL/GL/YL 3색 표현) |
| 12 | **BZ** (경보 부저) | 1 | 2핀 (`+, -`) | 🟢 **보유 완료**<br>`buzzer.glb` / `alarm.glb` | 제어함 외함 규격에 맞춰 `alarm.glb` 또는 Φ22mm 패널 부저로 재사용 가능 |
| 13 | **M1, M2** (3상 유도전동기 — 도면 좌하단 주회로 부하) | 2 | 각 4핀 (`U, V, W, PE`) | 🟢 **신규 제작 완료**<br>`public/models/acMotor3p.glb` (112.7 KB) | `96.0 × 92.05 × 116.4 mm`, 냉각핀 주철 프레임 + `Motor_Shaft` 회전 슬롯 + 상단 단자함 명판(`U/V/W/PE`) |
| 14 | **TB1~TB4** (배전반 단자대) | 4 | `TB1(4P: L1,L2,L3,PE)`, `TB2(4P: M1)`, `TB3(4P: M2)`, `TB4(3P: E1,E2,E3)` | 🟢 **신규 제작 완료**<br>`public/models/terminalBlock_din.glb` (85.6 KB) | `52.0 × 22.0 × 30.0 mm`, DIN 레일 4P 바리어 단자대 + 8스크류 + `L1/L2/L3/PE` 마커 스트립 |
| 15 | **12P / 8P 소켓 베이스 & DIN 레일 기구물** | 1식 | 12P 소켓 ×3 (`EOCR, MC1, MC2`), 8P 소켓 ×4 (`X, T, FR, FLS`) | 🟢 **신규 제작 완료**<br>`public/models/socket_12p.glb` (170.9 KB)<br>`public/models/socket_8p.glb` (126.9 KB) | Q-Net 9p 공인 핀번호 각인 완료 (`12P: 1~6/7~12`, `8P: 6,5,4,3/7,8,1,2`) + DIN 클립 |

### B. 공개문제 02~18번 확장 및 `PlcLadderViewer.tsx` 추가 부품

| # | 부품명 | 적용 도면 / 시뮬레이터 | 현재 보유 현황 | 조치 필요 사항 |
|---|---|---|---|---|
| 16 | **리미트 스위치 (`LS`)** | 공개문제 05번 (셔터 제어) | 🟢 **보유 완료** (`public/models/limitSwitch.glb`) | 즉시 재사용 |
| 17 | **비상정지 스위치 (`EMS`)** | 산업 제어 공통 | 🟢 **보유 완료** (`public/models/emergencyStop.glb`) | 즉시 재사용 |
| 18 | **디지털 온도조절기 (`TC`) + 센서** | 공개문제 06번 (온도조절기 연동) | 🟢 **신규 제작 완료**<br>`public/models/tempController.glb` (105.5 KB) | `48.4 × 66.7 × 48.0 mm`, DIN 48×48mm + 독립 `[0,1]` UV `TC_Display`(PV/SV 7-세그먼트 동적 교체 지원) + `LED_Out` |
| 19 | **산업용 소형 PLC 본체 + I/O 모듈** | `PlcLadderViewer` (`I0.0~I0.3`, `Q0.0~Q0.3`) | 🟢 **신규 제작 완료**<br>`public/models/plcUnit.glb` (238.8 KB) | `90.0 × 62.0 × 100.0 mm`, 상/하 16스크류 단자 + 개별 동적 LED 슬롯(`LED_Run`, `LED_Err`, `LED_I0~I3`, `LED_Q0~Q3`) |

### `origin/circuit-diagram` 자산 집계
- **전체 19종 3D GLB 준비 완료 (🟢 100%)**: 기존 7종(`contactor`, `timer`, `selectorSwitch`, `pilotLamp`, `buzzer/alarm`, `limitSwitch`, `emergencyStop`) + Phase 3 신규 9종(`mccb_3p`, `eocr_12p`, `relay_8p`, `flickerRelay_8p`, `floatlessSwitch_8p`, `socket_12p`, `socket_8p`, `acMotor3p`, `terminalBlock_din`) + Phase 4 신규 4종(`pushButton_22mm`, `fuse_2p`, `tempController`, `plcUnit`) — **전기기능사 실기 01~18번 & PLC 래더 3D 에셋 완비 ✅**
- **신규 제작 잔여 (🔴)**: 0종

---

## 3. 향후 3D 에셋 제작 권장 우선순위

| 단계 | 작업 항목 | 대상 프로젝트 | 비고 |
|---|---|---|---|
| **Phase 1 (완료 ✅)** | `arduinoUno.glb` (601.6 KB) + `breadboard.glb` (153.9 KB) + `breadboard_link.glb` (261.7 KB) 패키징 | Smart Door Lock | `scripts/package_extra_models.py` 실행 및 GLB 2.0 무결성 검증 완료 |
| **Phase 2 (완료 ✅)** | `mfrc522.glb` (124.5 KB) + `rfidCard.glb` (36.1 KB) + `keypad4x4.glb` (70.3 KB) + `lcd1602_i2c.glb` (118.3 KB) 신규 제작 | Smart Door Lock | `scripts/generate_phase2_smartlock.py` 실행 및 GLB 2.0/시각 검수 완료 |
| **Phase 3 (완료 ✅)** | `mccb_3p.glb`, `eocr_12p.glb`, `relay_8p.glb`, `flickerRelay_8p.glb`, `floatlessSwitch_8p.glb`, `socket_12p.glb`, `socket_8p.glb`, `acMotor3p.glb`, `terminalBlock_din.glb` (9종, 총 908.7 KB) | `circuit-diagram` (공개문제 01번) | `scripts/generate_phase3_industrial.py` 실행 및 GLB 2.0/시각 검수 완료 |
| **Phase 4 (완료 ✅)** | `pushButton_22mm.glb` (90.5 KB) + `fuse_2p.glb` (70.3 KB) + `tempController.glb` (105.5 KB) + `plcUnit.glb` (238.8 KB) (4종, 총 505.2 KB) | `circuit-diagram` (02~18번 & PLC) | `scripts/generate_phase4_controls.py` 실행 및 GLB 2.0/시각 검수 완료 |
