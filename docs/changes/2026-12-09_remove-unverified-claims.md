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
