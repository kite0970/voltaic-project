# 인수인계 작업 계획서: `origin/main` 웹·VR 3D 모델링 Tier-1 전면 교체 가이드

> **작성일**: 2026-12-01  
> **대상 저장소**: `https://github.com/kite0970/voltaic-project.git`  
> **기준 브랜치**: `origin/main` (기준 커밋 `9ba2a72` 이후)  
> **소스 에셋 브랜치**: `origin/3d-only` (커밋 `caefb46`, Tier-1 60종 GLB · `peri-main` 제외 완료)  
> **목적**: 다른 작업자가 `origin/main`의 `circuit-lab-vr/`(및 선택 시 실물 크기 도어·루트 3D 뷰)에 업그레이드된 Tier-1 3D 모델링을 안전하게 교체·검증·PR 반영할 수 있도록 단계별 절차와 주의사항을 정의합니다.

---

## 1. 작업 범위 및 사전 결정 사항

교체 착수 전 아래 2가지를 팀과 확정하세요.

### A. 압축 방식 선택 (권장: 기본안 ①)
| 옵션 | 소스 경로 (`origin/3d-only`) | 60종 전체 용량 | 1개 실습(스마트 도어락) 로딩 | 장단점 |
|---|---|---:|---:|---|
| **① 비압축 Tier-1 (권장)** | `public/models/*.glb` | `22.81 MB` | 약 `3.2 MB` | **퀄리티 100% 무손실**, `glb-model.jsx` 좌표 분할·Node 테스트 코드 변경 최소화 |
| **② Draco+WebP 압축본** | `public/models_compressed/*.glb` | `4.13 MB` (`-81.9%`) | 약 `0.6 MB` | 네트워크 로딩 최소화, 단 `DRACOLoader` + WASM 디코더 추가 및 `selectorSwitch`/`toggleSwitch`/`timer` 가동부 분할 재검증 필수 |

### B. 교체 범위 선택
- **필수 범위 (Phase 1)**: `circuit-lab-vr/public/models/`의 **60개 GLB 전량 교체** (58종 + 별칭 2종: `battery_3v (1).glb`, `buzzer (1).glb`) + 체크섬/레지스트리 갱신 + 148개 테스트·빌드 통과.
- **선택 확장 (Phase 2)**: `circuit-lab-vr/src/smart-door-lifesize.jsx`의 절차적 `<boxGeometry>` 잠금장치 대신 `samsungDoorLock.glb` 장착.
- **선택 확장 (Phase 3)**: `3d-only`의 루트 Next.js 3D 빌더(`src/app/3d/`, `CircuitCanvas3D.tsx`, `SmartDoorLockStageProp.tsx`)를 `main`에 병합.

---

## 2. Phase 1: `circuit-lab-vr/` GLB 60종 교체 절차 (필수)

### Step 1. 최신 `origin/main` 기준 작업 브랜치 생성
`origin/main`에 팀원 커밋이 지속 반영되고 있으므로 **절대 `main`에 직접 작업하지 말고** 새 브랜치에서 진행합니다.

```bash
git fetch --all --prune
git checkout -b feat/vr-tier1-models origin/main
```

### Step 2. `origin/3d-only` (`caefb46`)에서 Tier-1 GLB 60종 가져오기
`circuit-lab-vr/src/model-registry.json`은 **58종 + 별칭 2종 = 총 60개 파일**을 참조하므로 별칭 2개도 반드시 함께 덮어씁니다.

