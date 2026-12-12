# 생활 사물 3D 모델 출처

VR 회로 실습에서 쓸 생활 사물 외형 모델 3종의 출처입니다. 공개 저장소에서 내려받아 변환한 파일과,
이 저장소에서 직접 모델링한 파일을 구분해 적었습니다.

| 파일 | 사물 | 출처 | 저작자 | 라이선스 |
|---|---|---|---|---|
| `flashlight.glb` | 휴대용 손전등 | [Bingus1235/Flashlight-3d](https://github.com/Bingus1235/Flashlight-3d) | Bingus1235 | CC0-1.0 |
| `doorbell.glb` | 초인종 / 부저 버튼 | 자체 모델링 (`scripts/build_everyday_glb.py`) | 이 저장소 | 자체 제작 |
| `handFan.glb` | 휴대용 미니 선풍기 | 자체 모델링 (`scripts/build_everyday_glb.py`) | 이 저장소 | 자체 제작 |

- 외부에서 받은 손전등 모델의 원제작물: [Sketchfab "Flashlight"](https://sketchfab.com/3d-models/flashlight-42e1adb5200a47fe9969ec81d95f53f9) (CC0-1.0). 원문은 `licenses/CC0-1.0.txt`에 있습니다.
- 초인종·손풍기는 출력용 STL을 합치는 대신 화면에 보이는 완성품 형태로 직접 모델링했습니다. 생성 스크립트가
  저장소에 있으니(`scripts/build_everyday_glb.py`) 수치를 고쳐 다시 뽑을 수 있습니다. 외부 라이선스가 붙지 않습니다.
- 원본 커밋 해시와 변환 내역은 `source.json`에 정리했습니다.
