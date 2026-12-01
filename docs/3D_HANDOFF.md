# Handoff: VOLTAIC 3D Tier-1 에셋 파이프라인 · VR 동기화 · 스마트 도어락 시연 스탠드 인수인계 가이드

> **최종 갱신일**: 2026-12-01  
> **작업 루트**: `/Users/kimsuyeon/Downloads/3d` (앱 저장소: `voltaic-project/`)  
> **연결 원격 저장소**: `https://github.com/kite0970/voltaic-project.git`

---

## 1. 현재 Git 브랜치 및 검증 상태

| 로컬 브랜치 | 원격 추적 브랜치 | 최신 커밋 | 비고 |
|---|---|---|---|
| `main` *(현재 체크아웃)* | `origin/main` | `12e49d0` Soften connection feedback and circuit buzzer audio | 로컬 워킹 트리에 **60종 Tier-1 GLB 업그레이드 + `circuit-lab-vr` 38종 동기화 + Draco/WebP 압축 미러 + 문서/스크립트**가 반영되어 있음 (미커밋 상태) |
| `3d-only` | `origin/3d-only` | `466749b` feat: Phase 1~4 3D GLB 58종(VR 검증 완료) 및 Smart Door Lock 5단계 실습 회로·2D↔3D 연동 업로드 | 이전 1차 업로드본 (이번 Tier-1 60종 업그레이드 반영 전) |
| `circuit-diagram` | `origin/circuit-diagram` | `d386726` feat: 전기기능사 실기 시퀀스 회로도 및 PLC 래더 산업 제어 시뮬레이터 신규 탭 추가 | 로컬 3D 에디터와는 아직 미병합 (분리 유지) |

### 보존 대상 (미수정)
- `peri-main/`: 요청에 따라 **일절 건드리지 않음** (기존 Tier-1 완료 상태 유지)
- `electronics_components/`: 원본 raw GLTF / `.skp` 백업으로 **미수정 보존**
- `voltaic-project/src/lib/circuit/catalog.ts`, `models3d.ts`: **삼성 도어락 미등록 유지** (기존 32종 카탈로그·44개 메타데이터 그대로 유지)

### 테스트 · 감사 · 빌드 검증 상태 (2026-12-01 기준)
- **Tier-1 GLB 전수 품질 감사 (`audit_tier1_glbs.py`)**: **60/60 PASSED · 0 FAILED** (`22.81 MB`, `158,013 tris`, **ORM 60/60**, **Normal 60/60**, **Vertex AO `COLOR_0` 60/60**, **POT 텍스처 100%**, `Y_min == 0.0`, 외부 URI 0건)
- **Draco+WebP 압축 미러 (`public/models_compressed/`)**: **60/60 압축 완료** (`22.81 MB → 4.13 MB`, **-81.9%** 절감)
- **VR 코드 생성 3D 오브젝트 Tier-1 GLB 12종 (`public/models_vr_props/`)**: **12/12 PASSED** (`8.70 MB`, `35,410 tris`, **ORM 12/12**, **Normal 12/12**, **Vertex AO 12/12**, **POT 100%**, `Y_min == 0.0`, Draco+WebP 압축본 `public/models_vr_props_compressed/` `1.29 MB` `-85.2%`) — 실물 크기 스마트 도어(1:1 + 삼성 도어락 장착), 5V 교육용 전원 박스, 가변 DC 파워서플라이, 디지털 멀티미터+적/흑 프로브, 쓰레기통, 메인/보조 ESD 작업대, 실험실 의자, 대형 모니터, 가이드 태블릿. 상세 교체 계획서: [docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md)
- **루트 테스트 (`npm --prefix voltaic-project test`)**: **14/14 파일 · 194/194 테스트 통과** (`models3d.test.ts`, `smartDoorLock.test.ts` 도어락 배선 판정 6종 포함, `controller.test.ts` 등)
- **프로덕션 빌드 (`npm --prefix voltaic-project run build`)**: Next.js 15.5.4 타입 체크 · 린트 · 정적 페이지(7/7) 빌드 성공
- **VR 앱 (`circuit-lab-vr`)**: 38/38 Tier-1 GLB 동기화 완료, Three.js `GLTFLoader` **38/38 파싱 성공** (`validate-glb.mjs`), `model-registry.json` SHA-256/폴리곤 갱신, **`npm test` 126/126 테스트 전원 통과**

---

## 2. 완료된 작업 요약 (Done)