```bash
# 1) 58종 GLB 추출 (비압축 권장; 압축본 사용 시 public/models_compressed/ 경로로 변경)
git checkout origin/3d-only -- public/models/
cp public/models/*.glb circuit-lab-vr/public/models/

# 2) 도어락 데모 전용 GLB는 Phase 2를 진행하지 않으면 VR 카탈로그 폴더에서 제외
rm -f circuit-lab-vr/public/models/samsungDoorLock.glb \
      circuit-lab-vr/public/models/samsungDoorLockStand.glb

# 3) 기존 레지스트리가 요구하는 별칭 2종 동기화
cp circuit-lab-vr/public/models/battery_3v.glb "circuit-lab-vr/public/models/battery_3v (1).glb"
cp circuit-lab-vr/public/models/buzzer.glb "circuit-lab-vr/public/models/buzzer (1).glb"

# 4) 루트에 임시 체크아웃된 public/models 정리 (Phase 3 미진행 시)
git reset HEAD public/models/ && rm -rf public/models/
```

> ⚠️ **`peri-main` 부품 제외 확인**: `origin/3d-only` (`caefb46`)에는 `peri-main` 부품이 0건 포함되어 있으므로 위 절차로 복사하면 `peri-main`이 혼입되지 않습니다.

### Step 3. `model-registry.json` 안전 갱신 (⚠️ `make-model-registry.py` 그대로 실행 금지!)
> **중요 주의사항**: `circuit-lab-vr/scripts/make-model-registry.py`는 초기 38종 기준 스크립트이므로, 이를 그대로 실행하면 커밋 `b183c69`에서 추가된 22종의 커스텀 메타데이터가 덮어쓰여 손실될 수 있습니다.

대신 **기존 60개 항목의 커스텀 필드를 보존하면서** `sha256`, `triangles`, `rawBounds`, `scale`, `offset`, `size`, `pins[].position`만 갱신하는 인플레이스(in-place) 업데이트를 수행합니다.

```bash
cd circuit-lab-vr
python3 - <<'PY'
import hashlib, json, math, pathlib, struct

reg_path = pathlib.Path("src/model-registry.json")
reg = json.loads(reg_path.read_text(encoding="utf-8"))

def inspect_glb(path: pathlib.Path):
    raw = path.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    jlen = struct.unpack_from("<I", raw, 12)[0]
    g = json.loads(raw[20:20 + jlen])
    acc0 = g["accessors"][0]
    raw_lo, raw_hi = acc0["min"], acc0["max"]
    tris = 0
    for mesh in g.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if "indices" in prim:
                tris += g["accessors"][prim["indices"]]["count"] // 3
            else:
                tris += g["accessors"][prim["attributes"]["POSITION"]]["count"] // 3
    return sha, tris, [raw_lo, raw_hi]

for mid, meta in reg.items():
    p = pathlib.Path("public" + meta["url"])
    sha, tris, (raw_lo, raw_hi) = inspect_glb(p)
    angle = (meta.get("rotation") or [0, 0, 0])[0]
    rot = lambda pt: [
        pt[0],
        pt[1] * math.cos(angle) - pt[2] * math.sin(angle),
        pt[1] * math.sin(angle) + pt[2] * math.cos(angle),
    ]
    corners = [rot([x, y, z]) for x in (raw_lo[0], raw_hi[0]) for y in (raw_lo[1], raw_hi[1]) for z in (raw_lo[2], raw_hi[2])]
    lo = [min(c[k] for c in corners) for k in range(3)]
    hi = [max(c[k] for c in corners) for k in range(3)]
    scale = 0.88 / max(hi[k] - lo[k] for k in range(3))
    center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]

    meta["sha256"] = sha
    meta["triangles"] = tris
    meta["rawBounds"] = [raw_lo, raw_hi]
    meta["scale"] = scale
    meta["offset"] = [-v for v in center]
    meta["size"] = [(hi[k] - lo[k]) * scale for k in range(3)]
    for pin in meta.get("pins", []):
        tp = rot(pin["raw"])
        pin["position"] = [(tp[k] - center[k]) * scale for k in range(3)]

reg_path.write_text(json.dumps(reg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Updated {len(reg)} registry entries in-place.")
PY
```

