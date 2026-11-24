# 스마트 도어락 실습

기존 태블릿의 `라이브러리 → 제품 실습 → 스마트 도어락 → 실습 시작`에서 시작합니다. PC의 실생활 실습 라이브러리에서도 같은 제품 카드를 선택합니다. 상단 바로가기도 유지합니다. 기존 회로는 실습 종료 시 복원됩니다.

1. 오른쪽 위젯 또는 아래 부품 목록을 두 번 눌러 11개 모듈을 직접 꺼냅니다.
2. 노란 1번/2번 단자를 선택하거나 드래그하여 32개 배선을 연결합니다. PC에서는 안내 단자 선택 버튼도 사용할 수 있습니다. 가이드 선은 회로에 포함되지 않습니다.
3. 전원을 켜고 키패드에 `1234#`를 입력하거나 등록 RFID 카드를 태그합니다. `*`는 입력 삭제입니다. 등록 UID는 `01 02 03 04`입니다.
4. 서보가 90°에 도달하면 문을 눌러 엽니다. 5초 후 서보가 0°로 복귀합니다. 열린 문은 자동으로 닫히지 않으며 별도로 닫아야 합니다. 볼트가 복귀한 상태에서는 다시 해제해야 문을 닫을 수 있습니다.
5. 미등록 카드/틀린 암호는 거부되고 짧은 부저가 세 번 울립니다. 전원을 끄면 제어 상태는 초기화되지만 서보의 물리 각도는 유지됩니다.

## 구현 범위

제공한 Harsh Belekar의 Smart Door Lock System을 참고한 **교육용 디지털 상태 모델 + DC 등가부하 모델**입니다. Arduino 펌웨어 명령어 실행, SPI/I2C/PWM 전압 파형 또는 실제 제품 보안 인증을 에뮬레이션하지 않습니다. 소비 전류는 명시적 저항/LED/부저 등가회로를 기존 DC 해석기로 계산한 추정값입니다. 디지털 신호 전선에 임의 전류 입자를 표시하지 않습니다.

제어기 전원, RFID 3.3V/GND/SPI/RST, 키패드 8개 핀, LCD I2C, 서보 전원/PWM 연결을 각각 확인합니다. 누락된 모듈은 해당 기능이 작동하지 않습니다. 전원 단락, 역극성 및 RFID에 5V를 연결한 경우 인증이 차단됩니다. 원본 핀 배열(R4→D0)을 유지했으며 두 LED에 각각 교육용 330Ω 직렬 저항을 추가했습니다. 실제 하드웨어에 적용할 때는 제어기 I/O 허용 전류, 로직 레벨, 전원과 부품 정격을 별도로 검증해야 합니다.

## 임시 모델 교체

`src/smart-lock-assets.json`에서 종류별 `null`을 `{ "url": "/models/example.glb", "scale": 1, "position": [0,0,0], "rotation": [0,0,0] }`로 교체합니다. 현재 모델은 직접 만든 임시 모델입니다. 모델 교체 후 `src/smart-lock-config.js`의 `lockPinLocal` 좌표를 실제 핀 위치에 맞추세요. 핀 ID와 회로 문서 형식은 그대로 유지합니다. 모델 로딩과 전기 동작 지원은 별개입니다.

## 파일

- `smart-lock-config.js`: 모듈·핀·정답 전기 노드·초기 상태
- `smart-lock-engine.js`: 실제 배선 검증, 인증, 비차단 시간 처리, DC 부하
- `smart-lock-ui.jsx`: PC/공간 UI, 임시 모델, 직접 배선/집기, 고정 태블릿 연동
- `smart-lock-engine.test.js`: 수집/배선, 인증, UID, 타이머, 전원 차단, 단락, 모듈 누락 검증
- `public/references/smart-door-lock/`: 제공된 원본 스케치, 회로도, README, MIT 라이선스

원본 저작권: Copyright (c) 2026 Harsh Belekar. 원본 MIT 전문을 배포물에 보존합니다.

검증: 전체 자동 테스트 132개 통과. PC 브라우저에서 11개 부품 수집, 32개 실제 배선, 미등록 RFID 거부, 1234# 및 등록 카드 인증, 서보 90°와 5초 재잠금 확인. 실제 VR 헤드셋/컨트롤러 실기 검증은 아직 수행하지 않았습니다.

제품 실습 통합 수정: PC·공간·태블릿은 동일한 제품 목록과 시작 경로를 사용합니다. 도어락 전용 메뉴를 제거하고 잘못 연결됐던 태블릿 조건부 표시를 수정했습니다. 태블릿 제품 카드는 태블릿 크기에 맞춘 전용 배치를 사용합니다.

## Tablet workflow repair
Starting opens the fixed tablet collection screen. Double-press each module button to create it; green checks confirm collection. After all 11 modules are present, the tablet shows the current pair of pins. Select pin 1 and pin 2 manually to create each of 32 wires. The workbench button collapses the tablet to reveal the opaque yellow terminal markers and line. Power and authentication controls appear only after wiring validates. The common power button also rejects incomplete wiring. Verified the entire collection, wiring and RFID authentication using only native 3D tablet clicks in the browser.

