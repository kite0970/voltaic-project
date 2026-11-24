# Handoff: VOLTAIC 3D 에셋 파이프라인 · 회로 시뮬레이터 · 신규 부품(Phase 1~4) 인수인계 가이드

> **최종 갱신일**: 2026-11-24
> **작업 루트**: `/Users/kimsuyeon/Downloads/3d` (앱 저장소: `voltaic-project/`)
> **연결 원격 저장소**: `https://github.com/kite0970/voltaic-project.git`

---

## 1. 현재 Git 브랜치 및 워킹 트리 상태

| 로컬 브랜치 | 원격 추적 브랜치 | 최신 커밋 | 비고 |
|---|---|---|---|
| `main` *(현재 체크아웃)* | `origin/main` | `12e49d0` Soften connection feedback and circuit buzzer audio | `origin/main` 최신 커밋(`circuit-lab-vr/`, `README.md`) 반영 완료. 아래 로컬 3D/도면/신규 GLB 작업은 **미커밋(Uncommitted)** 상태로 보존 중 |
| `circuit-diagram` | `origin/circuit-diagram` | `d386726` feat: 전기기능사 실기 시퀀스 회로도 및 PLC 래더 산업 제어 시뮬레이터 신규 탭 추가 | 최신 커밋 추적 생성 완료. 로컬 3D 에디터와는 **아직 병합하지 않음** (요청 전까지 분리 유지) |
| `3d-only` | `origin/3d-only` | `3e8a637` Add 3D circuit builder, 36 GLB models, and external embed bridge (standalone) | 초기 36종 GLB 기준 독립 스냅샷 (최신 단자대·저항 UV·신규 20종 GLB는 아직 미푸시) |

### 주의사항 (테스트/설정)
- `origin/main` 업데이트로 독립 VR 프로젝트 `voltaic-project/circuit-lab-vr/`가 추가되었습니다.
- `circuit-lab-vr/src/*.test.js`(15개)는 `node:test` 기반 파일이므로 루트에서 `npm test` 실행 시 Vitest가 함께 탐지합니다.
  - 기존 루트 `src/` **13개 스위트 · 168개 테스트는 모두 통과**합니다.
  - 추후 로컬 설정 정리 시 `vitest.config.ts`에 `test: { exclude: ["circuit-lab-vr/**", "node_modules/**"] }`를 추가하면 깔끔하게 분리됩니다.

---

## 2. 현재까지 완료된 작업 요약 (Done)

### A. 3D 회로 빌더 · 외부 임베드 · 기본 28종 카탈로그 (웹 연동 완료)
1. **기본 27종 + 외부 연결 단자대(`terminalBlock`) = 총 28종 `ComponentType` 2D/3D 등록 완료**
   - [models3d.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.ts), [models3d.test.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/models3d.test.ts): 28종 대표 모델 + 전압별 배터리 6종 + 보조 변형 4종 = **38개 `.glb` 메타데이터 및 단자 좌표 등록·검증 완료**.
2. **외부 기기 연결용 다목적 DC 컨트롤러 (E-303) 2D 도면 및 실사용 검수 완료**
   - 2D 회로도([controller-schematic-2d.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/controller-schematic-2d.svg)) 및 3D 치수 반영 배치도([controller-layout-2d.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/controller-layout-2d.svg)) 생성 완료.
   - 7가지 실사용 전기 시나리오 + 3D 바운딩 박스 간섭 자동 검수([controller.test.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/controller.test.ts)) 통과.
3. **단일 저항 3D 모델(`resistor.glb`) IEC 60062 색띠 UV 텍스처 실시간 교체 시스템 완료**
   - [upgrade_resistor_uv.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_resistor_uv.py): 세라믹 몸통 전체에 원통형 `TEXCOORD_0` 부여.
   - [resistorColorCode.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/circuit/resistorColorCode.ts): 4색띠/5색띠 인코더·디코더 및 동적 `CanvasTexture` 생성기.
   - [Inspector.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/Inspector.tsx), [CircuitCanvas3D.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/CircuitCanvas3D.tsx), [/test-3d/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/test-3d/page.tsx): 단일 저항 모델에서 4/5색띠, 허용오차, 개별 색띠 클릭 조작 시 지오메트리 변경 없이 텍스처만 실시간 교체.