### Step 4. 검증 리포트·출처 메타데이터 갱신
1. **지오메트리 로드 검증 리포트 재생성**:
   ```bash
   node scripts/verify-imported-models.mjs
   ```
   *(출력 확인: `60/60 GLB scenes loaded; geometry only` 및 `imported-model-verification.json` 갱신)*
2. **`scripts/validate-glb.mjs` 호환 보강 (선택 권장)**:
   - 기존 `validate-glb.mjs`는 텍스처가 포함된 Tier-1 GLB를 Node.js에서 파싱할 때 `ReferenceError: self is not defined`가 발생합니다.
   - `verify-imported-models.mjs`처럼 `loader.register(parser => { parser.loadTexture = async () => null; return { name: 'NO_TEX' }; })` 또는 상단에 `globalThis.self ??= globalThis;` + `createImageBitmap` 스텁을 추가하면 `node scripts/validate-glb.mjs`도 60/60 통과합니다.
3. **출처 메타데이터 업데이트 (`circuit-lab-vr/public/references/github-3d/`)**:
   - `SOURCE.json`: `"commit": "466749b"` → `"commit": "caefb46"`
   - `CREDITS.txt`: 커밋 해시를 `caefb46`으로 갱신 (`Arduino Uno`, `dcMotor`, `servo` CC-BY-4.0 표기 유지)
   - `3D_HANDOFF.md`: `origin/3d-only` 최신본으로 교체

### Step 5. 자동화 테스트 및 프로덕션 빌드 검증
```bash
cd circuit-lab-vr
npm test          # 전체 148개 테스트 전원 통과 확인 (device.test.js 60종 SHA-256·핀 경계 검증 포함)
npm run build     # Vite 프로덕션 빌드 오류 0건 확인
```

### Step 6. 브라우저 실기 육안 검수 체크리스트
`npm run dev` 실행 후 아래 항목을 직접 확인합니다:
- [ ] **선반(카탈로그 위젯)**: 모든 카테고리(전원/도어락/조명·소리/저항/구동/산업용) 60개 GLB가 정상 렌더되고 에러 텍스트(`GLB 로드 실패`)가 없는지 확인
- [ ] **가동부 애니메이션 (`glb-model.jsx`)**:
  - `potentiometer` 노브 회전
  - `pushButton` 빨간 버튼 눌림
  - `selectorSwitch` (`y >= 46.49`) / `toggleSwitch` (`z < -4.5`) / `timer` (`y >= 50.6`) 레버·다이얼 회전 시 본체가 깨지지 않는지 확인
- [ ] **스마트 도어락 실습 (`smart-lock-model.jsx`)**:
  - `lcd1602_i2c` `LCD_Screen` 동적 캔버스 문자 표시 정상
  - `mfrc522` `LED_Power` 점등 및 RFID 카드 클릭 인증 정상
  - `keypad4x4` `1234#` 키 클릭 영역 일치
  - `led` 녹색/적색 발광, `resistor`·`servo`·`buzzer` 정상 배치 및 전선 관통 방지(Wire Rendering v3) 확인

---

## 3. (선택) Option ② Draco+WebP 압축본 적용 시 추가 작업

비압축(`22.8 MB`) 대신 `public/models_compressed/`(`4.13 MB`)를 쓰기로 결정한 경우 아래 3가지를 추가합니다:

1. **Draco 디코더 배포**: `node_modules/three/examples/jsm/libs/draco/gltf/` (`draco_decoder.wasm`, `draco_wasm_wrapper.js`)를 `circuit-lab-vr/public/draco/`에 복사.
2. **R3F `useGLTF` 설정**: `glb-model.jsx` 및 `smart-lock-model.jsx`에서 `useGLTF(url, '/draco/')`로 디코더 경로 지정.
3. **Node 검증 스크립트 보강**: `verify-imported-models.mjs`의 `GLTFLoader`에 `DRACOLoader` 연결 + 브라우저에서 `selectorSwitch`, `toggleSwitch`, `timer` 가동부 정점 분할(`y >= 46.49`, `z < -4.5`, `y >= 50.6`) 정상 동작 재확인.
   - *(노멀맵 손실이 신경 쓰이면 `scripts/sync_and_compress_tier1.py`의 `export_image_quality`를 `82 → 95`로 올려 재압축 후 반영)*

