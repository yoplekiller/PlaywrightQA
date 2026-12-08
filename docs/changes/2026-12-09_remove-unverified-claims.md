# 2026-12-09 근거 없는 수치·가상 사례 삭제

이력서 링크 전 공개 저장소 점검에서, 실제 측정 기록이 없는 내용이 남아 있는 것을 발견해 삭제했다.

| 위치 | 내용 | 조치 |
|---|---|---|
| README.en.md | "42.8% build time reduction" | 줄 삭제 |
| docs/CI_CD_IMPROVEMENTS.md, CI_CD_IMPROVEMENTS_APPLIED.md | "~14분 → ~8분 (42.8% ↓)", 설치 50%·80%, 실행 40% 단축 등. 전부 `~` 추정치이고 측정 로그 없음 | 파일 삭제 (실제 변경 내용은 워크플로 파일에 그대로 있음) |
| docs/WORK_LOG.md | 같은 수치 표와 "효과: N% 단축" | 수치 삭제, "측정 기록 없음"으로 표기 |
| docs/실무-vs-포트폴리오.md | "실제 사례: 대기업 QA 팀 — CI 4배, 성공률 95→99%, 유지보수 70% 감소" 등 출처 없는 가상 사례 | 파일 삭제 + address-search-guide.md의 링크 제거 |

참고: 12-08 기준 Playwright Tests CI 실측 소요는 약 3분 (GitHub Actions 실행 기록).
11-19 test-strategy.md 허위 수치 폐기와 같은 종류의 정리다.

## 2차 정리 (같은 날): 안 쓰는 파일 지우기

| 지운 것 | 이유 |
|---|---|
| `docs/README_HOW_TO_USE.md`, `README_QUESTIONS.md`, `README_TEMPLATE.md` | README 쓰는 법 안내문. 이 프로젝트 내용이 아님 |
| `docs/REFACTORING_GUIDE.md`, `TODO_POM_REFACTOR.md`, `ADDRESS_REFACTORING_GUIDE.md`, `API_CLIENT_MIGRATION.md`, `todo-random-product-selection.md`, `POM_CART_VERIFICATION_GUIDE.md` | 1월에 쓴 작업 계획·할 일 문서. 이미 끝났거나 지금 코드와 다름 |
| `docs/API_활용_가이드.md` | 일반적인 사용법 설명. 이 저장소에서 한 일이 아님 |
| `docs/CHANGELOG.md` | 1월 기록이고, 지금은 쓰지 않는 Allure 기준으로 쓰여 있음 |
| `src/utils/excel_loader.ts`, `src/tests/data/test_case.xlsx`, `exceljs` 패키지 | 어떤 테스트도 쓰지 않던 코드 |
| `tree.txt`(빈 파일), `tsconfig.tsbuildinfo`(빌드할 때 생기는 파일) | 필요 없음 |

확인: `tsc --noEmit` 통과(검사 파일 41개), `playwright test --list` 73개 테스트 정상 인식.
README(한/영)의 Excel 설명을 빼고, 영문 README에 "CI를 믿어도 되는가" 표를 쉬운 말로 추가.