4. **3D 독립 빌더 및 외부 임베드 브릿지 완료**
   - `/3d` ([Standalone3DBuilder.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/Standalone3DBuilder.tsx)), `/test-3d`, [bridge.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/embed/bridge.ts), [EmbedModal.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/EmbedModal.tsx), [external-host-demo.html](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/external-host-demo.html).

### B. 신규 회로 부품 분석 및 Phase 1~4 20종 GLB 제작·패키징 완료 (웹 코드 미등록 상태)
- 분석 대상: `Smart-Door-Lock-System-main/`(아두이노 RFID+키패드 도어락) 및 `origin/circuit-diagram`(Q-Net 2025-2026 전기기능사 실기 + PLC 래더)
- 상세 부품 대조표: [3D_PARTS_ROADMAP.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/3D_PARTS_ROADMAP.md)
- **`public/models/` 전체 `.glb` 에셋 수**: 기존 38종 + 신규 20종 = **총 58개 `.glb` 완비**
  - 모든 파일 glTF 2.0 표준 준수, 외부 URI 0건, `extensionsRequired` 없음, `1 unit = 1 mm`, Y-up 수평 정렬, `accessors[0].min[1] == 0.0`, X/Z 원점 정렬.
  - **VR 웹(`circuit-lab-vr` Three.js `GLTFLoader` + `glb-model.jsx` + `audit-glb.py`) 전수 호환성 감사 통과**: **58/58 PASSED · 0 FAILED · 0 WARNINGS** (전 텍스처 POT 2의 거듭제곱 규격화, `arduinoUno.glb` VRAM 17.33MB→8.33MB 절감, `relay_8p.glb` `Cover_Clear` 분리 적용).

---

## 3. 신규 제작·패키징 완료된 20종 GLB 사양표 (`public/models/`)

> 아래 20종은 `.glb` 파일 생성·검수까지 완료되었으며, 사용자 요청에 따라 **`models3d.ts` / `catalog.ts` / 웹 3D 에디터 코드에는 아직 등록하지 않은 상태**입니다.

### Phase 1: 기존 원본 GLTF/GLB 변환·정규화 패키징 (3종)

| 파일명 | 크기 | 치수 (`W × H × D` mm) | 주요 재질 슬롯 | 비고 / 라이선스 |
|---|---:|---|---|---|
| `arduinoUno.glb` | 530.9 KB | `75.49 × 11.92 × 53.34` | `Arduino_PCB`, `Arduino_USB_Port`, `Arduino_ATmega328P`, `Arduino_Header_*` 등 12종 | CC-BY-4.0 (`kakaeka`), 원본 4.4MB→531KB, VR VRAM 8.33MB 최적화, 수평(+Y)·1mm 정규화 |
| `breadboard.glb` | 153.9 KB | `83.00 × 8.50 × 55.78` | `Breadboard_Body` | CC-BY-4.0 (`syukurmanhia3`), 400홀 하프 보드, `KHR_materials_pbrSpecularGlossiness`→표준 PBR 변환 완료 |
| `breadboard_link.glb` | 261.7 KB | `9.69 × 10.68 × 4.87` | `Metal_Silver`, `Plastic_Red` | 브레드보드 점퍼 링크 클립 |

### Phase 2: `Smart-Door-Lock-System-main` 신규 제작 (4종)

