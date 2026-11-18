# 2026-11-19 테스트 전략 문서 재작성 (AI 생성 허위 내용 폐기)

## 무엇을 / 왜

`docs/test-strategy.md`(2026-01-11)를 레포와 대조해 보니 실제로 없는 테스트·도구·수치가 들어 있었습니다. 공개 레포에 노출된 상태였습니다.

| 이전 문서의 주장 | 확인 방법 | 결과 |
|---|---|---|
| Jest/Istanbul 커버리지 75% | `package.json` 검색 | 없음 |
| 주소 저장 API 테스트, `test:api` | `src/`, `package.json`, `.github/` 검색 | 없음 |
| Allure, shard 2개 | 워크플로우, `playwright.config.ts` | HTML·JSON 리포트, workers 2 |
| DB 타임아웃 → Connection Pool 증설 | 대상이 외부 운영 사이트 | 일어날 수 없는 사례 |

## 결정

부분 수정이 아니라 **폐기 후 재작성**. 수치 하나가 허위면 나머지 내용도 믿기 어려워지기 때문입니다.
새 문서는 레포에서 확인되는 것만 씁니다: 블랙박스 제약, 리스크 기준 우선순위와 뺀 범위, 결과 분류 기준, 대기 원칙, 실행 구성, 11-01 실측 수치. 폐기 이유는 새 문서 맨 아래에 남겼습니다.

## 검증

- 새 문서의 테스트 이름·태그·CI 트리거·설정값을 `src/tests/ui`, `.github/workflows/*.yaml`, `playwright.config.ts`, `package.json`과 하나씩 대조
- "고정 대기 미사용" 주장: `grep waitForTimeout src` 결과 주석 1줄뿐
- 코드 변경 없음 (문서만)
