# 3D 프린팅 회로 모듈 (출력용)

`3d-only` 브랜치에 올린, 회로를 넣어 실제로 출력하는 모듈 정리입니다. VR 회로 실습에서 다루는
사물 가운데 케이스 설계까지 공개된 것만 골라 `public/models_3dprint/`에 STL/3MF 원본으로 넣었습니다.

- 화면 표시용 외형 모델: `public/models_everyday/` (GLB, [EVERYDAY_OBJECTS_3D.md](EVERYDAY_OBJECTS_3D.md))
- 출력용 회로 모듈: `public/models_3dprint/` (STL/3MF, 이 문서)
- 출력용 모듈의 화면 미리보기: `public/models_3dprint_glb/` (GLB, 아래 “화면 미리보기” 항목)

## 왜 출력용을 따로 두었나

외형 GLB는 화면에서 사물을 보여 주는 데 쓰고, 이 폴더는 같은 사물을 실제로 뽑아 회로를 넣어 보는
쪽입니다. 회로 시뮬레이션에서 "이 사물 안에 어떤 부품이 들어가는가"를 보여 준 뒤, 같은 부품을
종이 대신 출력물로 조립해 볼 수 있게 맞춰 두었습니다.

## 포함한 모듈 5종

| 모듈 | 파일 | 크기 X×Y×Z (mm) | 들어가는 회로 | 라이선스 |
|---|---|---|---:|---|
| 모스키 (수동 키) | `morse-key/morse-key-base.stl` 외 2 | 60.5 × 62.5 × 21.0 | 접점 스위치 | GPL-3.0 |
| USB-C 보조배터리 | `usb-powerbank/cell-holder-31mm.3mf` 외 2 | 91.6 × 33.4 × 165.9 | 리튬이온 35셀 5S7P + 100W PD 보드 | MIT |
| 전자종이 온습도 기록계 | `epaper-climate-logger/case-back.3mf` 외 1 | 47.6 × 34.6 × 11.0 | ESP32-S3 + SHT45 + e-paper + Li-Po | MIT |
| 카운트다운 타이머 | `countdown-timer/countdown-timer-case.3mf` | 86.0 × 50.0 × 28.5 | ESP32 + LCD1602 + TP4056 + Li-Po | MIT |
| 점유 표시등 | `busy-light/door-hook-enclosure.3mf` 외 1 | 78.0 × 103.5 × 159.0 | ESP32 + WS2812B 링·스틱 | MIT |

크기는 대표 파트의 바운딩 박스입니다. 파트별 크기와 삼각형 수는 `public/models_3dprint/source.json`에 있습니다.

## 공통 규격

- 단위: mm. 3MF는 `unit="millimeter"`, STL은 mm 좌표 그대로입니다.
- 원본 메시를 수정하지 않고 파일명만 바꿔 넣었습니다. 원본 경로·커밋은 `source.json`에 기록했습니다.
- 여러 파트인 모듈은 케이스 상·하부, 커버, 디퓨저 단위로 파일을 나눠 두었습니다.

## 출력·조립 메모

- 원본 저장소에 출력 설정이 적힌 모듈은 없습니다. 슬라이서 기본값에서 오버행만 확인하면 됩니다.
- 나사 없이 스냅핏으로 닫히는 모듈(카운트다운 타이머, 전자종이 기록계)은 출력기 공차에 민감합니다.
  한 파트만 먼저 뽑아 끼워 보고, 헐거우면 원본 CAD의 파라미터를 조정합니다.
- 디퓨저(점유 표시등)는 투명 PLA/PETG로 뽑아야 빛이 퍼집니다.
- 배터리가 들어가는 세 모듈은 충전·보호 회로가 붙은 셀만 쓰고, 닫기 전에 극성과 단락을 확인합니다.
  보조배터리 원본은 셀 취급 위험을 따로 고지하고 있습니다.

## 출처와 라이선스

저작자·라이선스 표는 `public/models_3dprint/CREDITS.md`, 원본 커밋·경로는 `source.json`,
라이선스 원문은 `public/models_3dprint/licenses/`에 있습니다. 모스키만 GPL-3.0이고 나머지는 MIT입니다.
재배포할 때는 저작자 표시와 라이선스 원문을 함께 남깁니다.

## 화면 미리보기

출력용 STL/3MF를 `/preview`에서 돌려볼 수 있게 모듈별 GLB로 변환해 `public/models_3dprint_glb/`
에 넣어 두었습니다. `/preview`의 “3D 프린팅 모듈” 묶음에서 볼 수 있습니다.

| 모듈 | 파일 | 노드 | 크기 X×Y×Z (mm) | 삼각형 |
|---|---|---|---:|---:|
| 모스키 (수동 키) | `printMorseKey.glb` | morse-key | 60.5 × 21.0 × 62.5 | 8,870 |
| USB-C 보조배터리 | `printUsbPowerbank.glb` | enclosure-base, cell-holder-31mm, enclosure-top | 293.6 × 166.0 × 33.4 | 79,956 |
| 전자종이 온습도 기록계 | `printEpaperLogger.glb` | case-back, case-front | 104.7 × 11.0 × 34.6 | 8,860 |
| 카운트다운 타이머 | `printCountdownTimer.glb` | case-top, case-bottom, lcd-backplate, battery-backplate, bottom-rail-2, bottom-rail-4 | 87.6 × 28.5 × 50.0 | 22,850 |
| 점유 표시등 | `printBusyLight.glb` | door-hook, interior-diffuser, exterior-diffuser | 153.9 × 159.0 × 103.5 | 7,390 |

- 규격은 외형 GLB와 같습니다. 단일 바이너리 GLB, mm(1 unit = 1 mm), Y-up, 바닥 중심이 원점,
  `Y_min = 0`. 출력 원본이 Z-up이라 Y-up으로 돌려 넣었습니다.
- 조립 좌표로 들어 있는 카운트다운 타이머는 파트 위치를 그대로 두었고, 파트가 따로 뽑힌 나머지 모듈은
  원본 좌표가 서로 어긋나 있어 한 줄로 나열했습니다. 그래서 파트가 여러 개인 모듈의 크기는 나열한
  전체 바운딩 박스입니다.
- 모스키는 키 전체 형상(`morse-key.stl`)만 넣었습니다. 팔·베이스를 따로 뽑은 파일은 출력할 때 씁니다.
- 셀 홀더(원본 500,226삼각형)처럼 CAD 테셀레이션이 지나치게 촘촘한 파트는 목표 삼각형 수로 감축했습니다.
  셀 홀더는 감축이 약 72,000삼각형에서 멈춥니다(리브·구멍이 많은 단일 셸).
- 다시 만들 때는 `python3 scripts/build_print_module_glbs.py`를 실행합니다. 변환 규칙(파트 나열·감축·색)은
  이 스크립트에 모여 있습니다.

## 다음에 할 만한 것

- 보조배터리는 Type 2 보드·35/40mm 셀 조합이 원본에 더 있습니다.