### A. 전수 58종 기존 3D 부품 Tier-1 고퀄리티 업그레이드 (`voltaic-project` + `circuit-lab-vr`)
`peri-main`을 제외한 기존 58개 GLB 전체를 **Tier-1 스튜디오 PBR 표준**으로 업그레이드하고, `circuit-lab-vr/public/models/`의 대응 38종에 자동 동기화했습니다.

- **업그레이드 전 상태**: 58종 전부 `ORM=0, Normal=0`, 그중 40종은 텍스처가 전혀 없는 단색 로우폴리.
- **업그레이드 후 (58/58 완료)**:
  - **공용 엔진 ([tier1_pbr_core.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/tier1_pbr_core.py))**: 베벨/챔퍼 박스, 라쓰 회전체, 3D 널링, 헬리컬 스프링/필라멘트, 튜브 리드, 콤보 나사, 고속 PIL Sobel 3맵 PBR(BaseColor+ORM+Normal), Cavity Vertex AO(`COLOR_0`), glTF 2.0 `accessors[0]` 글로벌 바운딩 규격.
  - **Wave 1 (18종)**: 기본 전자부품·전원·계측기 (`resistor` 원통형 색띠 UV `[0,1]` 보존, `capacitor` 100uF 슬리브, `led` 내부 다이/컵, `lamp` 헬리컬 필라멘트·E10 나사산, AA 홀더 코일 스프링, `battery_9v`·`battery_24v` 허니콤 SMPS, `ammeter`·`voltmeter`).
  - **Wave 2 (14종)**: 스위치·릴레이·단자·브레드보드 (`potentiometer`·`pushButton`·`selectorSwitch`·`toggleSwitch`의 `circuit-lab-vr/src/glb-model.jsx` 회전/눌림 정점 분할 좌표 100% 보존, 400홀 `breadboard` 1024×1024 실크스크린+깊이 노멀맵 전면 재제작).
  - **Wave 3 (4종)**: Smart Door Lock 모듈 (`mfrc522` 양각 13.56MHz 구리 안테나·QFN-32·SMD, `rfidCard`, `keypad4x4` 16개 3D 돔 키+은잉크 FPC 리본, `lcd1602_i2c` 독립 `[0,1]` UV `LCD_Screen` 보존).
  - **Wave 4A/4B (19종)**: 산업제어·전기기능사·PLC (`breaker`, `contactor`, `thermalRelay`, `timer` `y>=50.6` 노브 보존, `pilotLamp`·`alarm` 프레넬 렌즈, `mccb_3p`, `eocr_12p`, `relay_8p` 투명 `Cover_Clear`+내부 구리 보빈 코일, `flickerRelay_8p`, `floatlessSwitch_8p`, `socket_12p/8p`, `acMotor3p` 방사형 냉각핀, `terminalBlock_din`, `pushButton_22mm`, `fuse_2p`, `tempController` 독립 `[0,1]` `TC_Display`, `plcUnit` 개별 LED 10개).
  - **Wave 5 (3종 CC-BY 히어로)**: `arduinoUno`, `dcMotor`, `servo` — 원본 형상·치수·재질 슬롯명·CC-BY-4.0 크레딧 100% 유지 + 크리즈 가중 법선 + 3종 PBR(ORM/Normal) + Cavity Vertex AO 강화.
- **Blender 5.0 EEVEE 6-시트 전수 시각 검수 완료**: 2차 폴리싱(원통 텍스트 좌우 보정, 공용 재질 측면 스와치 분리, 매트 블랙 명도 보정 등)까지 마무리.

