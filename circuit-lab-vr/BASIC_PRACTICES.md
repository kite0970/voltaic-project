# 기존 태블릿의 기초 실습

기존 LabStations의 같은 태블릿 프레임과 이동/그립 기능을 사용합니다. 새로운 태블릿이나 실험실은 만들지 않았습니다. 기존 라이브러리에 기초 실습 / 제품 실습 / 회로 기호표 탭을 넣었습니다.

## 콘텐츠와 원본

사용자가 제공한 `스크린샷 2026-11-18 오전 9.34.00.png`를 바이트 변경 없이 `public/references/basic-circuits-original.png`에 복사했습니다. 각 카드와 실습 화면은 같은 원본 이미지의 해당 영역을 텍스처 UV로 표시합니다. PC 보조 라이브러리에는 원본 전체 보기 링크도 있습니다. 기호표는 기존 벡터 기호를 사용한 별도 자체 참고 자료입니다.

- 배터리와 전구: 1.5V / 15Ω 교육용 전구
- 스위치와 램프: 6V / 60Ω 전구 / 스위치. 첨부에는 독립적인 스위치+램프 그림이 없으므로 배터리·전구 원본을 참고 이미지로 표시하고, 스위치를 추가한 교육 회로임을 카드에 명시합니다.
- 직렬: 6V / 10Ω + 20Ω / 저항 정격은 교육용 2W
- 병렬: 3V / 100Ω, 200Ω, 300Ω의 세 분기. 원본에 값이 없어 교육용 값으로 구분합니다.
- 저항이 있는 LED: 3V / 220Ω / 2V LED / 스위치, 허용 20mA 교육 모델

## 실제 동작

태블릿의 가이드 시작은 전원을 끄고 빈 작업대에서 부품 수집을 시작합니다. 부품은 자동 생성하지 않습니다. 사용자가 기존 선반/부품 메뉴에서 직접 꺼내고 본체를 드래그/그립하여 작업대에 배치해야 합니다. 종류·수량·전압·저항값, 전구 정격 전압, 저항 허용 전력을 검증합니다. 값은 자동 보정하지 않습니다. 같은 종류의 부품도 각 요구값에 맞는 서로 다른 인스턴스로 확인하며, 불필요한 추가 부품은 반납/삭제하도록 안내합니다.

태블릿에는 원본 회로도, 부품 이미지·수량·설정값·역할과 오류 원인을 표시합니다. 준비된 항목은 초록 체크가 켜지고, 모든 부품이 맞을 때에만 연결 실습 시작이 활성화됩니다. 사용자가 이 버튼을 누른 후 실제 인스턴스 ID를 고정하여 배선을 안내합니다. 부품을 제거하면 준비 단계로 돌아갑니다. 기존 공간형 부품 정보 패널과 PC 검사창에서 설정값 및 교육용 정격을 직접 조절합니다.

현재 다음 연결의 양 끝에 opacity=1, transparent=false인 노란 마커와 실선 하나만 그립니다. 1번/2번은 단자 좌표를 따라 이동·회전하며, 모든 안내 도형은 raycast를 끄고 전기 그래프에 추가하지 않습니다. 실제 전선만 노드 그래프에 들어갑니다. 연결/삭제/되돌리기마다 실제 노드 연결을 다시 계산합니다. 기초 실습에는 다음 단계 버튼이 없습니다.

오류 배선은 추가하지 않고 양 끝을 붉게 강조하며 태블릿에 다른 접점/단락/우회 원인과 다시 연결할 방법을 표시합니다. 병렬은 같은 목표 노드 안의 모든 단자 간 연결을 허용하여 예제의 체인과 전기적으로 같은 스타 배선도 인정합니다. 서로 다른 노드를 합치는 연결은 거부합니다. 부품 위치는 채점에 사용하지 않습니다.

진행 중 모든 전원 진입점을 차단합니다. 연결 완료 시 테스트 버튼이 활성화됩니다. 테스트 중 전압·전류·위험은 기존 solve 엔진의 결과이며 LED/전구 밝기, 스위치 본체 조작과 연결됩니다. 저항이 있는 실습에는 태블릿 −Ω/+Ω 버튼(LED 50Ω, 기타 10Ω 단위)이 있어 실제 계산을 바꿉니다. 배선을 끊으면 다시 전원을 차단합니다. 다시 실습은 빈 작업대의 부품 수집 단계로 돌아가고 라이브러리 버튼은 전원을 끈 뒤 같은 태블릿 메뉴로 돌아갑니다.

## 검증

98개 테스트 통과: 5개 실습의 초기 부품 0개/배선 0개, 수집 중 배선·전원 차단, 정확한 부품 수량/값/정격 검증, 수동 이동 및 작업대 범위 확인, 명시적인 연결 시작, 실제 연결 진행률 및 병렬 전기적 동등성, 잘못된 극성/단락/저항 우회 거부, 솔버 기반 점등/전압/전류/저항 변화 검증을 포함합니다.

