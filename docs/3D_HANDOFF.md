# Handoff: VOLTAIC 3D Tier-1 에셋 파이프라인 · 웹 도어락 시연 · VR 교체 인수인계 가이드

> **최종 갱신일**: 2026-12-01 12:12 KST  
> **작업 루트**: `/Users/kimsuyeon/Downloads/3d` (앱 저장소: `voltaic-project/`)  
> **연결 원격 저장소**: `https://github.com/kite0970/voltaic-project.git`

---

## 1. 현재 Git 브랜치 및 원격 동기화 상태

| 브랜치 | 로컬 커밋 | 원격(`origin`) 커밋 | 상태 및 요약 |
|---|---|---|---|
| **`3d-only`** | 최신 반영 | 최신 반영 | **총 72종 Tier-1 GLB** (`models/` 60종 + `models_vr_props/` 12종, 다크 그레이 철제 도어 2종 통일) + Draco/WebP 압축 미러 72종 + `/preview` 72종 미리보기 페이지 + React 19 `SafeHtml` 수정 + 웹 왼쪽 삼성 도어락 시연 코드 + 자동화 스크립트 15종 + 인수인계 계획서 2종 (`peri-main` 0건) |
| **`main`** *(현재 체크아웃)* | `12e49d0` | `9ba2a72` *(+19 커밋 뒤처짐)* | 로컬 워킹 트리에 위 작업물 + 로컬 `circuit-lab-vr` 38종 동기화가 미커밋 상태로 보존됨. 원격 `origin/main`에는 팀원들의 VR 스마트 도어락·전선 v3·실물 크기 도어·작업대 확장·쓰레기통이 반영됨 (태그: `backup-smartdoor-20261201`) |
| **`circuit-diagram`** | `d386726` | `9a503eb` *(+1 커밋)* | 2D 전기기능사/PLC 시퀀스 탭 (`README.md` 참고 링크 추가) |
| **`웹사이트`** *(원격 전용)* | — | `1d8cace` | 순수 HTML/CSS/JS 2D VOLTAIC 교육 웹사이트 (독립 브랜치) |

### 보존 대상 (미수정 원칙 준수)
- `peri-main/`: 요청에 따라 **일절 미수정·미업로드** (`3d-only` 중복 0건 검증 완료)
- `electronics_components/`: 원본 raw GLTF / `.skp` 백업으로 **미수정 보존**
- `voltaic-project/src/lib/circuit/catalog.ts`, `src/lib/circuit/models3d.ts`: **삼성 도어락 미등록 유지** (정식 카탈로그 32종·메타데이터 44개 무수정)

---

## 2. 검증 결과 요약 (2026-12-01 기준)

- **Tier-1 부품·도어락 GLB 60종 감사 (`audit_tier1_glbs.py`)**: **60/60 PASSED** (`23.21 MB`, `158,013 tris`, ORM 60/60, Normal 60/60, Vertex AO 60/60, POT 100%, `Y_min == 0.0`)
  - Draco+WebP 압축 미러 (`public/models_compressed/`): **`23.21 MB → 4.12 MB` (-82.3%)**
- **VR 코드 생성 오브젝트 대체 Tier-1 GLB 12종 감사 (`audit_vr_props.py`)**: **12/12 PASSED** (`9.09 MB`, `35,410 tris`, ORM 12/12, Normal 12/12, Vertex AO 12/12, POT 100%, `Y_min == 0.0`)
  - Draco+WebP(q=90) 압축 미러 (`public/models_vr_props_compressed/`): **`9.09 MB → 1.29 MB` (-85.8%)**
