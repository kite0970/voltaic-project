# Handoff: `electronics_components` 3D 에셋 표준화 및 `voltaic-project` 연동 가이드

## 1. 현재까지 완료된 작업 요약 (Done)

[electronics_components](file:///Users/kimsuyeon/Downloads/3d/electronics_components) 폴더 내 모든 3D 에셋의 검수, 폴리곤 최적화, 파트별 PBR 재질 분리, 스케일·원점 정규화 및 누락 부품 생성을 완료하여 **`voltaic-project`의 27종 부품 카탈로그 전체(100%)**가 준비되었습니다.

1. **폴리곤(트라이앵글) 최적화 완료**:
   - CAD 변환 원본의 중복 정점 병합(`remove_doubles`) + 평면 병합(`dissolve_limited`) + `DECIMATE(COLLAPSE)` 적용
   - 전체 용량 **63.5 MB → 13.45 MB** (개별 모델당 **20 KB ~ 342 KB**, **380 ~ 5,760 tris**)
2. **파트별 다중 PBR 재질(`materials`) 분할 부여 완료**:
   - 기존에 `materials: []`(무채색) 상태였던 모든 개별 모델에 대해 메쉬 아일랜드(Loose Parts) 및 기하학적 영역 분할을 수행하여 단일 메쉬 내 다중 `primitives`로 파트별 PBR 재질을 부여함 (버텍스 수 증가 없음)
3. **단위(`1 unit = 1 mm`) 및 원점(`(0, 0, 0)`) 정규화 완료**:
   - `cm` 단위였던 `battery_9V.gltf`를 `×10` 스케일 보정하여 전 모델 `mm` 단위로 통일
   - 모든 모델의 바운딩 박스 기준 **가로·세로 중심 `X = 0, Z = 0`, 바닥면 `Y = 0` (`min_y = 0`)**으로 정렬 완료 (에디터에서 회전 시 제자리 회전 보장)
4. **오염 데이터 정리 및 `scene.gltf` 추출 완료**:
   - `electrolytic snap` 내부에 잘못 들어 있던 `FUSE` 노드 제거, `Switch/MTS-102`의 `Untitled` 노드명 정규화
   - [scene.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/scene.gltf)에서 [DC MOTOR/DC Brushed Motor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DC%20MOTOR/DC%20Brushed%20Motor.gltf) 및 [SERVO MOTOR/ServoMotor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/SERVO%20MOTOR/ServoMotor.gltf) 분리 추출
5. **누락 부품 18종 신규 생성 완료**:
   - 기본/메이커 부품 3종(`cds`, `buzzer`, `lamp`), 배터리 전압별 홀더/SMPS 5종(`1.5V`, `3V`, `6V`, `12V`, `24V`), 산업용 제어 부품 8종(`timer`, `pilotLamp`, `alarm`, `limitSwitch`, `breaker`, `contactor`, `thermalRelay`, `Ø22 Rotary Selector`), 계측기 2종(`ammeter`, `voltmeter`) 생성 완료

---

## 2. `ComponentType` (27종) ↔ 3D 파일 및 동적 재질 매핑 레퍼런스

다음 단계에서 `voltaic-project/src/lib/circuit/models3d.ts`를 작성할 때 바로 참조할 수 있는 매핑 표입니다.

### 2-1. 기본 / 메이커 부품 (16종)

| `ComponentType` | 단자 (`terminals`) | 대표 3D 파일 경로 (`electronics_components/` 기준) | 바운딩 박스 (`W × H × D` mm) | 주요 재질 슬롯 (`materials[].name`) | 시뮬레이션 연동 포인트 |
|---|---|---|---|---|---|
| `battery` (1.5V) | `["+", "-"]` | [BATTERY/Battery Holder 1xAA 1.5V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%201xAA%201.5V.gltf) | `19.2 × 16.0 × 62.5` | `Plastic_Black`, `Metal_Copper`, `Plastic_Red`, `Metal_Silver` | `properties.voltage`에 따라 모델 분기 |
| `battery` (3V) | `["+", "-"]` | [BATTERY/Battery Holder 2xAA 3V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%202xAA%203V.gltf) | `34.4 × 16.0 × 62.5` | 동상 | 동상 |
| `battery` (6V) | `["+", "-"]` | [BATTERY/Battery Holder 4xAA 6V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%204xAA%206V.gltf) | `64.8 × 16.0 × 62.5` | 동상 | 동상 |
| `battery` (9V) | `["+", "-"]` | [battery_9V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/battery_9V.gltf) | `26.02 × 17.13 × 47.87` | `Metal_Silver`, `Metal_Copper`, `Plastic_Black` | 기본값(9V) |
| `battery` (12V) | `["+", "-"]` | [BATTERY/Battery Holder 8xAA 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/Battery%20Holder%208xAA%2012V.gltf) | `125.6 × 16.0 × 62.5` | `Plastic_Black`, `Metal_Copper`, `Plastic_Red`, `Metal_Silver` | 동상 |
| `battery` (24V) | `["+", "-"]` | [BATTERY/SMPS 24V 5A.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BATTERY/SMPS%2024V%205A.gltf) | `78.0 × 32.25 × 110.1` | `Metal_Aluminum`, `Plastic_Black`, `Lens_Green`, `Metal_Silver` | 상용 전원(SMPS) |
| `pushButton` | `["1", "2"]` | [push button/botton.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/push%20button/botton.gltf)<br>(또는 [tactile switch/tactil_btn_sq v4.glb](file:///Users/kimsuyeon/Downloads/3d/electronics_components/tactile%20switch/tactil_btn_sq%20v4.glb)) | `6.2 × 8.3 × 6.2`<br>(`12.0 × 10.63 × 13.54`) | `Plastic_Red`, `Plastic_Black`, `Metal_Silver` | `pressed` 시 캡(`Plastic_Red`) Y위치 하강, `nc` 여부로 녹색/적색 변경 |
| `slideSwitch` | `["1", "2"]` | [Switch/Selector Switch - SS12D00.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Selector%20Switch%20-%20SS12D00.gltf) | `8.59 × 3.71 × 9.5` | `Plastic_Black`, `Metal_Silver` | `on` 상태 표시 |
| `toggleSwitch` | `["1", "2"]` | [Switch/MTS-102.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/MTS-102.gltf) | `13.2 × 12.0 × 33.54` | `Plastic_Blue`, `Metal_Silver` | `on` 상태 표시 |
| `cds` | `["1", "2"]` | [CDS/GL5528 CDS.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CDS/GL5528%20CDS.gltf) | `5.1 × 13.95 × 5.1` | `CDS_Track_Orange`, `Ceramic_Cream`, `Glass_Clear`, `Metal_Silver` | `properties.light` 밝기 연동 |
| `resistor` | `["1", "2"]` | [RESISTOR/marron 1.1k.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/RESISTOR/marron%201.1k.gltf) | `10.8 × 2.4 × 7.2` | `Resistor_Tan`, `Band_Brown`, `Band_Red`, `Band_Gold`, `Metal_Silver` | 저항값(`resistance`)에 따라 색띠 머티리얼 컬러 동적 변경 |
| `potentiometer` | `["1", "W", "3"]` | [POTENTIOMETER/POTENTIOMETER.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/POTENTIOMETER/POTENTIOMETER.gltf) | `24.5 × 18.3 × 16.0` | `Plastic_Blue`, `Metal_Silver`, `Metal_Brass` | `wiper` (0~1) 값 연동 |
| `fuse` | `["1", "2"]` | [FUSE GLASS/3A Fuse.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/FUSE%20GLASS/3A%20Fuse.gltf)<br>(홀더: [Fuse Holder.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/FUSE%20GLASS/Fuse%20Holder.gltf)) | `20.0 × 5.1 × 5.1`<br>(`21.6 × 5.8 × 11.75`) | `Glass_Clear`, `Metal_Copper`, `Metal_Silver` | `blown: true` 시 내부 `Metal_Copper` 색상 어둡게/단선 표시 |
| `diode` | `["A", "K"]` | [DIODE/DIODE.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DIODE/DIODE.gltf) | `6.58 × 2.37 × 9.91` | `Plastic_Black`, `Diode_Stripe`, `Metal_Silver` | `Diode_Stripe` 쪽이 `K`(캐소드) 단자 |
| `led` | `["A", "K"]` | [led_5mm.glb](file:///Users/kimsuyeon/Downloads/3d/electronics_components/led_5mm.glb) | `5.37 × 5.63 × 24.29` | `LED_Lens_Red`, `Metal_Silver` | `LED_Lens_Red`의 `baseColor`를 `properties.color`(적/황/녹/청/백)로, `emissive` 강도를 전류(`I`)에 비례하여 변경 |
| `lamp` | `["1", "2"]` | [LAMP/Miniature Lamp E10.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/LAMP/Miniature%20Lamp%20E10.gltf) | `26.0 × 24.2 × 19.0` | `Glass_Clear`, `Filament_Glow`, `Metal_Brass`, `Plastic_Black`, `Metal_Silver` | 전류(`I`)에 비례하여 `Filament_Glow`의 `emissive` 밝기 조절 |
| `dcMotor` | `["+", "-"]` | [DC MOTOR/DC Brushed Motor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/DC%20MOTOR/DC%20Brushed%20Motor.gltf) | `20.0 × 15.0 × 38.0` | `BlackPlastic`, `BrownEpoxy`, `CopperContacts`, `glossmetal`, `stainless_steel` | 전압(`V`)에 비례하여 샤프트 회전 애니메이션 |
| `buzzer` | `["+", "-"]` | [BUZZER/Piezo Buzzer 12mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BUZZER/Piezo%20Buzzer%2012mm.gltf) | `12.0 × 14.65 × 12.0` | `Plastic_Black`, `Plastic_White`, `Metal_Brass`, `Metal_Silver` | 동작 시 음파/진동 링 표시 |
| `servo` | `["V+", "GND", "SIG"]` | [SERVO MOTOR/ServoMotor.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/SERVO%20MOTOR/ServoMotor.gltf) | `12.2 × 29.0 × 23.0` | `SG90_Blue`, `Plastic_White` | `properties.angle` (0~180°)에 따라 상단 혼(`Plastic_White`) 회전 |
| `ammeter` | `["+", "-"]` | [METER/Ammeter DC A.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/METER/Ammeter%20DC%20A.gltf) | `48.0 × 23.05 × 72.0` | `Plastic_Yellow`, `LCD_Screen`, `Plastic_Red`, `Plastic_Black`, `Metal_Silver` | 측정 전류 표시 |
| `voltmeter` | `["+", "-"]` | [METER/Voltmeter DC V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/METER/Voltmeter%20DC%20V.gltf) | `48.0 × 23.05 × 72.0` | `Plastic_Red`, `LCD_Screen`, `Plastic_Black`, `Metal_Silver` | 측정 전압 표시 |

---

### 2-2. 산업용 제어 부품 (11종 — `INDUSTRIAL_PARTS`)

| `ComponentType` | 단자 (`terminals`) | 대표 3D 파일 경로 (`electronics_components/` 기준) | 바운딩 박스 (`W × H × D` mm) | 주요 재질 슬롯 (`materials[].name`) |
|---|---|---|---|---|
| `relay` | `["A1", "A2", "COM", "NO", "NC"]` | [CIT AUTOMOTIVE RELAY/CIT AUTOMOTIVE RELAY.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CIT%20AUTOMOTIVE%20RELAY/CIT%20AUTOMOTIVE%20RELAY.gltf) | `22.61 × 36.58 × 15.27` | `Plastic_Blue`, `Metal_Silver` |
| `capacitor` | `["+", "-"]` | [CAPACITOR/C-VERT__...gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CAPACITOR/C-VERT__D-4__L-5__P-1,5__TMP-105__C-1u__U-16.gltf) | `4.0 × 4.0 × 8.5` | `Cap_Navy`, `Cap_Stripe` (`-` 단자 측), `Metal_Silver` |
| `selectorSwitch` | `["COM", "1", "2"]` | [Switch/Rotary Selector Switch 22mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Rotary%20Selector%20Switch%2022mm.gltf)<br>(기판형: [Switch/Selector Switch.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Selector%20Switch.gltf)) | `30.0 × 58.85 × 29.0`<br>(`12.7 × 10.26 × 8.1`) | `Plastic_Black`, `Plastic_White`, `Metal_Silver`, `Plastic_DarkGray` |
| `emergencyStop` | `["1", "2"]` | [Switch/Emergency Switch.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Switch/Emergency%20Switch.gltf) | `40.43 × 40.44 × 70.39` | `Plastic_Red`, `Plastic_Yellow`, `Plastic_Black`, `Metal_Silver` |
| `timer` | `["A1", "A2", "COM", "NO"]` | [TIMER RELAY/Timer Relay 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/TIMER%20RELAY/Timer%20Relay%2012V.gltf) | `21.5 × 55.8 × 27.5` | `Plastic_LightGray`, `Plastic_Blue`, `Plastic_White`, `Lens_Green`, `Lens_Red`, `Metal_Silver` |
| `pilotLamp` | `["1", "2"]` | [PILOT LAMP/Pilot Lamp 22mm.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/PILOT%20LAMP/Pilot%20Lamp%2022mm.gltf) | `29.0 × 46.5 × 29.0` | `Lens_Green` (`properties.color` 연동), `Plastic_Black`, `Metal_Brass`, `Metal_Silver` |
| `alarm` | `["+", "-"]` | [ALARM/Siren Alarm 12V.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/ALARM/Siren%20Alarm%2012V.gltf) | `52.0 × 54.0 × 52.0` | `Lens_Red` (경광등 발광), `Metal_Silver`, `Plastic_Black`, `Plastic_DarkGray` |
| `limitSwitch` | `["COM", "NO", "NC"]` | [LIMIT SWITCH/Limit Switch Roller.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/LIMIT%20SWITCH/Limit%20Switch%20Roller.gltf) | `33.7 × 71.0 × 18.1` | `Plastic_Blue`, `Metal_Silver`, `Plastic_Black`, `Metal_Brass` |
| `breaker` | `["1", "2"]` | [BREAKER/DC Circuit Breaker 1P.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/BREAKER/DC%20Circuit%20Breaker%201P.gltf) | `18.0 × 72.0 × 59.8` | `Plastic_LightGray`, `Plastic_White`, `Plastic_Blue`, `Plastic_Green`, `Metal_Silver` |
| `contactor` | `["A1", "A2", "1", "2", "13", "14", "21", "22"]` | [CONTACTOR/Magnetic Contactor MC.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/CONTACTOR/Magnetic%20Contactor%20MC.gltf) | `45.0 × 77.5 × 64.2` | `Plastic_Black`, `Plastic_DarkGray`, `Plastic_Blue`, `Plastic_Red`, `Metal_Brass`, `Metal_Silver` |
| `thermalRelay` | `["1", "2", "95", "96"]` | [THERMAL RELAY/Thermal Overload Relay THR.gltf](file:///Users/kimsuyeon/Downloads/3d/electronics_components/THERMAL%20RELAY/Thermal%20Overload%20Relay%20THR.gltf) | `45.0 × 64.0 × 57.5` | `Plastic_Black`, `Metal_Copper`, `Plastic_White`, `Plastic_Blue`, `Plastic_Red`, `Metal_Silver` |

---

## 3. 자동화 파이프라인 스크립트 위치 (재실행·수정용)

향후 모델 색상을 바꾸거나 폴리곤 비율, 치수를 조정하고 싶을 때 아래 스크립트들을 바로 재실행할 수 있습니다:

1. **폴리곤 최적화 스크립트 (Blender 5.0 CLI용)**:
   - 경로: [optimize_all.py](file:///Users/kimsuyeon/.gemini/antigravity-cli/brain/7cd831d3-dfec-4f7e-95aa-97dd26dcbfe8/scratch/optimize_all.py)
   - 실행: `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python <path>/optimize_all.py`
2. **파트별 PBR 재질 분할 · 스케일(`mm`) · 원점(`(0,0,0)`) 정규화 · 모터/서보 추출 스크립트 (순수 Python)**:
   - 경로: [fix_section4.py](file:///Users/kimsuyeon/.gemini/antigravity-cli/brain/7cd831d3-dfec-4f7e-95aa-97dd26dcbfe8/scratch/fix_section4.py)
   - 실행: `python3 <path>/fix_section4.py` (멱등성 보장 — 여러 번 실행해도 중복 스케일링/오류 없음)
3. **누락 부품 18종 파라메트릭 생성 스크립트 (순수 Python)**:
   - 경로: [generate_missing_parts.py](file:///Users/kimsuyeon/.gemini/antigravity-cli/brain/7cd831d3-dfec-4f7e-95aa-97dd26dcbfe8/scratch/generate_missing_parts.py)
   - 실행: `python3 <path>/generate_missing_parts.py`
4. **`voltaic-project/public/models/` 단일 `.glb` 패키징 스크립트 (순수 Python)**:
   - 경로: [package_glb_models.py](file:///Users/kimsuyeon/.gemini/antigravity-cli/brain/7cd831d3-dfec-4f7e-95aa-97dd26dcbfe8/scratch/package_glb_models.py)
   - 실행: `python3 <path>/package_glb_models.py`

---

## 4. 다음 단계 작업 목록 (Next Steps — Phase 3 & Phase 4)

다음 세션에서 `voltaic-project`에 3D 뷰어를 붙일 때 아래 순서대로 진행하면 됩니다:

1. **✅ Step 1 (완료): `voltaic-project/public/models/`로 단일 `.glb` 에셋 패키징 완료**
   - 27종 `ComponentType` 대표 모델(`<type>.glb`) + 전압별 배터리 6종(`battery_1_5v.glb` ~ `battery_24v.glb`) + 서브 변형 3종(`fuse_holder.glb`, `pushButton_tactile.glb`, `selectorSwitch_pcb.glb`) 등 **총 36개 `.glb` 파일(합계 3.76 MB)**이 [public/models](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models) 경로에 생성 및 검증 완료되었습니다.
2. **✅ Step 2 (완료): 3D 부품 메타데이터 및 단자 좌표 정의 ([models3d.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.ts), [models3d.test.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.test.ts))**
   - 27종 전체 부품(`MODELS_3D`), 전압별 배터리 6종(`BATTERY_MODELS_3D`), 보조 파생 3종(`VARIANT_MODELS_3D`)의 `.glb` 경로, 실제 바운딩 박스 치수(`size: Vec3`), 단자별 3D 로컬 좌표(`terminals: Record<string, Vec3>`), 동적 PBR 재질 슬롯(`dynamicMaterials`) 정의 완료.
   - 3D 회전·크기·월드 좌표 계산 헬퍼 함수(`getModel3dSpec`, `rotateVec3Y`, `size3dOf`, `componentWorldPosition3d`, `terminalWorldPosition3d`) 구현 및 36개 `.glb` 바이너리 대조 검증 통과.
3. **✅ Step 3 (완료): Three.js / React Three Fiber 의존성 설치 및 3D 회로 조립 페이지·외부 연동 구현**
   - [CircuitCanvas3D.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/CircuitCanvas3D.tsx): 27종 `.glb` 모델 렌더링, 단자 구슬 클릭 기반 3D 전선 연결(`clickTerminal`), 부품 3D 보드 드래그 이동(`moveComponent`), 스위치/버튼 더블클릭 토글, 실시간 시뮬레이션 시각화(LED·전구·표시등 발광 `emissive`, 저항 4색띠 자동 변경, DC모터 회전, 3D 전선 전류 입자 애니메이션) 구현 완료.
   - [Standalone3DBuilder.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/Standalone3DBuilder.tsx) & [/3d/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/3d/page.tsx): 바로 3D 회로 조립 화면으로 진입하며 외부 웹사이트에서 `<iframe>`으로 임베드할 수 있는 `/3d` 전용 라우트 구현 완료 (`?embed=1`, `?readonly=1`, `?c=<encodedCircuit>` 지원).
   - [bridge.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/embed/bridge.ts) & [EmbedModal.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/EmbedModal.tsx): 외부 웹사이트와 `window.postMessage`로 양방향 통신(`voltaic:load-doc`, `voltaic:add-component`, `voltaic:connect`, `voltaic:set-props`, `voltaic:circuit-change` 등)하는 브릿지 및 임베드 코드 복사 모달 구현 완료.
   - [next.config.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/next.config.ts): `/3d` 및 `/models/*` 경로에 `frame-ancestors *` 및 `Access-Control-Allow-Origin: *` 헤더 설정 완료.
4. **✅ Step 4 (완료): 라이선스 크레딧 표기 및 통합 테스트 웹페이지 구현**
   - `CircuitCanvas3D.tsx` 하단에 `dcMotor` / `servo` 배치 시 CC-BY-4.0 출처 배지 자동 표시.
   - **통합 테스트 벤치 웹페이지 ([/test-3d/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/test-3d/page.tsx))**:
     - **탭 1**: `<iframe src="/3d?embed=1">` 임베드 + 6가지 시나리오 원클릭 회로 조립(`voltaic:load-doc`) + 원격 부품 추가/단자 배선(`postMessage`) + 실시간 시뮬레이션 수치·BOM·이벤트 로그 모니터
     - **탭 2**: 전체 36종 `.glb` 3D 모델 턴테이블 뷰어 + 바운딩 박스 와이어프레임 + 3D 단자 핀 위치 구슬/좌표 전수 검수 갤러리
   - **순수 외부 웹사이트 데모 HTML ([external-host-demo.html](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/external-host-demo.html))**: 프레임워크 없는 일반 외부 HTML 페이지에서 `<iframe>`과 `postMessage`로 3D 회로를 제어하는 독립 예제 페이지.
   - Vitest 전체 12개 스위트(153개 테스트) 및 `next build` 프로덕션 빌드 무오류 통과.
