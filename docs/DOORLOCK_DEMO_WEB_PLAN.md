# 웹페이지 연동 작업 계획서: 조립 테이블 왼쪽 삼성 도어락 시연 데모 (`samsungDoorLockStand.glb`)

> **작성일**: 2026-12-01  
> **대상 저장소**: `voltaic-project/` (Next.js + React Three Fiber 3D 회로 빌더)  
> **상태**: **3D 에셋 제작 + 웹페이지 프론트엔드(`src/`) 연동 구현 및 단위 테스트(`194/194`) 완료**

---

## 1. 작업 목표 및 핵심 제약 사항

기존 스마트 도어락 회로 실험(`SL-101 ~ SL-105`, `src/lib/smartDoorLock.ts`)의 3D 조립 캔버스(`CircuitCanvas3D.tsx`)에서, 사용자가 조립 보드 위 회로 배선을 완료하면 **작업 보드 왼쪽 옆**에 놓인 시연용 삼성 푸시풀 도어락 스탠드가 회로 상태와 동기화되어 실시간으로 작동하도록 구현합니다.

### 반드시 지켜야 할 제약 사항
1. **정식 부품 카탈로그 미등록**:
   - `src/lib/circuit/catalog.ts`, `src/lib/circuit/models3d.ts`, `src/lib/bom.ts`, 2D 회로도에는 도어락 스탠드를 **등록하지 않습니다**.
   - 오직 3D 캔버스(`CircuitCanvas3D.tsx`) 내부의 전용 시연 프롭 컴포넌트로만 로드합니다.
2. **배치 위치**:
   - 3D 작업 보드(`480 × 270 mm`, 베젤 좌단 `X = -254 mm`)의 **왼쪽 옆 (`X = -375 mm, Y = 0, Z = -10 mm`, `rotation.y = +0.32 rad`)**에 전용 보조 패드와 함께 독립 배치합니다(베젤 간섭 0건).
3. **물리적 전선 연결 없음**:
   - 작업 보드와 도어락 스탠드 사이에 별도의 3D 전선이나 하네스 케이블을 연결하지 않습니다. 보드 위 회로 배선이 완료되면 논리적/무선 상태로만 동기화되어 작동합니다.

---

## 2. 준비 완료된 3D 에셋 사양 (`public/models/`)

이미 제작·검증이 끝난 아래 GLB 에셋을 그대로 사용합니다. (별도 문짝·경첩·데드볼트를 Three.js `<boxGeometry>`로 직접 만들 필요가 없습니다.)

| 파일 | 용량 | 치수 (`W × H × D` mm) | 용도 |
|---|---:|---|---|
| [public/models/samsungDoorLockStand.glb](../public/models/samsungDoorLockStand.glb) | 1,679.8 KB<br>*(Draco+WebP 압축본: `public/models_compressed/samsungDoorLockStand.glb`, 272.7 KB)* | `184.0 × 276.0 × 134.0` | **권장 메인 에셋**: 받침대 + 문틀(스트라이크 포켓) + 경첩 문짝 + 가동 데드볼트 + 0.5× 삼성 푸시풀 도어락 일체형 가동 어셈블리 (`14,864 tris`, ORM/Normal/Emissive/Vertex AO 완비) |
| [public/models/samsungDoorLock.glb](../public/models/samsungDoorLock.glb) | 1,227.9 KB<br>*(압축본: 216.0 KB)* | `88.0 × 384.55 × 175.64` | 도어락 본체 단독 GLB (필요 시 참조용) |
| [public/models/rfidCard.glb](../public/models/rfidCard.glb) | 101.0 KB | `85.6 × 0.85 × 54.0` | RFID 태깅 연출용 카드 소품 (기존 보유) |

### `samsungDoorLockStand.glb` 내부 가동 노드 및 재질 계약 (Contract)
`useGLTF("/models/samsungDoorLockStand.glb")`로 로드한 `scene`을 복제(`scene.clone(true)`)한 뒤, 아래 **3개 이름**만 찾아 애니메이션/재질을 제어하면 됩니다.