---

## 4. (선택) Phase 2 & Phase 3 확장 가이드

### Phase 2. 코드 생성 3D 오브젝트 12종 Tier-1 GLB 전면 교체 (`public/models_vr_props/`)

기존 `circuit-lab-vr` 안에서 `<boxGeometry>`/`<RoundedBox>` 코드로 직접 그리던 **모든 3D 오브젝트 12종**을 기존 Tier-1 부품들과 동일한 스튜디오 PBR(BaseColor + ORM + Normal + Cavity Vertex AO `COLOR_0`, 100% POT, `Y_min = 0.0`) 품질로 제작·감사 완료했습니다.

- **비압축 원본**: `voltaic-project/public/models_vr_props/` (**12/12 PASSED**, `8.70 MB`, `35,410 tris`, [vr_props_audit_report.json](../public/models_vr_props/vr_props_audit_report.json))
- **Draco+WebP(q=90) 압축본**: `voltaic-project/public/models_vr_props_compressed/` (**`1.29 MB`**, **`-85.2%`**)
- **생성·감사·렌더 스크립트**: `scripts/build_tier1_vr_props.py`, `scripts/audit_vr_props.py`, `scripts/render_and_compress_vr_props.py`

| GLB 파일 | 교체 대상 VR 컴포넌트 | 단위 / 적용 스케일 | 가동 노드 · 재질 훅 (`asset.extras.animationHooks`) |
|---|---|---|---|
| `vr_smart_door_lifesize.glb` | `smart-door-lifesize.jsx` (`LifeSizeSmartDoor`) | **m (1:1)** · `scale={1}` | `Door_Pivot` (`rotation.y`: `0 ↔ -1.43 rad`), `Deadbolt_Latch` (`position.x`: `0 ↔ -0.05 m`), `Samsung_Lock_Unit` (`Lock_TouchPanel_Glass`), `Door_Leaf_Wood` (X-Ray 투명도), `RFID_Status_LED` |
| `vr_power_supply_5v.glb` | `smart-lock-ui.jsx` + `smart-lock-hardware.jsx` (5V 전원+로커) | **mm** · `scale={0.003125}` (`1/320`) | `Rocker_Switch` (`rotation.x`: `-0.20` ON / `+0.20` OFF), `Power_Status_LED` |
| `vr_bench_power_supply.glb` | `lab-room.jsx` (`LabStations` DC 파워서플라이) | **mm** · `scale={0.003125}` | `Knob_Voltage`, `Knob_Current`, `PSU_Display` |
| `vr_multimeter.glb` | `lab-room.jsx` (`Station id="meter"`) | **mm** · `scale={0.003125}` | `DMM_Screen` (기존 `<Text>` 오버레이 위치 호환) |
| `vr_probe_red.glb` | `lab-room.jsx` (`Station id="redProbe"`) | **mm** · `scale={0.003125}` | `-Z` 방향 탐침 끝단 정렬 |
| `vr_probe_black.glb` | `lab-room.jsx` (`Station id="blackProbe"`) | **mm** · `scale={0.003125}` | `-Z` 방향 탐침 끝단 정렬 |
| `vr_trash_bin.glb` | `trash-bin.jsx` (`TrashBin`) | **mm** · `scale={0.003125}` | `Lid_Pivot` (`rotation.x`: `0 ↔ -0.65 rad`) |
| `vr_workbench_main.glb` | `lab-room.jsx` (`LabRoom` 메인 2.88m 작업대 + ESD 매트) | **m (1:1)** · `scale={1}` | `[0, 0, -1.25]` 배치 (`2.88 × 0.82 × 1.472 m`) |
| `vr_workbench_test.glb` | `lab-room.jsx` (`LabRoom` 오른쪽 1.1×1.5m 보조 작업대) | **m (1:1)** · `scale={1}` | `[2.2, 0, -1.25]` 배치 (`1.10 × 0.82 × 1.50 m`) |
| `vr_lab_chair.glb` | `lab-room.jsx` (`LabRoom` 회전 의자) | **m (1:1)** · `scale={1}` | `[0, 0, 0.38]` 배치 (`+Z` 등받이 방향 일치) |
| `vr_lab_monitor.glb` | `lab-room.jsx` (벽면 대형 분석 모니터 + 스탠드) | **mm** · `scale={0.003125}` | `Monitor_Screen` (기존 분석 텍스트 오버레이 호환) |
| `vr_guide_tablet.glb` | `lab-room.jsx` (`FixedTablet`) | **mm** · `scale={0.003125}` | `Tablet_Screen` (기존 태블릿 UI 오버레이 호환) |

