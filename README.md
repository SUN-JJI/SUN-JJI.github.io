# [MAS Leaderboard](https://masleaderboard.github.io/)

2026 로봇 해커톤의 과제 정보와 팀별 순위를 제공하는 웹사이트입니다.

## 주요 기능

- 시나리오·태스크별 리더보드 및 세부 평가 결과 확인
- 공개 과제 데이터와 태스크별 README 다운로드
- 결과 엑셀 미리보기 및 JSON 변환
- GitHub Pull Request를 통한 결과물 제출 안내
- 공개 결과 데이터 자동 새로고침

## 기술 스택

- Vue 3, TypeScript, Vite
- Pinia, Vue Router
- Tailwind CSS
- SheetJS

## 로컬에서 실행하기

Node.js와 npm이 설치되어 있어야 합니다.

```bash
cd frontend
npm install
npm run dev
```

개발 서버는 기본적으로 `http://localhost:4173`에서 실행됩니다.

## 주요 명령어

```bash
npm run dev               # 개발 서버 실행
npm run typecheck         # TypeScript 타입 검사
npm run test:auto-refresh # 자동 새로고침 테스트
npm run build             # 프로덕션 빌드
npm run preview           # 빌드 결과 미리보기
npm run format            # 코드 포맷팅
```

## 데이터 관리

사이트에 표시되는 콘텐츠는 `frontend/public/data`에서 관리합니다.

- `tasks.json`: 시나리오, 태스크, 리더보드 열과 기준값
- `results.json`: 팀별 평가 결과와 순위 데이터
- `readmes/`: 태스크별 안내 문서
- `templates/results.xlsx`: 결과 입력용 엑셀 템플릿

데이터 파일을 수정한 뒤에는 아래 명령으로 빌드가 정상적으로 완료되는지 확인해 주세요.

```bash
cd frontend
npm run build
```

## 환경 변수

필요한 경우 `frontend/.env`에 다음 값을 설정할 수 있습니다.

```env
VITE_BASE_PATH=/
VITE_GITHUB_RELEASE_REPOSITORY=owner/repository
VITE_GITHUB_RELEASE_TAG=latest
VITE_GITHUB_SUBMISSION_REPOSITORY=owner/repository
VITE_GITHUB_UPLOAD=https://github.com/owner/repository/...
```

## 라이선스

이 프로젝트는 [MIT License](LICENSE)를 따릅니다.