```text
DoorStand_Root                (바닥 Y = 0.0, X/Z 중심 정렬, +Y Up, +Z Front)
 ├── Stand_Frame              (고정: 받침대 + 다크 알루미늄 문틀 + 우측 스트라이크 포켓 + 경첩)
 └── Door_Pivot               (위치 [-69.0, 8.5, 0.0] — 좌측 경첩 회전축!)
      ├── Door_Leaf           (다크 월넛 문짝 + 우측 모티스 엣지 플레이트)
      ├── Deadbolt_Latch      (이동 노드: position.x 제어!)
      └── Samsung_Lock_Unit   (삼성 푸시풀 도어락 본체, 재질 'Lock_TouchPanel_Glass' 포함)
```

| 제어 대상 | 조회 방법 (`Three.js`) | 닫힘/대기 값 | 열림/작동 값 | 비고 |
|---|---|---|---|---|
| **문짝 경첩 회전** | `root.getObjectByName("Door_Pivot")` | `rotation.y = 0` | `rotation.y = -0.84` (`-48°`) | `-0.84 rad` 회전 시 도어 스톱에 걸리지 않고 사용자 쪽(`+Z`)으로 부드럽게 열림 |
| **데드볼트 후퇴/돌출** | `root.getObjectByName("Deadbolt_Latch")` | `position.x = 0` | `position.x = -13.5` (mm) | 열릴 때 먼저 후퇴 → 0.2초 뒤 문 열림; 닫힐 때 문 닫힘 → 볼트 돌출 권장 |
| **터치패드 LED 발광** | `mat.name === "Lock_TouchPanel_Glass"` | 오프라인: `emissiveIntensity = 0` | 잠금: `#93c5fd` (`0.75`)<br>열림: `#34d399` (`1.35`)<br>거부: `#ef4444` (`1.60`) | 반드시 인스턴스별 `material.clone()` 후 수정 |

*(위 수치는 GLB 내부 `asset.extras.animationHooks`에도 JSON으로 내장되어 있습니다.)*

---

## 3. 단계별 웹페이지 구현 작업 목록

### Step 1. 배선 완료 판정 순수 함수 구현 — `src/lib/smartDoorLock.ts`
`computeNets(doc.wires)` (`src/lib/circuit/nets.ts`)와 `SimulationResult` (`src/lib/circuit/simulate.ts`)를 입력받아 도어락 시연 가동 여부를 판정하는 순수 함수를 추가합니다.

```ts
export interface SmartLockModuleCheck {
  id: "power" | "indicators" | "servo" | "lcd" | "rfid" | "keypad";
  label: string;
  present: boolean;
  wired: boolean;
  healthy: boolean;
  missingPins: string[];
}

export interface SmartLockReadiness {
  /** 현재 보드에 arduinoUno가 있어 도어락 실험 화면인지 */
  isDoorLockExperiment: boolean;
  /** 배선 완료 + 전원 ON + 치명 오류(short / rfid-overvoltage) 0건 여부 */
  ready: boolean;
  /** 도어락 표시 모드 (ready=false이면 무조건 "offline") */
  doorMode: "offline" | "locked" | "unlocked" | "denied";
  authSource: "idle" | "rfid" | "keypad";
  modules: SmartLockModuleCheck[];
  progressPct: number;
  summary: string;
}
```

#### 모듈별 전기 네트 검증 규칙 (배선 순서·브레드보드 경유 무관, `nets.get(a) === nets.get(b)` 판정)
1. **`power` (필수)**:
   - `arduinoUno` 존재, `powerOn === true`, `result.status === "ok"`, `result.diagnostics`에 `"short"` 및 `"rfid-overvoltage"` 없음.
2. **`servo` (필수 구동부)**:
   - `U1:5V ↔ SV:V+`, `U1:GND ↔ SV:GND`, `U1:D6 ↔ SV:SIG` 동일 네트 연결 및 `result.components[sv.id].voltage >= 4.0`.