### B. `Samsung+Electronic+Door+Lock.skp` VR 변환 & 가동형 시연 도어 스탠드 제작 (신규 2종, 총 60종)
- 원본 [Samsung+Electronic+Door+Lock.skp](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Samsung+Electronic+Door+Lock.skp)를 macOS `SketchUpAPI.framework`로 무손실 추출하여 치명적 결함(본체에서 39.5 m 떨어진 쓰레기 평면 66 tris로 인한 `10.8×4.3×39.5m` 바운딩 박스 왜곡, 비-POT `185×352` 저해상도 JPEG, ORM/Normal/AO 부재)을 완전히 해소했습니다.
- **산출물 (정식 카탈로그 미등록 — 도어락 실험 전용 시연 프롭)**:
  1. [public/models/samsungDoorLock.glb](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/samsungDoorLock.glb): 도어락 본체 단독 (`1,227.9 KB` / Draco+WebP `216.0 KB`, `12,428 tris`, `88.0 × 384.55 × 175.64 mm`, 브러시드 티타늄 + `512×1024` POT 피아노블랙 강화유리 + 아이스블루 발광 LED Emissive + Cavity AO).
  2. [public/models/samsungDoorLockStand.glb](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/samsungDoorLockStand.glb): **웹페이지 연동용 일체형 가동 도어 스탠드** (`1,679.8 KB` / Draco+WebP `272.7 KB`, `14,864 tris`, `184.0 × 276.0 × 134.0 mm`).
     - 받침대 + 다크 알루미늄 문틀(우측 데드볼트 스트라이크 포켓) + 다크 월넛 문짝 + 가동 데드볼트 + 0.5× 삼성 푸시풀 도어락 일체형.
     - **내장 애니메이션 훅 (`asset.extras.animationHooks`)**:
       - `Door_Pivot` (`[-69.0, 8.5, 0.0]`): `rotation.y` `0` (닫힘) ↔ `-0.84 rad` (`-48°` 바깥쪽 열림)
       - `Deadbolt_Latch`: `position.x` `0` (잠금 돌출) ↔ `-13.5 mm` (후퇴)
       - `Lock_TouchPanel_Glass`: 오프라인(`0`) / 잠금(`#93c5fd`) / 열림(`#34d399`) / 거부(`#ef4444`) Emissive 제어
- **웹페이지 연동 구현 완료 (`src/` 반영)**: [docs/DOORLOCK_DEMO_WEB_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/DOORLOCK_DEMO_WEB_PLAN.md)
  - `src/lib/smartDoorLock.ts`: `evaluateSmartDoorLockReadiness(doc, result)` 순수 배선·전원·과전압 판정 함수 추가.
  - `src/components/editor/SmartDoorLockStageProp.tsx`: 작업 보드 **왼쪽 옆**(`[-375, 0, -10]`, `rotY = +0.32`) 독립 배치, **물리적 전선 미연결**, **카탈로그 미등록** 원칙으로 `Deadbolt_Latch` → `Door_Pivot` 2단계 개폐·`Lock_TouchPanel_Glass` LED 발광·거부 진동·RFID 카드 슬라이드 연출·상단 상태 HUD/원클릭 시험 제어 구현.
  - `src/components/editor/CircuitCanvas3D.tsx`: 스마트 도어락 실험(`arduinoUno` 포함) 시 자동 마운트, 상단 배선 상태 칩·`"🚪 왼쪽 도어락 표시"` 토글, 자동 카메라 프레이밍 및 보드 부품(`U1/SV1/LCD1/RFID1/KP1`) 양방향 상태 동기화 적용 (`/` 및 `/3d` 모두 반영).

### C. 기존 3D 회로 빌더 · Smart Door Lock 5단계 커리큘럼 (유지 완료)
- 기본 28종 + Smart Door Lock 4종(`arduinoUno`, `mfrc522`, `keypad4x4`, `lcd1602`) = 32종 `ComponentType` 2D/3D 연동, `resistor.glb` IEC 60062 실시간 색띠 UV, `SL-101~SL-105` 5단계 실습 회로, `/3d` 독립 빌더 및 `postMessage` 임베드 브릿지 모두 정상 작동 확인(`188/188` 통과).

---

## 3. 자동화 스크립트 및 리포트 인덱스 (`voltaic-project/`)