PC 브라우저에서 배터리와 전구를 직접 꺼내 1.5V / 15Ω / 정격 1.5V로 설정하고, 두 본체를 각각 드래그하여 초록 체크 2/2를 확인했습니다. 명시적으로 연결 실습을 시작한 뒤 두 전선을 직접 연결하고 전원을 켜 실제 1.48V / 98.68mA / 15Ω / 0.146W 및 점등을 확인했습니다. 실제 XR 헤드셋/손 추적의 실물 검증은 별도로 필요합니다.

## 부품 위치 안내

태블릿의 부품 목록에서 행을 누르면 실제 선반의 해당 칸을 노란 테두리와 화살표로 강조합니다. 선반 이름과 위에서 몇 행/왼쪽에서 몇 열인지를 표시하며 모든 칸에도 같은 행·열 표기가 있습니다. 기본 배터리는 실습에서 요구한 GLB 모델 위치를 우선 안내합니다. PC 보조 목록의 노란 위치 표시 버튼은 시점을 유지하고, 선반 가까이 보기 버튼을 직접 누를 때만 해당 칸으로 카메라를 이동합니다. VR에서는 위치 표시만 사용하여 사용자의 머리 시점을 변경하지 않습니다. 일반 부품 메뉴의 첫 클릭 안내에도 선반 위치를 표시합니다. 형상 전용 부품의 위치 안내는 전기 시뮬레이션 지원을 추가하는 것이 아닙니다.

117개 자동 테스트 통과. 모든 기초 역할과 48개 선반 항목의 실제 칸, 배터리 모델 선택, 회전된 왼쪽 선반의 월드 좌표를 확인했습니다. PC에서 1.5V 배터리의 정면 GLB 선반 1행 5열 표시, 가까이 보기, 노란 칸에서 두 번 클릭하여 부품 1개/배선 0개 생성까지 확인했습니다.


## 2026-11-23: Open workspace and categorized parts widget

Removed room walls, ceiling, wall decorations and physical storage cabinets. The existing bench, tablet, measuring equipment and circuits remain. The 10 original models and 38 supplied GLBs are now organized in seven categories in one floating 3D widget, with six large cards per page. Original/GLB labels and unsupported electrical-model status remain explicit. Category, page and collapse controls use the shared PC/XR command action; each card retains two-click/trigger pickup and deliberate XR grip pickup. Only the active page mounts model previews.

Basic-practice location guidance resolves the same asset ID to its category/page/card and reveals it in yellow. Repeated location requests reopen the widget after manual browsing or collapse. Camera focus remains an explicit PC action and never moves the XR camera. The removal tray and selected-device panel are positioned on the right to keep the widget clear.

QA: PC browser category changes, paging, two-click GLB battery pickup (one part), collapse, and basic lamp guide revealing the highlighted lamp card were verified. Actual headset/controller ergonomics still require hardware validation.

## 2026-11-23: Fixed tablet and guide recovery

The existing tablet now has a fixed home pose. Its frame is a command target, never an equipment/grip target, and moveEquipment ignores tablet movement. A single body click opens the same mounted tablet content in a larger, world-anchored pose in front of the current camera; Close returns it to its home pose. Child buttons stop propagation, so navigating or operating the guide does not resize or move it. The camera, circuit and practice state remain intact.

Collection accepts previously manually added bench parts that lack the old hidden movement flag. An explicitly held part is still unready until released on the bench; releasing no longer requires arbitrary minimum travel. Spawned parts retain catalog electrical defaults. Required settings and actual errors are visible in the tablet/PC checklist, with an explicit learner-triggered educational settings action. It does not create, move or wire parts. Beginning wiring preserves existing relevant manual wires.

Generic switch roles accept supported GLB toggle switches. Role matching rejects stale labels on different component types and no longer requires exact ghost positions. Guided product practices use the same collection/settings checklist. The lesson picker starts the selected definition rather than reusing the previously active one. GLB controls remain clickable in wiring mode; nearby physical pins can be selected even when the part body hit area overlaps their ray. Other panels still intercept input normally.

Browser validation: battery/bulb was manually collected, its lamp corrected from 60ohm/6V to educational 15ohm/1.5V, both wires dragged, and power enabled (98.68mA, 0.146W). The tablet was opened by one body click, dragged without moving, closed to its home pose, and its internal power button operated without resizing. A separate doorbell practice was manually collected with a downloaded 3-pin toggle switch, wired, deliberately miswired/corrected, and completed in wiring mode (29.93mA, 0.090W). All 126 automated checks pass. Headset/controller hardware validation remains outstanding.