- **웹페이지 단위 테스트 (`npm --prefix voltaic-project test`)**: **14/14 파일 · 194/194 테스트 통과** (`models3d.test.ts` 무수정 통과, `smartDoorLock.test.ts` 도어락 배선 판정 6종 포함)
- **웹페이지 프로덕션 빌드 (`npm --prefix voltaic-project run build`)**: **Next.js 15.5.4 컴파일 · 타입 체크 · 린트 · 정적 페이지(8/8, `/preview` 포함) 빌드 성공**
- **로컬 VR 앱 (`circuit-lab-vr`)**: 38/38 Tier-1 GLB 동기화 및 `GLTFLoader` 파싱 확인, `npm test` **126/126 통과**
- **`origin/main` VR 호환성 사전 검증**: `origin/main:circuit-lab-vr/src/model-registry.json` 60개 항목 대조 결과 누락 **0건**, 핀 좌표 이탈 **0건**, 바운딩 ±15% 초과 변동 **0건**

---

## 3. 완료된 작업 요약 (Done)

### A. 기존 58종 3D 부품 Tier-1 고퀄리티 전면 업그레이드 (`public/models/`)
- 공용 엔진([tier1_pbr_core.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/tier1_pbr_core.py))으로 Wave 1~5 전수 58종 업그레이드 + Blender 5.0 EEVEE 6-시트 시각 검수 및 2차 폴리싱 완료.
- `resistor` 색띠 UV `[0,1]`, `lcd1602_i2c` `LCD_Screen`, `tempController` `TC_Display`, `circuit-lab-vr/src/glb-model.jsx` 가동부 분할 좌표(`potentiometer`, `pushButton`, `selectorSwitch`, `toggleSwitch`, `timer`), CC-BY 3종(`arduinoUno`, `dcMotor`, `servo`) 원본 형상·크레딧 100% 보존.