#### 적용 시 주의 사항
- `vr_smart_door_lifesize.glb`의 `Door_Pivot`는 이미 `[-0.45, 0, 0]`에 위치하므로 `smart-door-lifesize.jsx`의 기존 `leaf.current.rotation.y = -(d.doorAngle || 0) * Math.PI / 180` 로직을 그대로 연결하면 됩니다.
- `X-Ray ON` 시 `Door_Leaf_Wood`와 `Door_Leaf_Trim` 머티리얼의 `transparent = true; opacity = 0.2; depthWrite = false;`만 토글하면 내부 서보/제어 보드/전류 시각화 오버레이가 그대로 투시됩니다.
- 기존 `SpatialButton`(키패드·체험/설계·X-Ray·긴급 차단)과 `<Text>` 오버레이는 그대로 유지하고 배경 `<Box>`만 위 GLB로 교체하면 기존 148개 자동 테스트와 인터랙션이 100% 보존됩니다.

### Phase 3. 루트 Next.js `main` 브랜치에 3D 뷰 + 왼쪽 도어락 시연대 병합
- 현재 `origin/main` 루트 `src/`는 2D 전용이며, 3D 빌더와 왼쪽 삼성 도어락 시연 스탠드는 `origin/3d-only` (`caefb46`)에 구현·검증(`194/194` 테스트 + Next.js 빌드 통과)되어 있습니다.
- 병합 시 주의할 충돌 파일: `.gitignore`, `tsconfig.json`, `vitest.config.ts` (`origin/main` 커밋 `579ba32`에 이미 추가됨).
- 상세 웹 연동 스펙은 [docs/DOORLOCK_DEMO_WEB_PLAN.md](./DOORLOCK_DEMO_WEB_PLAN.md) 참조.

---

## 5. 최종 PR 체크리스트 (인수인계 완료 기준)

- [ ] `origin/main` 최신 커밋 기반 새 브랜치(`feat/vr-tier1-models`)에서 작업함
- [ ] `circuit-lab-vr/public/models/` 60개 GLB 교체 완료 (`peri-main` 부품 0건, `battery_3v (1).glb`·`buzzer (1).glb` 포함)
- [ ] `circuit-lab-vr/src/model-registry.json` 인플레이스 갱신 완료 (기존 60개 항목 커스텀 필드 보존)
- [ ] `node scripts/verify-imported-models.mjs` → `60/60` 통과
- [ ] `npm test` → **148/148** 전원 통과
- [ ] `npm run build` → Vite 빌드 오류 0건
- [ ] `public/references/github-3d/SOURCE.json` & `CREDITS.txt` 커밋 해시(`caefb46`) 갱신
- [ ] 브라우저 실기 검수(선반 60종 + 스위치 가동부 5종 + 스마트 도어락 LCD/RFID/키패드) 이상 없음