| 파일명 | 크기 | 치수 (`W × H × D` mm) | 동적 연동 슬롯 / 특징 |
|---|---:|---|---|
| `mfrc522.glb` | 124.5 KB | `60.00 × 6.50 × 40.00` | `LED_Power`(발광), 8P 2.54mm SPI 헤더(`SDA~3.3V`), 13.56MHz 안테나 실크스크린 |
| `rfidCard.glb` | 36.1 KB | `85.60 × 0.85 × 54.00` | ISO/IEC 14443A 표준 R3.18 라운드 PVC 카드, `RFID_Card_Front` |
| `keypad4x4.glb` | 70.3 KB | `69.00 × 3.20 × 91.08` | 16개 양각 돔 키(`1~9, 0, A~D, *, #`) + 하단 8선 플랫 리본 + 8P 2.54mm 커넥터(`R1~R4, C1~C4`) |
| `lcd1602_i2c.glb` | 118.3 KB | `80.00 × 19.00 × 36.00` | **독립 `[0,1]` UV `LCD_Screen`**(실시간 `CanvasTexture` 16×2 문자 교체 지원) + 후면 PCF8574 I2C 백팩/4P 헤더(`GND, VCC, SDA, SCL`) |

### Phase 3: 전기기능사 공개문제 01번 핵심 부품 (9종)

| 파일명 | 크기 | 치수 (`W × H × D` mm) | 동적 연동 슬롯 / Q-Net 9p 공인 핀맵 |
|---|---:|---|---|
| `mccb_3p.glb` | 89.4 KB | `75.00 × 68.00 × 130.00` | `MCCB_Lever`(차단기 레버), 3P 6단자(`1,3,5 → 2,4,6`) |
| `eocr_12p.glb` | 77.0 KB | `54.00 × 68.20 × 70.00` | `LED_Power`, `LED_Trip`, 3개 설정 노브(`D-TIME/O-TIME/LOAD`), 12P(`1~6 / 7~12`) |
| `relay_8p.glb` | 128.0 KB | `35.00 × 56.05 × 35.00` | `Cover_Clear` 투명 커버(VR `Glass` 발광 필터 분리) 내부 구리 코일·접점 + `LED_Coil` + 8P 옥탈 플러그 |
| `flickerRelay_8p.glb` | 84.9 KB | `40.00 × 62.23 × 48.00` | `LED_Power`, `LED_Flicker`, 0~10초 다이얼(`2-7 COIL / 8-5 NC / 8-6 NO`) |
| `floatlessSwitch_8p.glb` | 77.9 KB | `40.00 × 62.00 × 48.00` | `LED_Power`, `LED_Water`, `E1(7)/E2(8)/E3(1)` 수위 다이어그램 명판 |
| `socket_12p.glb` | 170.9 KB | `48.00 × 26.35 × 68.00` | Q-Net 9p 표준 12P 소켓 (`1~6 / 7~12` 각인) + 12스크류 + DIN 클립 |
| `socket_8p.glb` | 126.9 KB | `40.00 × 24.35 × 56.00` | Q-Net 9p 표준 8P 소켓 (**`6,5,4,3 / 7,8,1,2`** 각인) + 8스크류 + DIN 클립 |
| `acMotor3p.glb` | 112.7 KB | `96.00 × 92.05 × 116.40` | `Motor_Shaft`(회전 슬롯), 냉각핀 주철 프레임 + 상단 단자함 명판(`U/V/W/PE`) |
| `terminalBlock_din.glb` | 85.6 KB | `52.00 × 22.00 × 30.00` | DIN 4P 바리어 단자대(`TB1~TB4`) + 8스크류 + `L1/L2/L3/PE` 마커 스트립 |

### Phase 4: 산업제어 확장 (4종)

| 파일명 | 크기 | 치수 (`W × H × D` mm) | 동적 연동 슬롯 / 특징 |
|---|---:|---|---|
| `pushButton_22mm.glb` | 90.5 KB | `30.00 × 54.00 × 29.60` | `Button_Cap`(동적 적/녹 색상 & 눌림), Φ22mm 크롬 베젤 + 1a1b 4단자 |
| `fuse_2p.glb` | 70.3 KB | `36.00 × 58.00 × 78.00` | `Fuse_Carrier`, `LED_Blown`, DIN 2P 10×38mm (`F1 L1` 갈색 / `F2 L3` 회색) |
| `tempController.glb` | 105.5 KB | `48.40 × 66.70 × 48.00` | **독립 `[0,1]` UV `TC_Display`**(실시간 PV/SV 7-세그먼트 교체 지원) + `LED_Out` |
| `plcUnit.glb` | 238.8 KB | `90.00 × 62.00 × 100.00` | **개별 동적 LED 10개**(`LED_Run`, `LED_Err`, `LED_I0~I3`, `LED_Q0~Q3`) + 상/하 16스크류 단자 |

