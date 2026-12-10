# 2026-12-10 Firefox·WebKit 프로젝트 추가 + WebKit에서 API 목킹이 안 걸리던 문제

## 왜

- 지금까지 브라우저는 `chromium`과 `Edge` 두 개였는데, `Edge` 프로젝트는 `devices['Desktop Edge']`만 쓰고 `channel: 'msedge'`가 없다.
  → 실제 Edge가 아니라 **Playwright 내장 Chromium에 Edge UA만 붙인 것**이라, 엔진 기준으로는 Chromium 하나만 검사하고 있었다.
- Chromium 밖의 엔진(Gecko, Safari 엔진)에서 같은 regression이 도는지 확인하려고 Firefox·WebKit 추가.

## 무엇을 바꿨나

| 파일 | 변경 |
|---|---|
| `playwright.config.ts` | `firefox`(Desktop Firefox), `webkit`(Desktop Safari) 프로젝트 추가. 로그인 필요 테스트는 chromium-auth만 그대로 |
| `package.json` | `test:ui:all` = chromium + Edge + firefox + webkit, `test:firefox`, `test:webkit` 추가 |
| `.github/workflows/playwright-test.yaml` | 브라우저 설치 `chromium firefox webkit`, PR 실행을 4개 프로젝트로. main/스케줄은 chromium 그대로 |
| `src/tests/ui/ui_cart_payment_mock.spec.ts` | `test.use({ serviceWorkers: 'block' })` (아래 원인) |
| README·README.en·test-strategy | 브라우저 목록·명령어 갱신 |

## 첫 실행에서 나온 것 — WebKit에서만 API 목킹이 안 걸림

Firefox·WebKit regression 첫 실행: **62 통과 / 2 실패**. Firefox는 전부 통과, 실패 2건은 둘 다 WebKit의 `ui_cart_payment_mock`.

- 증상: `page.route('**/external-cart/v1/payment/calculate')`로 12,345원을 넣었는데 화면에 실제 금액(6,470원)이 표시됨.
- 확인 순서 (임시 테스트로 측정, 끝난 뒤 삭제):
  1. 요청은 나감(`page.on('request')`에 잡힘) — 그런데 route 처리기 호출 0회. `**/*`·정규식·`context.route` 전부 0회. Chromium·Firefox는 1회.
  2. 빈 페이지에서 바로 `/main`을 열 때는 WebKit도 api.kurly.com 요청을 전부 가로챔 → 다른 도메인이라서가 아님.
  3. route를 첫 이동 전에 미리 등록해도 상품 담기 후 장바구니 요청은 0회 → 등록 시점 문제도 아님.
  4. kurly.com이 Service Worker를 등록함(`https://www.kurly.com/` scope). `serviceWorkers: 'block'`이면 WebKit도 1회 → **원인 = WebKit에서는 사이트의 Service Worker가 요청을 먼저 받아서 Playwright route를 거치지 않음.** (Playwright 문서: SW가 가로챈 요청은 route에 안 걸림. Chromium·Firefox에서는 이 사이트에서 걸렸음)
- 수정: 목킹이 필요한 이 파일만 SW 차단. 다른 테스트는 실사이트 그대로(SW 포함) 둔다.
- 같이 드러난 것: 같은 파일의 `test.fail` 테스트(무료배송 표기 불일치 = 알려진 사이트 결함)는 WebKit에서 "통과"로 나왔지만, 목킹이 안 걸린 채 **다른 이유로 실패해서 통과한 것**이었다. `test.fail`은 실패 이유를 보지 않는다 — 수정 후에는 목킹이 걸린 상태로 실패한다.

## 검증 (로컬, Windows)

| 대상 | 결과 |
|---|---|
| 수정 전 firefox + webkit regression | 62 통과 / 2 실패(WebKit 목킹 2건) |
| 수정 후 `ui_cart_payment_mock` × chromium·Edge·firefox·webkit | 12/12 |
| 수정 후 webkit regression 전체 | 32/32 |
| `npm run typecheck` | 통과 (src 41개 파일 검사 확인) |

## CI 첫 실행 (PR #7, run 48432798093) — 로컬에서 안 보이던 실패 1건

결과: 통과 114 / known issue 12(의도한 `test.fail`) / flaky 1 / **실패 1** → job 실패.

- 실패: `ui_search`(상품 검색 smoke) — Firefox 2회 모두 `page.goto: NS_BINDING_ABORTED`, WebKit 1회 실패 후 재시도 통과(flaky).
- WebKit 오류 문구가 원인을 그대로 보여 줌: `/main` 이동이 `/search?sword=바나나&page=1` 이동에 끊김.
  검색 결과 화면은 뜬 뒤 URL을 `&page=1`로 한 번 더 바꾸는데, 테스트는 `/search`가 보이자마자 다음 검색어 반복으로 넘어가 `goto('/main')`이 그 이동과 겹침.
  Chromium은 겹쳐도 통과, Firefox·WebKit은 이동을 끊음. 로컬(빠른 환경)에서는 겹치지 않아 안 보였음.
- 수정: 검색어 3개 반복 → **검색어마다 별도 테스트**(새 페이지). 한 검색어가 실패해도 나머지 결과가 가려지지 않는 장점도 있음. regression 테스트 수는 프로젝트당 +2.
- 검증: `ui_search` × 4브라우저 × `--repeat-each=3` = 36/36.
- 수정 후 CI(6ae67cc): **통과 124 / known issue 12 / flaky 0 / 실패 0**, 12.8분 (chromium·Edge·firefox·webkit).

## 남은 일

- 진짜 Edge가 필요하면 `channel: 'msedge'` — CI 러너에 Edge 설치가 필요해서 이번엔 하지 않음. 지금 `Edge` 프로젝트는 "Chromium + Edge UA"로 이해해야 함.
- CI 시간 증가: PR에서 프로젝트 2개 → 4개.