3. **`indicators` (LED/부저 배치 시 검증)**:
   - 녹색 LED: `U1:D7`→(저항 경유 가능)→`LED_G:A`, `LED_G:K ↔ U1:GND`
   - 적색 LED: `U1:D8`→(저항 경유 가능)→`LED_R:A`, `LED_R:K ↔ U1:GND`
   - 부저: `U1:A0 ↔ BZ:+`, `BZ:- ↔ U1:GND`
4. **`lcd` (배치 시 검증)**:
   - `U1:5V ↔ LCD:VCC`, `U1:GND ↔ LCD:GND`, `U1:A4 ↔ LCD:SDA`, `U1:A5 ↔ LCD:SCL`, `powered === true`.
5. **`rfid` (배치 시 검증)**:
   - `U1:3.3V ↔ RFID:3.3V` *(5V 오배선 시 `rfid-overvoltage`로 `healthy = false`)*, `U1:GND ↔ RFID:GND`,
   - SPI 5선: `D10↔SDA`, `D13↔SCK`, `D11↔MOSI`, `D12↔MISO`, `D9↔RST`.
6. **`keypad` (배치 시 검증)**:
   - 행 4선: `A1↔R1`, `A2↔R2`, `A3↔R3`, `D0↔R4`
   - 열 4선: `D2↔C1`, `D3↔C2`, `D4↔C3`, `D5↔C4`

#### `ready` 최종 판정 권장안
- `power.healthy && servo.wired && servo.healthy` 이면서, 보드에 배치된(`present === true`) 나머지 모든 모듈이 `wired && healthy`일 때 `ready = true`.
- *(프로젝트 정책상 5단계 10부품·28선 전체 완결 시에만 열리게 하고 싶다면 `modules.every(m => m.present && m.wired && m.healthy)` 조건으로 한 줄만 바꾸면 됩니다.)*

---

### Step 2. 3D 시연 프롭 컴포넌트 신설 — `src/components/editor/SmartDoorLockStageProp.tsx`

```tsx
"use client";

import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { SmartLockReadiness } from "@/lib/smartDoorLock";

const STAND_URL = "/models/samsungDoorLockStand.glb";
const RFID_CARD_URL = "/models/rfidCard.glb";

export interface SmartDoorLockStagePropProps {
  readiness: SmartLockReadiness;
  showLabels: boolean;
  /** 도어락 위 빠른 시험 버튼 클릭 시 보드(U1/SV1/LCD1/RFID1) 상태를 동기화하는 콜백 */
  onTriggerState?: (next: "locked" | "unlocked" | "denied", source: "rfid" | "keypad") => void;
}
```

#### 구현 핵심 포인트
1. **배치 좌표 (작업 보드 왼쪽, 물리적 전선 없음)**:
   - `<group position={[-325, 0, -10]} rotation={[0, 0.32, 0]}>`
2. **2단계 개폐 애니메이션 (`useFrame`)**:
   - `unlocked` 전환 시:
     - `Deadbolt_Latch.position.x`를 먼저 `0 → -13.5`로 빠르게 보간 (`speed = 14`).
     - 데드볼트가 `-9.0` 이하로 후퇴하면 `Door_Pivot.rotation.y`를 `0 → -0.84`로 부드럽게 보간 (`speed = 5`).
   - `locked` / `offline` 복귀 시:
     - `Door_Pivot.rotation.y`를 먼저 `0`으로 닫고(`abs(rotY) < 0.04`), 닫힌 뒤 `Deadbolt_Latch.position.x`를 `0`으로 돌출.
   - `denied` 시:
     - 문과 데드볼트는 잠김 유지, `Door_Pivot.rotation.y`에 감쇠 사인파 진동(`±0.02 rad`, 0.35초) 적용.
3. **터치패드 재질 실시간 반영 (`Lock_TouchPanel_Glass`)**:
   - `useMemo`에서 `gltf.scene.clone(true)` 및 `Lock_TouchPanel_Glass` 머티리얼 복제.
   - `useEffect`에서 `readiness.doorMode`에 따라 `emissive` 색상과 `emissiveIntensity` 전환 (`offline: 0`, `locked: 0.75`, `unlocked: 1.35`, `denied: 1.6`).
