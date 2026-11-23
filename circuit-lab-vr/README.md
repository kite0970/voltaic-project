# Circuit Lab VR · VOLT SPACE

React, Three.js, React Three Fiber, WebXR 기반의 독립형 전기회로 학습 프로젝트입니다. 저장소 루트의 기존 Next.js 웹사이트와 별도로 실행하며 로그인·DB·API에 의존하지 않습니다.

공유 사이트: https://volt-space-lab.ejkim1050.chatgpt.site

## 실행

Node.js 22 이상과 pnpm 10.24.0을 사용합니다.

```sh
cd circuit-lab-vr
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

브라우저에서 개발 서버가 안내하는 주소를 엽니다.

```sh
corepack pnpm test
corepack pnpm build
```

빌드 결과는 `dist/`입니다. VR/MR 실행에는 HTTPS와 WebXR을 지원하는 헤드셋 브라우저가 필요합니다. 일반 PC 브라우저에서도 회로를 만들고 실습할 수 있습니다.

## 현재 기능

- 기존 기본 부품 10종과 제공 GLB 모델 38종을 오른쪽 공간 위젯의 7개 분류로 제공
- 두 번 클릭해 부품 꺼내기, 이동·회전, 단자 클릭/드래그 전선 연결
- 고정 태블릿: 한 번 클릭해 확대, 내부 버튼 조작, 닫으면 원래 자리로 복귀
- 기초 실습 5종 및 구현된 제품 실습의 부품 수집·설정·배선·작동 검증
- 실제 DC 회로 계산에 연동한 점등, 전류 시각화, 측정, 위험 피드백
- PC 입력과 XR 입력 분리, 컨트롤러 이동·단계 회전·레이 선택 구조

전기 모델이 없는 부품은 외형 전용 상태를 표시합니다. 정격은 명시된 교육용 모델을 따르며 실제 제품 사양을 보증하지 않습니다. 온도는 시뮬레이션 추정값입니다.

## 검증

126개 자동 검사를 통과했습니다. PC에서 배터리·전구 실습의 수집, 설정 수정, 직접 드래그 배선, 점등과 전자 초인종의 GLB 스위치 조작을 확인했습니다. 실제 헤드셋에서의 조작감·성능 검증은 별도로 필요합니다.

## 문서

- [기초 실습과 최근 변경](BASIC_PRACTICES.md)
- [실생활 예제 라이브러리](LIBRARY.md)
- [GLB 부품 모델과 지원 범위](GLB_MODELS.md)
- [PC / VR 입력 구조](XR_INPUT.md)
- [실험실과 계측](LAB.md)

`.openai/hosting.json`은 기존 공유 사이트의 배포 설정입니다. GitHub 업로드만으로 기존 사이트를 자동 배포하거나 루트 웹사이트와 연결하지 않습니다.
