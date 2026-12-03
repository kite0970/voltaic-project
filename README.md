# voltaic-project

## Volume. 1 (`vol.1`) 디자인 시스템 (`design-system` 브랜치)

- **[테스트 페이지 바로 열기 (Volume. 1 인터랙티브 쇼케이스)](https://raw.githack.com/kite0970/voltaic-project/design-system/volume1-design-system/index.html)**
  위 링크를 클릭하시면 별도 설치 없이 브라우저에서 Volume. 1 디자인 시스템 테스트 페이지(실시간 DC LED 회로판, 모노톤 및 Warm Lemon 팔레트, KIMM 및 Elice WOFF2 서체, L0~L4 그룹핑, 흑백 접근성 점검 포함)를 바로 확인하실 수 있습니다.
- **소스 및 문서**
  - 테스트 페이지 진입 파일: [`volume1-design-system/index.html`](volume1-design-system/index.html)
  - 디자인 토큰 및 스타일: [`tokens.css`](volume1-design-system/tokens.css), [`styles.css`](volume1-design-system/styles.css), [`app.js`](volume1-design-system/app.js)
  - 디자인 시스템 기획서: [`DESIGN_SYSTEM_PLAN.md`](volume1-design-system/docs/DESIGN_SYSTEM_PLAN.md)
  - 개체간 그룹핑 규칙 명세: [`GROUPING_RULES.md`](volume1-design-system/docs/GROUPING_RULES.md)
  - 색상 시스템 차트: [`volume1_color_chart.png`](volume1-design-system/docs/volume1_color_chart.png)
- **로컬 환경 실행 방법**: 저장소 루트에서 아래 명령을 실행한 뒤 `http://localhost:8080`으로 접속하십시오.
  ```bash
  python3 -m http.server 8080 --directory volume1-design-system
  ```

## VOLTAIC 웹사이트

- **[웹사이트 열기 (site/VOLTAIC.html)](site/VOLTAIC.html)**
  링크에 들어가서 오른쪽 위 다운로드 버튼(Download raw file)으로 받은 뒤 더블클릭하면 브라우저에서 바로 열립니다. 설치·로그인·인터넷 연결이 필요 없어요.
- 진행 상황(배운 수업, 점수)은 컴퓨터·브라우저마다 따로 저장됩니다.
- 웹사이트 소스는 루트 Next.js 프로젝트(`src/`)이고, 회로도·도면 참고 자료는 [`circuit-diagram`](../../tree/circuit-diagram) 브랜치에 있습니다.

## Circuit Lab VR

최신 독립형 VR/MR 전기회로 실험실은 [`circuit-lab-vr/`](circuit-lab-vr/)에 있습니다.

- 기존 루트 Next.js 프로젝트는 그대로 유지합니다.
- VR 프로젝트 실행: `cd circuit-lab-vr` 후 해당 폴더의 [실행 안내](circuit-lab-vr/README.md)를 확인하세요.
- [공유 사이트 열기](https://volt-space-lab.ejkim1050.chatgpt.site)
