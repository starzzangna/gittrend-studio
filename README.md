# GitTrend Studio

[주간 트렌드 열기](https://starzzangna.github.io/gittrend-studio/) · [두 도구 비교 예시](https://starzzangna.github.io/gittrend-studio/?week=2026-12-14&v=691b0aceb439ce17&base=84223509e52c7145&pick=mksglu%2Fcontext-mode%2CRinDig%2Ficm-architect&compare=1) · [수집과 배포 실행 기록](https://github.com/starzzangna/gittrend-studio/actions/workflows/weekly.yml)

**기술 글** · [공유한 비교표가 다음 주에도 같으려면 URL에 무엇을 남겨야 할까?](https://starzzangna.github.io/starzzangna/gittrend-studio/)

GitHub 주간 인기 목록에서 개발 도구를 찾고, 설치 조건과 문서 근거를 확인한 뒤 같은 비교표를 팀에 공유할 수 있는 프론트엔드 개인 프로젝트입니다. React, TypeScript, Vite와 Node.js로 구현했습니다.

![GitTrend Studio의 주간 비교와 목록](docs/desktop.png)

## 사용 흐름

1. 2026년 12월 14일 주차의 **연속 등장**을 선택하고 `stablyai/orca`를 열어 보세요. 순위는 6위에서 8위로 내려갔지만 주간 획득 스타는 15,240개에서 19,830개로 늘었습니다. 목록 순위와 스타 순으로 정렬한 결과가 다른 사례입니다.
2. **전체**에서 용도를 **에이전트 도구**로 좁히고 `mksglu/context-mode`와 `RinDig/icm-architect`를 선택하세요. 결과를 로컬에 색인하는 도구와 작업 폴더를 설계하는 스킬의 차이를 확인할 수 있습니다.
3. **비교하기**에서 입력·출력, 설치·실행 조건, 주의점을 비교하세요. 원문을 펼치면 수집 당시 문구와 문서 위치를 확인할 수 있습니다. GitHub 링크는 현재 브랜치의 파일을 열기 때문에 원문의 줄 위치는 달라질 수 있습니다.
4. **링크 공유**로 주소를 복사하면 주차와 비교 버전, 검색·필터·정렬, 후보와 열린 화면이 복원됩니다. 클립보드 접근이 제한되면 직접 복사할 입력란이 열립니다. 주소에 검색어가 들어가므로 민감한 정보는 입력하지 마세요.

[비교 화면](docs/compare.png) · [모바일 목록](docs/mobile.png) · [모바일 비교](docs/mobile-compare.png) · [아키텍처와 설계 결정](docs/architecture.md) · [검증 기록](docs/verification.md)

## 로컬 실행

Node.js 24.2 이상과 pnpm 11.25.0을 사용합니다. 별도 환경 변수, 로그인, 유료 API 키가 필요하지 않습니다. 저장된 주간 기록으로 바로 실행할 수 있습니다. **AI 분석은 비활성 상태이며 모델을 호출하는 코드가 없습니다.**

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[개발 서버](http://127.0.0.1:4195/)에서 사용합니다. 빌드한 앱은 `pnpm build` 후 `pnpm preview`로 [로컬 미리보기](http://127.0.0.1:4196/)에서 확인할 수 있습니다. 로컬 주소는 같은 컴퓨터에서만 열립니다. 팀에 공유할 때는 위의 공개 데모에서 링크를 복사하세요.

## 코드에서 살펴볼 부분

| 개발 문제 | 설계와 검증 |
| --- | --- |
| 저널이 최신 주간 보고서만 제공해 과거 비교가 사라집니다. | [수집기](scripts/sync.ts)와 [스냅샷 저장](scripts/archive.ts)을 분리했습니다. 내용 해시로 파일을 재사용하고 이전 버전도 조회할 수 있습니다. |
| 중간 주차 누락, 필터링, 서로 다른 순위 범위가 진입과 이탈 판정을 왜곡합니다. | [비교 함수](shared/model.ts)에서 연속 두 주의 원본 상위 10개를 먼저 대조합니다. 진입은 직전 목록에 없었다는 의미입니다. |
| 화면 상태가 새로고침과 뒤로 가기에서 사라집니다. | [주소 상태](src/state.ts)에 선택을 기록하고 [화면](src/main.tsx)에서 요청 취소와 버전 대조로 지연 응답을 무시합니다. 검색 중에도 후보가 유지되며 다른 주차를 고르면 초기화됩니다. |
| 같은 용도여도 도입 조건이 다르고 일부 문서에는 근거가 없습니다. | [정규화](scripts/normalize.ts)에서 공식 문서와 발췌를 연결합니다. [비교 화면](src/project.tsx)은 데스크톱에서는 항목별 표, 작은 화면에서는 후보별 세로 보기로 표시합니다. |

## 데이터 갱신

- [GitHub Trend Journal](https://starzzangna.github.io/github-trend-journal/)이 공개한 [보고서](https://starzzangna.github.io/github-trend-journal/reports.json)의 주간 항목을 읽습니다. Journal의 코드와 발행 작업은 변경하지 않습니다.
- `pnpm run sync`는 한국 시간 기준 이번 주 자료를 읽습니다. `pnpm run backfill`은 [저널 저장소](https://github.com/starzzangna/github-trend-journal)의 고정 커밋 5개로 11월 9일~12월 7일 기록을 복구합니다. 두 명령은 인터넷 연결이 필요합니다. `--from-cache`는 별도로 보관한 원본이 있을 때만 사용합니다.
- [주간 수집 워크플로](.github/workflows/weekly.yml)는 수요일 11시 15분 한국 시간에 실행하도록 구성했습니다. 예약 실행과 수동 실행 시 갱신 내용을 main에 저장하고 같은 워크플로에서 린트, 테스트, 타입 검사와 빌드를 거쳐 GitHub Pages에 배포합니다. 원본 수집 실패나 빈 목록은 이전 정상 기록과 함께 화면에 표시하고 실행 결과를 실패로 알립니다. 코드만 변경한 경우 수집을 건너뜁니다.
- 이전 기록은 공개 커밋에서 복원했습니다. 실제 예약 작업이 같은 시각에 매주 수집한 기록과 구분합니다. 발행 시각, 원본 수집 시각, Studio가 읽은 시각은 화면 하단에서 확인할 수 있습니다.
- [편집 규칙](scripts/notes.ts)은 저장소 소개가 일치하면 용도와 한국어 설명을, 문서 발췌도 일치하면 해당 조건을 보완합니다. 일부 과거 자료에는 원문 소개가 표시됩니다. 근거가 없으면 미확인으로 표시하며 분석 품질 등급은 Journal 판정을 유지합니다.

## 검증

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm e2e
pnpm run measure
```

브라우저 테스트는 설치된 Chrome으로 빌드 결과를 엽니다. 다른 Playwright 브라우저 채널은 선택 환경 변수 `BROWSER_CHANNEL`로 지정할 수 있습니다. 로컬 실행 시 `docs`에 화면 캡처 4개가 갱신됩니다. `STUDIO_TARGET`을 `pages`로 설정하면 공개 데모를 검증하고 캡처는 `test-results`에 저장합니다. 테스트용 가상 자료와 통신 오류는 자동 검증에서만 사용합니다.
