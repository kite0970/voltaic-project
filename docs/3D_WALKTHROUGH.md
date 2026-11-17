# 3D 부품 모델 최적화 · PBR 재질 부여 · 누락 부품 생성 완료 보고서 (Walkthrough)

## 1. 작업 요약

`voltaic-project`의 전체 카탈로그 **27종 부품(100%)** 및 전원 전압별 파생 규격이 [electronics_components](file:///Users/kimsuyeon/Downloads/3d/electronics_components) 폴더 안에 모두 준비되었습니다.

- **기존 모델 정리 및 최적화 (43종 — `scene.gltf` 추출 2종 포함)**:
  - 폴리곤 경량화: 총 **63.5 MB → 13.45 MB** (개별 모델당 20 ~ 342 KB, 386 ~ 5,760 tris)
  - 파트별 다중 PBR 재질(`materials`) 분할 부여 완료
  - 스케일(`1 unit = 1 mm`) 및 바닥 중심 원점 `(X=0, Y=0, Z=0)` 정규화 완료
  - [DC MOTOR/DC Brushed Motor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DC%20MOTOR/DC%20Brushed%20Motor.gltf) 및 [SERVO MOTOR/ServoMotor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/SERVO%20MOTOR/ServoMotor.gltf) 분리 추출 완료
- **신규 누락 부품 생성 (18종)**:
  - 메이커 핵심 누락 부품 3종(`cds`, `buzzer`, `lamp`), 전원 전압별 배터리 홀더/SMPS 5종(`1.5V`, `3V`, `6V`, `12V`, `24V`), 산업용 제어 부품 8종(`timer`, `pilotLamp`, `alarm`, `limitSwitch`, `breaker`, `contactor`, `thermalRelay`, `Ø22 Rotary Selector`), 계측기 2종(`ammeter`, `voltmeter`)을 실제 부품 규격(mm)과 다중 PBR 재질로 생성 완료
- **`voltaic-project/public/models/` 단일 `.glb` 패키징 완료 (36종)**:
  - 27종 `ComponentType` 대표 모델(`<ComponentType>.glb`) + 전압별 배터리 6종(`battery_1_5v.glb` ~ `battery_24v.glb`) + 보조 파생 모델 3종(`fuse_holder.glb`, `pushButton_tactile.glb`, `selectorSwitch_pcb.glb`) 등 **총 36개 단일 바이너리 `.glb` 파일(총 용량 3.76 MB)**을 [voltaic-project/public/models](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models)에 배포 및 헤더/청크 검증 완료
- **3D 부품 메타데이터 및 단자 좌표 정의 완료 ([models3d.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.ts), [models3d.test.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.test.ts))**:
  - `CATALOG`의 27종 전체 부품 및 배터리 전압(1.5V~24V)별 `.glb` 경로, 바운딩 박스 치수(`size`), 단자별 3D 로컬 좌표(`terminals`), 시뮬레이션 상태 연동 재질(`dynamicMaterials`), 3D 월드 좌표/회전 변환 함수(`getModel3dSpec`, `rotateVec3Y`, `size3dOf`, `componentWorldPosition3d`, `terminalWorldPosition3d`) 구현 및 검증 완료
- **인터랙티브 3D 회로 조립 캔버스 및 외부 웹사이트 연동 구조 완료**:
  - [CircuitCanvas3D.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/CircuitCanvas3D.tsx): 3D 모델을 보드 위에 배치·드래그·회전하고, 3D 단자 구슬을 클릭해 전선을 연결하며, 시뮬레이션 결과(LED/전구/표시등 발광, 저항 색띠, 모터 회전, 3D 전선 전류 흐름)를 실시간으로 렌더링
  - [/3d/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/3d/page.tsx) & [Standalone3DBuilder.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/Standalone3DBuilder.tsx): 독립 3D 회로 조립 페이지 및 외부 사이트 `<iframe>` 임베드 모드(`?embed=1`, `?readonly=1`, `?c=...`) 제공
  - [bridge.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/embed/bridge.ts) & [EmbedModal.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/EmbedModal.tsx): 외부 웹사이트와 `window.postMessage`로 회로를 양방향 제어·수신하는 브릿지 및 임베드 스니펫 모달 구현 (단위 테스트 12개 파일 153개 항목 및 `next build` 통과)
  - **통합 테스트 웹페이지 ([/test-3d/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/test-3d/page.tsx)) & 외부 데모 ([external-host-demo.html](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/external-host-demo.html))**:
    - `/test-3d`: (1) `<iframe>` 임베드 및 `postMessage` 양방향 원격 회로 조립·시나리오 테스트 + 실시간 시뮬레이션/BOM 수신 모니터, (2) 36종 전체 `.glb` 3D 모델 및 단자 핀 3D 좌표 전수 검수 갤러리 제공
    - `/external-host-demo.html`: 순수 HTML/JS 외부 사이트에서 `<iframe>`으로 3D 회로를 임베드·제어하는 데모 페이지

---

## 2. 신규 생성된 18종 부품 상세 내역

| 카탈로그 ID | 생성된 파일 경로 | 트라이앵글 수 | 적용된 PBR 재질 슬롯 (`materials`) | 치수 (`W × H × D` mm) |
|---|---|---|---|---|
| `cds` | [CDS/GL5528 CDS.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CDS/GL5528%20CDS.gltf) | 484 tris | `CDS_Track_Orange` (감광 패턴), `Ceramic_Cream`, `Glass_Clear`, `Metal_Silver` | `5.1 × 13.95 × 5.1` |
| `buzzer` | [BUZZER/Piezo Buzzer 12mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BUZZER/Piezo%20Buzzer%2012mm.gltf) | 440 tris | `Plastic_Black` (원통 바디), `Plastic_White` (`+` 마킹), `Metal_Brass` (진동판), `Metal_Silver` | `12.0 × 14.65 × 12.0` |
| `lamp` | [LAMP/Miniature Lamp E10.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/LAMP/Miniature%20Lamp%20E10.gltf) | 1,216 tris | `Glass_Clear` (유리구), `Filament_Glow` (필라멘트), `Metal_Brass` (E10 베이스), `Plastic_Black` (소켓), `Metal_Silver` | `26.0 × 24.2 × 19.0` |
| `battery` (1.5V) | [BATTERY/Battery Holder 1xAA 1.5V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%201xAA%201.5V.gltf) | 380 tris | `Plastic_Black` (홀더), `Metal_Copper` / `Plastic_DarkGray` (AA 셀), `Plastic_Red` (`+`), `Metal_Silver` | `19.2 × 16.0 × 62.5` |
| `battery` (3V) | [BATTERY/Battery Holder 2xAA 3V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%202xAA%203V.gltf) | 664 tris | `Plastic_Black`, `Metal_Copper`, `Plastic_DarkGray`, `Plastic_Red`, `Metal_Silver` | `34.4 × 16.0 × 62.5` |
| `battery` (6V) | [BATTERY/Battery Holder 4xAA 6V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%204xAA%206V.gltf) | 1,232 tris | `Plastic_Black`, `Metal_Copper`, `Plastic_DarkGray`, `Plastic_Red`, `Metal_Silver` | `64.8 × 16.0 × 62.5` |
| `battery` (12V) | [BATTERY/Battery Holder 8xAA 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%208xAA%2012V.gltf) | 2,368 tris | `Plastic_Black`, `Metal_Copper`, `Plastic_DarkGray`, `Plastic_Red`, `Metal_Silver` | `125.6 × 16.0 × 62.5` |
| `battery` (24V) | [BATTERY/SMPS 24V 5A.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/SMPS%2024V%205A.gltf) | 664 tris | `Metal_Aluminum` (타공 섀시), `Plastic_Black` (단자대), `Lens_Green` (전원등), `Plastic_Yellow` (V-ADJ), `Metal_Silver` | `78.0 × 32.25 × 110.1` |
| `timer` | [TIMER RELAY/Timer Relay 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/TIMER%20RELAY/Timer%20Relay%2012V.gltf) | 724 tris | `Plastic_LightGray` (몸체), `Plastic_Blue` (타임 노브), `Plastic_White` (눈금판), `Lens_Green` / `Lens_Red`, `Metal_Silver` (8핀) | `21.5 × 55.8 × 27.5` |
| `pilotLamp` | [PILOT LAMP/Pilot Lamp 22mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/PILOT%20LAMP/Pilot%20Lamp%2022mm.gltf) | 832 tris | `Lens_Green` (Ø22 발광 돔), `Plastic_Black` (베젤/바디), `Plastic_DarkGray` (고정너트), `Metal_Brass`, `Metal_Silver` | `29.0 × 46.5 × 29.0` |
| `alarm` | [ALARM/Siren Alarm 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/ALARM/Siren%20Alarm%2012V.gltf) | 1,520 tris | `Lens_Red` (경광 돔), `Metal_Silver` (내부 반사경/단자), `Plastic_Black` / `Plastic_DarkGray` (사이렌 그릴 베이스) | `52.0 × 54.0 × 52.0` |
| `limitSwitch` | [LIMIT SWITCH/Limit Switch Roller.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/LIMIT%20SWITCH/Limit%20Switch%20Roller.gltf) | 544 tris | `Plastic_Blue` (바디), `Metal_Silver` (헤드/레버 암/3단자), `Plastic_Black` (롤러 휠), `Metal_Brass` | `33.7 × 71.0 × 18.1` |
| `breaker` | [BREAKER/DC Circuit Breaker 1P.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BREAKER/DC%20Circuit%20Breaker%201P.gltf) | 412 tris | `Plastic_LightGray` / `Plastic_White` (DIN 모듈), `Plastic_Blue` (차단 레버), `Plastic_Green` (상태창), `Metal_Silver` | `18.0 × 72.0 × 59.8` |
| `contactor` | [CONTACTOR/Magnetic Contactor MC.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CONTACTOR/Magnetic%20Contactor%20MC.gltf) | 856 tris | `Plastic_Black` / `Plastic_DarkGray` (본체), `Plastic_Blue` / `Plastic_Red` (가동 표시창), `Metal_Brass`, `Metal_Silver` (8단자) | `45.0 × 77.5 × 64.2` |
| `thermalRelay` | [THERMAL RELAY/Thermal Overload Relay THR.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/THERMAL%20RELAY/Thermal%20Overload%20Relay%20THR.gltf) | 528 tris | `Plastic_Black`, `Metal_Copper` (상단 3핀), `Plastic_White` (전류 다이얼), `Plastic_Blue` (RESET), `Plastic_Red` (TEST), `Metal_Silver` | `45.0 × 64.0 × 57.5` |
| `selectorSwitch` (산업용) | [Switch/Rotary Selector Switch 22mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Rotary%20Selector%20Switch%2022mm.gltf) | 556 tris | `Plastic_Black` (회전 노브/접점 블록), `Plastic_White` (위치 마커), `Metal_Silver` (베젤/3단자), `Plastic_DarkGray` | `30.0 × 58.85 × 29.0` |
| `ammeter` | [METER/Ammeter DC A.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/METER/Ammeter%20DC%20A.gltf) | 428 tris | `Plastic_Yellow` (바디), `LCD_Screen` (액정), `Plastic_Red` (`+`), `Plastic_Black` (`-`/다이얼), `Metal_Silver` | `48.0 × 23.05 × 72.0` |
| `voltmeter` | [METER/Voltmeter DC V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/METER/Voltmeter%20DC%20V.gltf) | 428 tris | `Plastic_Red` (바디/`+`), `LCD_Screen` (액정), `Plastic_Black` (`-`/다이얼), `Metal_Silver` | `48.0 × 23.05 × 72.0` |

---

## 3. 기존 43종 부품의 PBR 재질 분할 및 정규화 요약

| 부품 분류 | 대상 파일 | 적용된 PBR 재질 슬롯 (`materials`) | 정규화된 치수 (`mm`) |
|---|---|---|---|
| **DC 모터 (추출)** | [DC MOTOR/DC Brushed Motor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DC%20MOTOR/DC%20Brushed%20Motor.gltf) | `BlackPlastic`, `BrownEpoxy`, `CopperContacts`, `glossmetal`, `stainless_steel` | `20.0 × 15.0 × 38.0` |
| **서보 모터 (추출)** | [SERVO MOTOR/ServoMotor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/SERVO%20MOTOR/ServoMotor.gltf) | `SG90_Blue`, `Plastic_White` | `12.2 × 29.0 × 23.0` |
| **9V 배터리** | [battery_9V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/battery_9V.gltf) | `Metal_Silver`, `Metal_Copper`, `Plastic_Black` | `26.02 × 17.13 × 47.87` |
| **5mm LED** | [led_5mm.glb](file:///Users/kimsuyeon/Downloads/3d/electronics_components/led_5mm.glb) | `LED_Lens_Red`, `Metal_Silver` | `5.37 × 5.63 × 24.29` |
| **고정 저항** | [RESISTOR/marron 1.1k.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/RESISTOR/marron%201.1k.gltf)<br>[RESISTOR/rouge 2.1k.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/RESISTOR/rouge%202.1k.gltf) | `Resistor_Tan`, `Band_Brown`, `Band_Red`, `Band_Gold`, `Metal_Silver` | `10.8 × 2.4 × 7.2` |
| **정류 다이오드** | [DIODE/DIODE.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DIODE/DIODE.gltf) | `Plastic_Black`, `Diode_Stripe`, `Metal_Silver` | `6.58 × 2.37 × 9.91` |
| **유리관 퓨즈** | [FUSE GLASS/3A Fuse.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/FUSE%20GLASS/3A%20Fuse.gltf) | `Glass_Clear`, `Metal_Silver`, `Metal_Copper` | `20.0 × 5.1 × 5.1` |
| **전해 콘덴서** | [CAPACITOR/C-VERT__...gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CAPACITOR/C-VERT__D-4__L-5__P-1,5__TMP-105__C-1u__U-16.gltf) 외 2종 | `Cap_Navy`, `Cap_Stripe`, `Metal_Silver` | `4.0 × 4.0 × 8.5` |
| **비상정지 스위치** | [Switch/Emergency Switch.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Emergency%20Switch.gltf) | `Plastic_Red`, `Plastic_Yellow`, `Plastic_Black`, `Metal_Silver` | `40.43 × 40.44 × 70.39` |
| **토글 스위치** | [Switch/MTS-102.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/MTS-102.gltf) | `Plastic_Blue`, `Metal_Silver` | `13.2 × 12.0 × 33.54` |
| **슬라이드 스위치** | [Switch/Selector Switch - SS12D00.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Selector%20Switch%20-%20SS12D00.gltf) | `Plastic_Black`, `Metal_Silver` | `8.59 × 3.71 × 9.5` |
| **푸시/택트 버튼** | [push button/botton.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/push%20button/botton.gltf)<br>[tactile switch/tactil_btn_sq v4.glb](file:///Users/kimsuyeon/Downloads/3d/electronics_components/tactile%20switch/tactil_btn_sq%20v4.glb) | `Plastic_Red`, `Plastic_Black`, `Metal_Silver` | `6.2 × 8.3 × 6.2`<br>`12.0 × 10.63 × 13.54` |
| **가변저항** | [POTENTIOMETER/POTENTIOMETER.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/POTENTIOMETER/POTENTIOMETER.gltf) | `Plastic_Blue`, `Metal_Silver`, `Metal_Brass` | `24.5 × 18.3 × 16.0` |
| **릴레이** | [CIT AUTOMOTIVE RELAY/...gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CIT%20AUTOMOTIVE%20RELAY/CIT%20AUTOMOTIVE%20RELAY.gltf) | `Plastic_Blue`, `Metal_Silver` | `22.61 × 36.58 × 15.27` |
