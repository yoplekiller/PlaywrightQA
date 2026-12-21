# 2026-12-21 브라우저별 실행 증적 자동 수집 + Edge 실제 브라우저로 + 사이트 개편 로케이터 수정

## 왜

- 수동 QA에서는 테스트 결과마다 증적(스크린샷)을 남기는데, 자동화 실행은 실패할 때만 스크린샷이 남았다.
  → 브라우저별로 "무엇을 실행했고 어떤 화면에서 끝났는지"를 자동으로 쌓고, 파일명을 테스트 스크립트·테스트 이름으로 붙인다.
- `Edge` 프로젝트는 `channel` 없이 `devices['Desktop Edge']`만 써서, 실제로는 **Playwright 내장 Chromium에 Edge 화면 설정만 입힌 것**이었다(12-10 기록에서 이미 알았지만 그대로 둠). 증적에 "Edge"라고 적으려면 실제 Edge여야 한다.
- 매일 도는 CI가 12-14부터 계속 실패(12-14는 다른 원인 1건). 12-21 CI 로그 기준 마켓컬리 헤더(검색창·검색 버튼·배송지 버튼·주소 툴팁)와 검색 결과 페이지네이션이 바뀌어 검색을 쓰는 테스트가 막혀 있었다. 언제 바뀌었는지는 정확히 모름.

## 무엇을 바꿨나

| 파일 | 변경 |
|---|---|
| `src/tests/reporters/EvidenceReporter.ts` (새 파일) | 테스트가 끝날 때 Playwright 첨부 스크린샷을(사용자 결정: 증적은 스크린샷만, 실패 영상·trace는 기존 test-results·HTML 리포트) `evidence/<실행시각>/<브라우저>/<스크립트명>/<테스트명>_<결과>.png`로 복사, 목록 `index.csv`(BOM, 엑셀용). 파일명의 윈도우 금지문자·태그(`@regression`) 제거, 재시도는 `_retry1` |
| `playwright.config.ts` | `QA_EVIDENCE=1`이면 위 리포터 추가 + `screenshot: 'on'`(평소엔 실패 시에만). `Edge` 프로젝트에 `channel: 'msedge'` |
| `scripts/run-evidence.cjs`, `package.json` | `npm run test:evidence` — 환경변수를 켜고 4개 브라우저 실행(Windows·Linux 공통, cross-env 추가 안 함) |
| `.github/workflows/playwright-test.yaml` | 테스트 단계에 `QA_EVIDENCE: '1'`, Artifact `ui-playwright-evidence`(30일), 브라우저 설치에 `msedge` |
| `src/pages/MainPage.ts`, `ui_responsive.spec.ts`, `ui_visual_regression.spec.ts` | 검색창 `textbox "검색어를 입력해주세요"` → `searchbox "검색"`, 검색 버튼 `/검색|submit/` → 정확히 `"검색하기"`(사이트에 "검색어 지우기" 버튼이 생겨 2개가 걸림) |
| `src/pages/MainPage.ts` (주소) | 배송지 버튼 = '이름 없는 버튼 중 2번째'(이제 '검색하기'를 잡음) → `button[aria-label="배송지 설정"]`(접근성 이름에 툴팁 문구가 합쳐져 속성으로 찾음), 툴팁 버튼 `주소 검색` → `주소` |
| `src/pages/SearchPage.ts` | 페이지네이션 `<a>`+아이콘 alt → navigation "페이지 이동" 안 버튼(처음/이전 페이지/N 페이지/다음 페이지/마지막) |
| `.gitignore`, `README.md` | `evidence/` 제외, 증적 절·명령 추가, Edge·WebKit 표기 정정 |

## 검증 (로컬, Windows)

| 대상 | 결과 |
|---|---|
| 수정 전 `ui_blank_search`·`ui_sort_button` × 4브라우저 | 8/8 실패 — 검색창 대기 시간 초과(증적 모드 끈 상태에서도 같은 실패 → 증적 기능과 무관) |
| 검색창만 수정 | 8/8 실패 — 검색 버튼 strict mode(`검색어 지우기`·`검색하기` 2개) |
| 검색 버튼까지 수정 | **8/8 통과**, 증적 8건 저장, `index.csv` 8행 |
| Edge 확인 | channel 없음 = Chromium 147(UA에 `Edg` 없음) → `msedge` = Edge 159(`Edg/159`) |
| `npm run typecheck` | 통과 |
| chromium regression 전체(검색창만 고친 뒤) | 29 통과(known 3 포함) / 실패 5 = 페이지네이션 4 + 주소 검색 1 |
| 페이지네이션 수정 후 chromium | 4/4 |
| 주소 수정 후 chromium ×2회 | 2/2 |
| **최종: `npm run test:evidence` (4브라우저 regression)** | 136건: 통과 119 · known issue 12(브라우저마다 반응형 2·무료배송 표기 1, 원래 있던 것) · **실패 5** · 11.3분. 증적 134건 저장(138 png; 이 실행 때는 실패 영상·trace도 복사했으나 이후 스크린샷만으로 변경), `index.csv` 136행 |

## 남은 것

- **최종 실행 실패 5건은 전부 Firefox·WebKit**(Chromium·Edge는 known 외 전부 통과): firefox 페이지 번호 클릭 1·정렬 버튼 시간초과 1, webkit 정렬 버튼 시간초과 1·API 하이브리드 2. 12-10엔 두 엔진 모두 통과했음 → 사이트 개편 후 엔진별 차이인지 간헐인지 아직 안 봄(실패 영상·trace는 test-results·HTML 리포트).
- Firefox·WebKit에서 `API 응답 실패 시 서버 오류 안내 모달` 테스트는 통과했는데 끝 스크린샷이 첨부되지 않음(증적 없음 2건) — 원인 미확인.
- CI 러너(ubuntu-24.04)에서 `msedge` 설치·실행은 PR CI로 확인 필요.
- CI의 실행 시각 폴더는 러너 시각(UTC).