4. **RFID 카드 태깅 연출 (선택)**:
   - `readiness.ready && readiness.authSource === "rfid" && readiness.doorMode !== "locked"`일 때 `rfidCard.glb`를 도어락 전면(`z ≈ +65 → +46`)으로 슬라이드 인 애니메이션.
5. **상태 HUD (`<Html>`)**:
   - `offline`: 배선 진행률(`progressPct%`)과 누락 모듈/핀 요약 표시.
   - `ready`: `"🔓 문 열림"` / `"🔒 잠금 대기"` / `"🚨 접근 거부"` 배지 + 원클릭 시험 버튼(`🪪 카드`, `🔢 1234#`, `🔒 잠금`).

---

### Step 3. 3D 캔버스 마운트 — `src/components/editor/CircuitCanvas3D.tsx`
- `const doorLockReadiness = useMemo(() => evaluateSmartDoorLockReadiness(doc, result), [doc, result]);`
- `const [showDoorStand, setShowDoorStand] = useState(true);`
- `doorLockReadiness.isDoorLockExperiment`가 `true`일 때만:
  - 상단 툴바에 `"🚪 왼쪽 도어락 표시"` 토글 버튼 및 배선 상태 칩 노출.
  - `<Suspense fallback={null}>` 안에 `<SmartDoorLockStageProp readiness={doorLockReadiness} showLabels={showLabels} onTriggerState={...} />` 렌더.
- 카메라/컨트롤 확인:
  - 현재 카메라 `position: [0, 260, 290]`, `OrbitControls maxDistance={900}`에서 `X = -325` 위치의 도어 스탠드가 잘리지 않도록, 도어락 실험 진입 시 `OrbitControls` 초기 타겟을 `[-60, 35, 0]` 또는 카메라 거리를 살짝 넓히는 옵션(`[-40, 280, 360]`)을 고려할 것.
- 프리로드:
  - `useGLTF.preload("/models/samsungDoorLockStand.glb")`는 도어락 실험이 아닌 일반 회로의 초기 네트워크 부하를 피하려면 `SmartDoorLockStageProp` 마운트 시 지연 로드하거나 선택적 프리로드 권장.

---

### Step 4. 단위 테스트 추가 — `src/lib/circuit/smartDoorLock.test.ts`
`evaluateSmartDoorLockReadiness()`에 대해 아래 6개 테스트를 추가해 검증합니다:
1. 일반 LED 회로(`arduinoUno` 없음) → `isDoorLockExperiment: false, ready: false`
2. `SL-101` (서보 미배치) → `isDoorLockExperiment: true, ready: false, doorMode: "offline"`
3. `SL-102 ~ SL-105` 정상 배선 → `ready: true, progressPct: 100`, `locked / unlocked / denied` 상태 일치
4. `SL-105`에서 배선 1개(`U1:D6 ↔ SV1:SIG` 또는 `U1:D10 ↔ RFID1:SDA`) 삭제 → 즉시 `ready: false`, `missingPins`에 해당 핀 보고
5. `SL-104`에서 `RFID1:3.3V`를 `U1:5V`로 오배선 → 과전압으로 `ready: false` 차단
6. `U1.powerOn = false` → 배선 완결 상태여도 `ready: false, doorMode: "offline"`

---

## 4. 완료 검증 체크리스트

- [x] `npm test` — 기존 188개 + 신규 6개 = **194/194 전원 통과** (`models3d.test.ts` 무수정 통과 = 정식 카탈로그 미등록 보장)
- [x] `npm run build` — Next.js 타입 체크·린트·정적 빌드 오류 0건
- [x] 구현 파일: `src/lib/smartDoorLock.ts` (`evaluateSmartDoorLockReadiness`), `src/components/editor/SmartDoorLockStageProp.tsx`, `src/components/editor/CircuitCanvas3D.tsx`, `src/lib/circuit/smartDoorLock.test.ts`
- [ ] 브라우저 실기 확인 (`/3d` 및 `/` 3D 뷰에서 `SL-105` 로드 시 왼쪽 도어락 개폐·거부 진동·전선 해제 오프라인 전환·일반 회로 비표시 육안 확인)