| 파일 | 용도 | 실행 명령 |
|---|---|---|
| [scripts/tier1_pbr_core.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/tier1_pbr_core.py) | 공용 Tier-1 지오메트리·Sobel 3맵 PBR·Vertex AO·GLB 2.0 코어 엔진 | 모듈 임포트 |
| [scripts/upgrade_tier1_wave1_basic.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave1_basic.py) | Wave 1: 기본 전자·전원·계측 18종 Tier-1 생성 | `python3 scripts/upgrade_tier1_wave1_basic.py` |
| [scripts/upgrade_tier1_wave2_switches.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave2_switches.py) | Wave 2: 스위치·릴레이·단자·브레드보드 14종 Tier-1 생성 | `python3 scripts/upgrade_tier1_wave2_switches.py` |
| [scripts/upgrade_tier1_wave3_smartlock.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave3_smartlock.py) | Wave 3: Smart Door Lock 4종 Tier-1 생성 | `python3 scripts/upgrade_tier1_wave3_smartlock.py` |
| [scripts/upgrade_tier1_wave4a_industrial.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave4a_industrial.py) | Wave 4A: 산업제어·차단기·릴레이 10종 Tier-1 생성 | `python3 scripts/upgrade_tier1_wave4a_industrial.py` |
| [scripts/upgrade_tier1_wave4b_plc_exam.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave4b_plc_exam.py) | Wave 4B: 전기기능사·모터·온도조절기·PLC 9종 Tier-1 생성 | `python3 scripts/upgrade_tier1_wave4b_plc_exam.py` |
| [scripts/upgrade_tier1_wave5_ccby_blender.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/upgrade_tier1_wave5_ccby_blender.py) | Wave 5: CC-BY 3종(`arduinoUno`, `dcMotor`, `servo`) PBR+AO 강화 | `python3 scripts/upgrade_tier1_wave5_ccby_blender.py` |
| [scripts/convert_samsung_doorlock.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/convert_samsung_doorlock.py) | `Samsung+Electronic+Door+Lock.skp` → Tier-1 `samsungDoorLock.glb` 변환 | `DYLD_LIBRARY_PATH="/Applications/SketchUp 2024/SketchUp.app/Contents/Frameworks" python3 scripts/convert_samsung_doorlock.py` |
| [scripts/build_samsung_doorlock_stand.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/build_samsung_doorlock_stand.py) | 가동형 시연 도어 스탠드 `samsungDoorLockStand.glb` 생성 | `python3 scripts/build_samsung_doorlock_stand.py` |
| [scripts/audit_tier1_glbs.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/audit_tier1_glbs.py) | 60종 전수 PBR(ORM/Normal)·POT·Vertex AO·바운딩 감사 | `python3 scripts/audit_tier1_glbs.py` |
| [scripts/sync_and_compress_tier1.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/sync_and_compress_tier1.py) | `circuit-lab-vr` 38종 동기화 + 60종 Draco/WebP 압축 미러 생성 | `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/sync_and_compress_tier1.py` |
| [scripts/render_tier1_showcase.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/render_tier1_showcase.py) | Blender 5.0 EEVEE 6-시트 전수 클로즈업 시각 검수 렌더링 | `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/render_tier1_showcase.py` |
| [public/models/tier1_upgrade_report.json](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/tier1_upgrade_report.json) | 60종 전수 감사 결과 JSON (`60/60 PASSED`) | 자동 생성 |
| [public/models_compressed/compression_report.json](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models_compressed/compression_report.json) | 60종 Draco+WebP 압축 리포트 (`22.81 MB → 4.13 MB, -81.9%`) | 자동 생성 |

---

## 4. 다음 작업자 / 세션 권장 작업 (Next Steps)

1. **브라우저 실기 육안 검수 (`/3d` 및 `/` 3D 뷰)**
   - `SL-105` 로드 시 왼쪽 삼성 도어락 스탠드 배치, 카드/비밀번호 열림·거부 진동·전선 1가닥 제거 시 즉시 오프라인 전환 확인.
2. **전기기능사 01번 / PLC 제어함 3D 데모 확장**
   - Tier-1 업그레이드 완료된 Phase 3~4 GLB(`mccb_3p`, `fuse_2p`, `eocr_12p`, `relay_8p`, `flickerRelay_8p`, `floatlessSwitch_8p`, `socket_12p`, `socket_8p`, `acMotor3p`, `terminalBlock_din`, `pushButton_22mm`, `tempController`, `plcUnit`)를 필요 시 `catalog.ts`/`models3d.ts`에 등록해 제어함 실습 회로 확장.
3. **Git 커밋 및 원격 푸시**
   - `voltaic-project` 워킹 트리의 변경 사항(Tier-1 GLB 60종 + `models_compressed/` + `circuit-lab-vr/` 38종 동기화 + `docs/` + `scripts/`)을 검토 후 브랜치 커밋/푸시 (`public/models/Arduino/` 원본 Sketchfab 덤프는 기존과 동일하게 제외 권장).

---

## 5. 라이선스 크레딧 요약 (CC-BY-4.0 필수 표기 대상)

| 모델 | 출처 / 작성자 | 라이선스 |
|---|---|---|
| `dcMotor.glb`, `servo.glb` | "Electronics Components" by `Aficionado` (Sketchfab) | CC-BY-4.0 |
| `arduinoUno.glb` | "Arduino Uno" by `kakaeka` (Sketchfab) | CC-BY-4.0 |
| `samsungDoorLock.glb`, `samsungDoorLockStand.glb` | `electronics_components/Samsung+Electronic+Door+Lock.skp` 원본 변환 + VOLTAIC Tier-1 스탠드/PBR 업그레이드 | 원본 출처 준수 |
| 그 외 자체 Tier-1 절차적/CAD 생성 모델 55종 (`breadboard.glb` 전면 재제작 포함) | VOLTAIC Tier-1 파이프라인 자체 생성 | 프로젝트 라이선스 |