Visibility repair: collecting a module now collapses the enlarged tablet and focuses the PC camera on the workbench, revealing the actual model. The smart lock power module sits at the front left. The inactive bench DC supply is hidden during this experiment to avoid covering the modules. Power, servo and buzzer terminals protrude outside their placeholder housings. Browser QA confirmed clicking the two actual 3D power/controller pins creates a real wire and advances the yellow guide.

Pointer repair: native pointer capture handles both tap-tap and drag wiring before camera/body input. Hidden hit targets increase the selectable pin radius without changing the visible model. Drag previews follow the pointer and snap in screen space to actual target pins (including pins at different heights). A snapped preview turns green. Dropping in empty space cancels without changing the circuit. Browser QA: one actual workbench connection made by drag and the next by click; progression advanced from 0 to 2/32.

Cancellation: the workbench now always shows Cancel wire (Esc) and Undo last wire buttons. Cancel clears the selected source and any native captured drag/preview without adding a wire. Esc invokes the same cancellation. The right spatial widget and tablet wiring step also offer cancellation. Undo last wire stops power, removes only the most recent connection, and recomputes guide progress. Browser QA confirmed cancelling a selected pin, reconnecting, and undoing from 1/32 to 0/32.

Direct disconnection: click a connected smart-lock wire once or drag the wire into empty space and release to remove that exact connection, regardless of the selected tool. The wire hit area is wider than its visual line. Editing stops power and guide progress recalculates. Esc cancels a held wire without deleting it. Removed the workbench cancellation button bar in favor of direct manipulation. XR trigger activation of smart-lock wires uses the same removal command. Browser verified click removal and drag removal, each returning guide progress from 1/32 to 0/32.

## GitHub model replacement (2026-11-24)
Imported all 58 exact GLB files from kite0970/voltaic-project branch 3d-only commit 466749b. The model registry contains these 58 plus two retained duplicate aliases. Added categorized widget entries for door-lock, industrial and auxiliary hardware. Replaced 8 smart-lock model kinds: Arduino, RFID, keypad, LCD, servo, LED, resistor and buzzer. The 5V educational supply and transparent practice door fixture are retained because no corresponding 5V supply/door asset was supplied. All supplied model meshes/materials remain intact; only LED colors/emission, LCD texture and keypad hit surfaces are instance-specific. Pin transforms come from upstream models3d.ts; original IDs and circuit connections are preserved. The educational servo latch is an added indicator above the supplied servo, following the source project approach. New industrial shapes remain explicitly unsupported electrically.
Credits and copied source metadata: public/references/github-3d/. Three.js geometry audit loads all 60 registry entries; texture decoding is checked in browser for the interactive door-lock models.

Browser regression after GLB replacement: all 11 modules collected, 32 wire steps completed, powered operation and RFID grant verified. Clicking a key on the actual GLB keypad appends input; clicking the supplied RFID card GLB grants access through the existing verified authentication state machine. The model registry widget completeness and actual file checksums pass automated tests. 133 tests pass.

Power discoverability: an always-visible workbench operation card now shows collection/wire counts, four steps and a large power button. It explains that all 32 wire steps must validate before power is enabled, then turns the power action green. After power-on the same card offers RFID tagging and explains keypad code 1234# and manual door opening. A power action with wiring progress also appears on the spatial parts widget. Browser verified disabled-before-wiring, enabled-at-32/32, power-on, RFID grant and power-off.

## Physical workbench power and mechanical door (2026-11-24)
Replaces the operation-card power control described above. The only smart-lock power switch is now the physical rocker on top of the front-left educational 5V module. Tablet and parts widget explain its location; the ordinary screen power button is hidden only during this experiment. All 32 validated connections are still required.
The added practice fixture now has an opaque wood leaf, frame, hinges, handle, receiver and sliding bolt beside the supplied servo GLB. Authentication retracts the bolt; clicking the leaf or handle opens it smoothly to 82 degrees. The educational door interlock holds the bolt withdrawn while the leaf is open or closing, and allows timed relocking only after closure. This interlock extends the reference firmware behavior for the virtual fixture.
Browser verified actual 3D rocker power-on, RFID grant, handle click, visible hinge opening, remaining unlocked with the door open beyond the timer, handle closure and servo returning to zero. 134 automated tests and production build pass. No physical headset test was performed.

## Wire errors and current flow (2026-11-24)
Smart-lock wiring errors and affected terminals use purple (#a855f7), with matching correction text. Existing yellow current particles and directional arrows now receive signed DC equivalent-load currents routed through the actual user wire graph. The global flow ON/OFF control applies to this experiment too. Supply, return, RFID supply, LCD, servo, LED/resistor and active buzzer branches use calculated load currents; digital protocol lines have no fabricated current. Flow stops when power is off or a wiring fault invalidates the model. Ideal redundant wire loops use equal routing weights, as in the standard circuit engine. Browser verified powered flow, hiding/restoring flow and purple shorted wiring. 135 tests pass.