### B. 삼성 푸시풀 도어락 VR 변환 · 가동 스탠드 · 웹페이지 연동 (`public/models/` + `src/`)
- [Samsung+Electronic+Door+Lock.skp](file:///Users/kimsuyeon/Downloads/3d/electronics_components/Samsung+Electronic+Door+Lock.skp)를 macOS `SketchUpAPI.framework`로 무손실 추출(원거리 쓰레기 평면 66 tris 제거, `512×1024` POT 강화유리 + Emissive + ORM/Normal/AO 적용):
  - [public/models/samsungDoorLock.glb](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/samsungDoorLock.glb) (`1,227.9 KB` / 압축 `216.0 KB`, `12,428 tris`, `88.0 × 384.55 × 175.64 mm`)
  - [public/models/samsungDoorLockStand.glb](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/samsungDoorLockStand.glb) (`2,084.1 KB`, `14,864 tris`, `184.0 × 276.0 × 134.0 mm`, **다크 그레이 헤어라인 철제 + 2단 음각 건메탈 패널** 통일, `Door_Pivot` `-0.84 rad` / `Deadbolt_Latch` `-13.5 mm` / `Lock_TouchPanel_Glass`)
- **웹페이지 연동 구현 및 검증 완료** ([DOORLOCK_DEMO_WEB_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/DOORLOCK_DEMO_WEB_PLAN.md)):
  - [src/lib/smartDoorLock.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/smartDoorLock.ts): `evaluateSmartDoorLockReadiness(doc, result)` 순수 배선·전원·과전압(`rfid-overvoltage`)·단락(`short-circuit`) 판정 함수
  - [src/components/editor/SmartDoorLockStageProp.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/SmartDoorLockStageProp.tsx): 작업 보드 왼쪽(`[-375, 0, -10]`, `rotY = +0.32`) 독립 배치, 물리 전선 미연결, 2단계 개폐(데드볼트→문짝)·거부 진동·RFID 카드 슬라이드·상태 HUD/원클릭 시험 제어
  - [src/components/editor/CircuitCanvas3D.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/CircuitCanvas3D.tsx): 도어락 실험 시 자동 마운트, 상단 상태 배지·토글 버튼, 자동 카메라 프레이밍, 보드 부품(`U1/SV1/LCD1/RFID1/KP1`) 양방향 동기화 (`/` · `/3d` 공통)

### C. VR 코드 생성 3D 오브젝트 12종 Tier-1 GLB 제작 (`public/models_vr_props/`)
`circuit-lab-vr` 내부 `<boxGeometry>`/`<RoundedBox>` 절차적 오브젝트 12종 전체를 Tier-1 GLB로 제작·감사·EEVEE 2-시트 + 개폐 검증 완료:
- `vr_smart_door_lifesize.glb` (`2,826.9 KB`, 1:1 실물 크기 `0.9×2.1m` **다크 그레이 헤어라인 철제 도어** + **삼성 푸시풀 도어락 1:1 장착** + `Door_Pivot`·`Deadbolt_Latch`·`Door_Leaf_Wood` X-Ray 대응)
- `vr_power_supply_5v.glb` (`Rocker_Switch` 가동), `vr_bench_power_supply.glb` (`Knob_Voltage`/`Knob_Current` 가동)
- `vr_multimeter.glb`, `vr_probe_red.glb`, `vr_probe_black.glb`
- `vr_trash_bin.glb` (`Lid_Pivot` 가동), `vr_workbench_main.glb` (`2.88m` ESD), `vr_workbench_test.glb`, `vr_lab_chair.glb`, `vr_lab_monitor.glb`, `vr_guide_tablet.glb`

### D. 72종 3D 부품 미리보기 페이지 (`/preview`) 및 React 19 `SafeHtml` 안정화
- [src/app/preview/page.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/app/preview/page.tsx) · [src/components/preview/ModelPreviewGallery.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/preview/ModelPreviewGallery.tsx) · [src/lib/previewModels.ts](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/lib/previewModels.ts): 72종 전체(전자·제어 58 + 삼성 도어락 2 + VR 오브젝트 12) 단순 3D 뷰어(검색·필터·자동 크기 정규화·자동 회전·배경 밝기 전환·방향키 탐색).
- [src/components/editor/SafeHtml.tsx](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/src/components/editor/SafeHtml.tsx): React 19 + `@react-three/drei` 10.x `<Html>` 동기 `root.unmount()` 충돌 오류를 해결해 웹 3D 페이지(`/`, `/3d`, `/test-3d`) 전체에 적용하고, `/preview`는 일반 DOM 오버레이로 전환(VR 앱 `circuit-lab-vr`는 `<Html>` 미사용으로 무영향 확인).

### E. `origin/3d-only` 원격 업로드 및 VR 교체 인수인계 계획서 작성
- 커밋 `caefb46` (Tier-1 60종 + 웹 도어락 연동) → `43bd2ca` (VR 오브젝트 12종 + 교체 계획서) → 최신 커밋(철제 도어 텍스처 통일 + `/preview` + `SafeHtml`)까지 `origin/3d-only` 푸시 완료.
- 다른 작업자가 `origin/main`의 `circuit-lab-vr`에 60종 부품 + 12종 VR 오브젝트를 안전 교체할 수 있도록 [VR_TIER1_MODEL_REPLACEMENT_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md) 작성 및 `3d-only` 업로드 완료.

---

## 4. 핵심 문서·스크립트·리포트 인덱스 (`voltaic-project/`)

| 구분 | 파일 | 용도 |
|---|---|---|
| **계획서 (VR 교체)** | [docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md) | **다음 작업자 필독**: `origin/main` VR 60종 GLB + 12종 오브젝트 교체·인플레이스 레지스트리 갱신·검증·PR 가이드 |
| **계획서 (웹 도어락)** | [docs/DOORLOCK_DEMO_WEB_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/DOORLOCK_DEMO_WEB_PLAN.md) | Next.js 3D 웹 왼쪽 삼성 도어락 시연 스탠드 구현 스펙 및 체크리스트 |
| **코어·부품 스크립트** | [scripts/tier1_pbr_core.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/tier1_pbr_core.py), `upgrade_tier1_wave1~5*.py` | 58종 기존 부품 Tier-1 PBR+AO 생성 엔진 및 웨이브 스크립트 |
| **삼성 도어락 스크립트** | [scripts/convert_samsung_doorlock.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/convert_samsung_doorlock.py), [scripts/build_samsung_doorlock_stand.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/build_samsung_doorlock_stand.py) | `.skp` → VR GLB 변환 및 가동 시연 스탠드 생성 |
| **VR 오브젝트 스크립트** | [scripts/build_tier1_vr_props.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/build_tier1_vr_props.py), [scripts/audit_vr_props.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/audit_vr_props.py), [scripts/render_and_compress_vr_props.py](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/scripts/render_and_compress_vr_props.py) | VR 코드 생성 3D 오브젝트 12종 생성·감사·EEVEE 렌더·Draco/WebP 압축 |
| **감사·압축 리포트** | [public/models/tier1_upgrade_report.json](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models/tier1_upgrade_report.json), [public/models_vr_props/vr_props_audit_report.json](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/public/models_vr_props/vr_props_audit_report.json) | 60종 + 12종 전수 품질 감사 JSON (`72/72 PASSED`) |

---

## 5. 다음 작업자 권장 진행 순서 (Next Steps)

1. **`origin/main` VR 앱 모델링 교체 (인수인계 대상)**:
   - `origin/3d-only` (`43bd2ca`)의 [VR_TIER1_MODEL_REPLACEMENT_PLAN.md](file:///Users/kimsuyeon/Downloads/3d/voltaic-project/docs/VR_TIER1_MODEL_REPLACEMENT_PLAN.md) 절차에 따라 새 브랜치(`feat/vr-tier1-models`)에서:
     - **Phase 1**: `circuit-lab-vr/public/models/` 60종 교체 + 인플레이스 `model-registry.json` 갱신 + `npm test` (148/148) + `npm run build`
     - **Phase 2**: `public/models_vr_props/` 12종으로 `smart-door-lifesize.jsx`, `smart-lock-ui.jsx`, `trash-bin.jsx`, `lab-room.jsx`의 `<Box>` 메쉬 교체
2. **브라우저 실기 육안 검수**:
   - 웹(`/3d` 및 `/` 3D 뷰): `SL-105` 로드 후 왼쪽 삼성 도어락 스탠드 개폐·거부 진동·전선 1가닥 제거 시 오프라인 전환 확인
   - VR(`circuit-lab-vr`): 선반 60종, 스위치/타이머 가동부 5종, 실물 크기 스마트 도어 X-Ray·개폐 확인
3. **로컬 `main` 워킹 트리 정리 (선택)**:
   - 모든 3D 산출물과 웹 도어락 연동 코드는 이미 `origin/3d-only` (`43bd2ca`)에 안전하게 백업·푸시되었으므로, 추후 최신 `origin/main` (`9ba2a72`)으로 작업 전환 시 충돌 파일(`.gitignore`, `tsconfig.json`, `vitest.config.ts`)을 유의해 병합하면 됩니다.

---

## 6. 라이선스 크레딧 요약 (CC-BY-4.0 필수 표기 대상)

| 모델 | 출처 / 작성자 | 라이선스 |
|---|---|---|
| `dcMotor.glb`, `servo.glb` | "Electronics Components" by `Aficionado` (Sketchfab) | CC-BY-4.0 |
| `arduinoUno.glb` | "Arduino Uno" by `kakaeka` (Sketchfab) | CC-BY-4.0 |
| `samsungDoorLock.glb`, `samsungDoorLockStand.glb`, `vr_smart_door_lifesize.glb` 내 도어락 | `electronics_components/Samsung+Electronic+Door+Lock.skp` 원본 변환 + VOLTAIC Tier-1 PBR 업그레이드 | 원본 출처 준수 |
| 그 외 자체 Tier-1 절차적/CAD 생성 모델 66종 (`models/` 55종 + `models_vr_props/` 11종) | VOLTAIC Tier-1 파이프라인 자체 생성 | 프로젝트 라이선스 |
