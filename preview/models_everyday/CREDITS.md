# 생활 사물 3D 모델 출처

사물 고르기와 제품 분리 화면에 쓰는 생활 사물 완성품 모델 4종의 출처입니다. 외부 저장소에서 가져온 파일은 없습니다.

| 파일 | 사물 | 만든 곳 | 비고 |
|---|---|---|---|
| `handFan.glb` | 휴대용 손풍기 | `3d-only` 브랜치 자체 모델링 (김수연, `scripts/build_everyday_glb.py`) | 원본 그대로 복사 |
| `doorbell.glb` | 초인종 | 이 저장소 자체 모델링 (`scripts/build-everyday-glb.mjs`) | Shell, Inside 노드 분리 |
| `deskLamp.glb` | 책상 스탠드 | 이 저장소 자체 모델링 (`scripts/build-everyday-glb.mjs`) | Shell, Inside 노드 분리 |
| `turntable.glb` | 회전 진열대 | 이 저장소 자체 모델링 (`scripts/build-everyday-glb.mjs`) | Shell, Inside 노드 분리 |

- 규격: 단위 mm, Y-up, 바닥 Y = 0, 바닥 가운데가 원점입니다.
- 자체 모델링 3종은 겉껍데기(Shell)와 내부 전기 부품(Inside: 건전지, 스위치, 부저, 모터, LED, 빨강과 검정 전선)을 따로 묶었습니다.
  Shell의 각 조각에는 분해도에서 떨어질 방향이 `extras.explode`로 들어 있습니다.
- 다시 만들려면 `voltaic-website` 폴더에서 `node scripts/build-everyday-glb.mjs`를 실행합니다.