---

## 4. 자동화 스크립트 인덱스 (`voltaic-project/scripts/`)

| 스크립트 | 용도 | 실행 명령 |
|---|---|---|
| [optimize_all.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/optimize_all.py) | `electronics_components/` Blender 5.0 폴리곤 최적화 | `Blender --background --python scripts/optimize_all.py` |
| [fix_section4.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/fix_section4.py) | PBR 재질 분할·mm 스케일·원점 정규화·모터/서보 추출 | `python3 scripts/fix_section4.py` |
| [generate_missing_parts.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/generate_missing_parts.py) | 기본 카탈로그 누락 부품 18종 생성 | `python3 scripts/generate_missing_parts.py` |
| [package_glb_models.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/package_glb_models.py) | 기본 38종 `.glb` 패키징 (`terminalBlock` 포함) | `python3 scripts/package_glb_models.py` |
| [upgrade_resistor_uv.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_resistor_uv.py) | `resistor.glb` 원통형 UV(`TEXCOORD_0`) 업그레이드 | `python3 scripts/upgrade_resistor_uv.py` |
| [export_controller_2d_svg.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/export_controller_2d_svg.tsx) | E-303 컨트롤러 2D 회로도/배치도 SVG 출력 모듈 | `controller.test.ts`에서 호출 |
| [package_extra_models.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/package_extra_models.py) | **Phase 1**: `arduinoUno.glb`, `breadboard.glb`, `breadboard_link.glb` 패키징 | `python3 scripts/package_extra_models.py` |
| [generate_phase2_smartlock.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/generate_phase2_smartlock.py) | **Phase 2**: Smart Lock 4종 신규 GLB 생성 | `python3 scripts/generate_phase2_smartlock.py` |
| [generate_phase3_industrial.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/generate_phase3_industrial.py) | **Phase 3**: 전기기능사 핵심 9종 신규 GLB 생성 | `python3 scripts/generate_phase3_industrial.py` |
| [generate_phase4_controls.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/generate_phase4_controls.py) | **Phase 4**: 산업제어 확장 4종 신규 GLB 생성 | `python3 scripts/generate_phase4_controls.py` |
| [export_smartlock_2d_svgs.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/export_smartlock_2d_svgs.tsx) | **Smart Door Lock 5단계 2D 회로도/3D 연동 SVG 출력** (`SL-101`~`SL-105`) | `smartDoorLock.test.ts`에서 호출 |

---

## 5. Smart Door Lock 5단계 실습 회로 & 2D↔3D 연동 (완료)

`Smart-Door-Lock-System-main`의 핀맵(`Codes/Diagram.json` · `Codes/Sketch.ino`)을 그대로 따르면서, 실물 LED 보호용 `220Ω` 저항(`R1`, `R2`)을 추가한 5단계 누적 실습 커리큘럼을 웹 에디터·도면·메이커 프로젝트·템플릿·`/test-3d`에 완전 통합했습니다.

| 도면 번호 | 단계 | 추가 부품 | 2D 회로도 SVG | 핵심 핀 연결 |
|---|---|---|---|---|
| `SL-101` | 1단계: 전원·상태 LED·부저 | `U1`(Arduino Uno), `R1`/`R2`(220Ω), `LED1`(초록), `LED2`(빨강), `BZ1` | [smartlock-step1.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/smartlock-step1.svg) | `D7→R1→LED1`, `D8→R2→LED2`, `A0→BZ1` |
| `SL-102` | 2단계: SG90 서보 잠금장치 | `SV1`(SG90 Servo) | [smartlock-step2.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/smartlock-step2.svg) | `5V→V+`, `GND→GND`, `D6→SIG` (`0°↔90°`) |
| `SL-103` | 3단계: 16×2 I2C LCD | `LCD1`(1602 I2C LCD) | [smartlock-step3.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/smartlock-step3.svg) | `5V→VCC`, `GND→GND`, `A4→SDA`, `A5→SCL` |
| `SL-104` | 4단계: MFRC522 RFID 리더 | `RFID1`(MFRC522 3.3V SPI) | [smartlock-step4.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/smartlock-step4.svg) | **`3.3V→3.3V`**, `D10→SDA`, `D13→SCK`, `D11→MOSI`, `D12→MISO`, `D9→RST` |
| `SL-105` | 5단계(완성): 4×4 키패드 | `KP1`(4×4 멤브레인 키패드) | [smartlock-step5.svg](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/smartlock-step5.svg) | `R1~R3→A1~A3`, `R4→D0`, `C1~C4→D2~D5` |

- **2D ↔ 3D 매끄러운 연동 구현**:
  - `models3d.ts`: `arduinoUno`, `mfrc522`, `keypad4x4`, `lcd1602`의 실측 mm 핀 좌표(상·하 헤더 핀 22개 포함) 등록 및 전 단계 3D 바운딩 박스 간섭 **0건** + 2D 직교 배선 fallback **0건** 자동 테스트 검증.
  - `CircuitCanvas3D.tsx`: `LCD_Screen` 실시간 5×7 도트매트릭스 `CanvasTexture` 렌더링, `mfrc522` `LED_Power` 발광, `SG90` 3D 래치 암 `0°↔90°` 실시간 회전 애니메이션, 3D 상에서 `U1` 더블클릭 즉시 잠금/해제 토글.
  - `simulate.ts` & `Inspector.tsx`: Arduino Uno 자체 5V/3.3V 전원·CMOS GPIO MNA 해석, **MFRC522를 5V에 잘못 연결 시 `rfid-overvoltage` 과전압 경고** 검출, Inspector에서 RFID 카드 태그(등록/미등록) 및 4×4 키패드 `1234#` 직접 입력 시뮬레이션.
- **검증 결과**: `npm test` **14/14 파일 · 188/188 테스트 통과**, `npm run build` **Next.js 프로덕션 빌드 및 정적 페이지 7/7 성공**.

---

## 6. 다음 세션 권장 작업 (Next Steps)

1. **전기기능사 01번 / PLC 제어함 3D 데모 확장**
   - Phase 3~4 GLB(`mccb_3p`, `fuse_2p`, `eocr_12p`, `contactor`, `relay_8p`, `timer`, `flickerRelay_8p`, `floatlessSwitch_8p`, `acMotor3p`, `tempController`, `plcUnit`)를 `catalog.ts`/`models3d.ts`에 등록하고 제어함 실습 회로 구성.
2. **브랜치 통합 및 Git 푸시**
   - 필요 시 `circuit-diagram` 브랜치(`ExamSequenceViewer`, `PlcLadderViewer`)의 2개 탭 통합 후 원격 브랜치 커밋 및 푸시.

---

## 7. 라이선스 크레딧 요약 (CC-BY-4.0 필수 표기 대상)

| 모델 | 출처 / 작성자 | 라이선스 |
|---|---|---|
| `dcMotor.glb`, `servo.glb` | "Electronics Components" by `Aficionado` (Sketchfab) | CC-BY-4.0 |
| `arduinoUno.glb` | "Arduino Uno" by `kakaeka` (Sketchfab) | CC-BY-4.0 |
| `breadboard.glb` | "Breadboard Arduino" by `syukurmanhia3` (Sketchfab) | CC-BY-4.0 |
| 그 외 절차적/CAD 생성 모델 54종 | VOLTAIC 자체 파이프라인 생성 | 프로젝트 라이선스 |
