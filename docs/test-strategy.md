# 테스트 전략

> 대상: 마켓컬리 운영 사이트(`https://www.kurly.com`). 소스코드·DB·테스트 계정 발급 권한이 없는 **블랙박스 외부 사이트**.
> 이 문서는 이 레포에 실제로 있는 테스트·설정만 기준으로 씁니다. (2026-11-19 재작성 — 이전 버전을 폐기한 이유는 맨 아래)

---

## 1. 전제와 제약

| 제약 | 전략에 미친 영향 |
|---|---|
| 운영 사이트라 코드·DB 접근 불가 | 단위 테스트·코드 커버리지는 측정 대상이 아님. 화면(UI)과 브라우저가 받는 API 응답만 검증 |
| 실제 주문·결제 불가 | 결제 금액 로직은 `payment/calculate` API를 `page.route()`로 목킹해서 화면 바인딩만 검증 |
| 사이트가 예고 없이 바뀜 (배너, 가격, 프로모션) | 텍스트·가격 표시값 대신 상품 번호(`/goods/{no}`)나 API 데이터로 비교. 시각 비교는 잘 안 바뀌는 헤더만 |
| 실사이트에 이미 있는 결함 | 매일 빨간불이 되지 않도록 known issue로 분리 (3장) |

## 2. 무엇을 우선 테스트하나 (리스크 기준)

돈·주문과 직접 연결되는 흐름을 먼저, 그다음 사용자가 가장 자주 쓰는 탐색 흐름 순서로 골랐습니다.

| 우선순위 | 영역 | 이유 | 테스트 |
|---|---|---|---|
| 1 | 장바구니 담기·수량 | 주문 금액에 바로 영향 | `ui_goods_cart`, `ui_cart_quantity`, `ui_goods_duplicate`, `ui_boundary_values`(최소 수량 1) |
| 1 | 결제 금액 표시 | 금액 오표기는 금전 문제 | `ui_cart_payment_mock` (API 목킹: 정상 바인딩 / 서버 오류 / 무료배송 표기 일관성) |
| 1 | 비회원 결제 차단, 로그인 실패 | 권한 경계 | `ui_guest_checkout_requires_login`, `ui_login_failed` |
| 2 | 검색·정렬·페이지네이션 | 핵심 탐색 경로 | `ui_search`, `ui_sort_*`, `ui_pagination`, `ui_no_search_result`, `ui_blank_search`, `ui_api_hybrid` |
| 3 | 접근성, 반응형, 헤더 시각 회귀 | 사용성·회귀 감지 | `ui_accessibility`, `ui_responsive`, `ui_visual_regression` |

### 범위에서 뺀 것과 이유

| 뺀 것 | 이유 |
|---|---|
| 실제 주문·결제 완료 | 운영 사이트에 실주문이 생김. 금액 표시는 목킹으로 대체 |
| 주소 검색 전체 플로우 (우편번호 iframe 안 입력·선택·저장) | 외부 서비스(우편번호 iframe) 의존이라 불안정. **팝업이 열리고 배송지 URL로 가는지까지만** 검증 (`ui_address_search`) |
| 페이지 전체 스크린샷 비교 | 배너 회전·가격 변동으로 매번 diff 발생 → 신뢰할 수 없는 테스트. 헤더(GNB) 영역만 비교 |
| 로그인 필요 테스트의 CI 실행 | 실계정 세션이 필요해 CI에서는 skip, 로컬에서 `npm run test:auth`로 실행 |

## 3. 판정 기준: 통과 / flaky / known issue / 실패

결과를 "다음에 무엇을 해야 하나" 기준으로 나눕니다 (`src/tests/reporters/classify.ts`).

| 분류 | 조건 | 할 일 |
|---|---|---|
| ✅ 통과 | 첫 시도 통과 | 없음 |
| 🔁 flaky | 첫 시도 실패, 재시도 통과 (CI retries 1) | 안정화 대상 |
| 📌 known issue | `test.fail()`로 표시한 실사이트 결함이 예상대로 실패 | 없음 (사이트 수정 대기) |
| ❌ 실패 | 새 회귀 또는 테스트 코드 결함. **known issue가 예상과 달리 통과한 경우도 포함** | 확인 필요. 후자는 `test.fail()` 제거 |

현재 known issue (실사이트 결함):
- 반응형: mobile·tablet 폭에서 가로 스크롤 발생 (2026-09-13 확인)
- 무료배송 표기: 결제금액 패널은 "0원", 상품 요약 줄은 "무료"로 서로 다름

**접근성은 `test.fail()`을 쓰지 않음.** `test.fail()`은 실패 이유를 가리지 않아서 페이지 로드 실패까지 "예상된 실패"로 묻힙니다. 그래서 2026-11-01 실측 위반(button-name, image-alt, color-contrast, link-name)을 기준선으로 두고, **기준선에 없는 새 critical/serious 위반만** 실패시킵니다. 검사 규칙 수가 20개 이하면(빈 화면 검사) 실패합니다.

## 4. 대기·안정화 원칙

- 고정 대기(`waitForTimeout`)는 쓰지 않음. 조건 기반 대기만 사용
- 장바구니 담기 성공은 토스트가 아니라 **담기 API 응답**(`status 200` + `success: true`)으로 판정. `waitForResponse`는 클릭 **전에** 등록
- 여러 동작을 묶어 재시도해야 할 때(hover → 툴팁 확인)는 `expect().toPass()`
- 로케이터는 접근성 이름·상품 번호처럼 표시 문구가 바뀌어도 흔들리지 않는 것 우선

## 5. 실행 구성

| 언제 | 무엇을 | 브라우저 |
|---|---|---|
| PR | `@regression` (`npm run test:ui:all`) | Chromium + Edge + Firefox + WebKit |
| main push, 매일 1회 스케줄, 수동 | `@regression` (`npm run test:ci`, workers 2) | Chromium |
| 매주 월요일, 수동 | `@visual` 헤더 시각 회귀 (별도 워크플로우) | Chromium |
| 로컬 | `@smoke`, `@auth` | Chromium |

- CI 설정: `retries 1`, `trace: on-first-retry`, 실패 시 스크린샷. trace·스크린샷·분류표는 Artifact로 업로드
- 시각 회귀는 메인 워크플로우와 분리. 디자인 변경으로 깨져도 회귀 배지에 영향이 없도록
- 시각 회귀 기준 이미지는 CI와 같은 Linux 환경(Dockerfile)에서 생성. Windows에서 만들면 폰트 렌더링 차이로 CI에서 항상 실패
- 같은 실행 결과(`results.json`)로 AutoTC `release_report.py`가 Go / Caution / No-Go 배포 판단을 Slack에 보냄

## 6. 측정 결과

2026-11-01 테스트 고도화 후 실측 ([상세](./changes/2026-11-01_test-hardening.md)):

| 대상 | 수정 전 | 수정 후 |
|---|---|---|
| 주소검색 + 장바구니 담기·수량 (`--repeat-each=5`) | 10/15 (장바구니 수량 0/5) | 20/20 |
| 전체 regression (CI 설정) | 22 통과 / 3 실패(known 처리 전) / 1 스킵 | 29 통과 / 3 known issue / 0 실패 / 0 flaky / 0 스킵 |

측정하면서 바뀐 판단:
- 매일 실패하던 4건은 flaky가 아니라 **사이트 결함**이었음 → known issue로 분리
- 가격정렬 실패는 정렬 결함이 아니었음. 테스트가 쿠폰가·첫구매가 같은 **화면 표시가를 파싱한 문제**였고, 검색 API로 확인해 보니 정렬은 정확했음 → 정렬 기준은 API 데이터로, 화면은 "API 순서대로 그렸나"로 나눠 검증 (`ui_api_hybrid`)

## 7. 새 테스트 추가 기준

- 2장 우선순위 표의 어느 리스크를 막는지 말할 수 있는가
- 실사이트 데이터 변동(가격, 배너, 재고)에 흔들리지 않는 비교 기준인가
- `--repeat-each=5` 로컬 반복에서 전부 통과하는가
- 실패했을 때 제품 결함 / 테스트 결함 / 환경 문제 중 무엇인지 가를 수 있는 증거(API 응답, trace)가 남는가

---

## 이전 버전 폐기 이유 (2026-11-19)

2026-01-11 버전은 AI가 생성한 일반 템플릿을 그대로 둔 것이었고, 이 레포와 대조해 보니 **실제로 없는 내용**이 들어 있었습니다.

| 이전 문서의 주장 | 레포 대조 결과 |
|---|---|
| 커버리지 75% (Jest/Istanbul) | `package.json`에 Jest·Istanbul 없음. 운영 사이트라 코드 커버리지 측정 자체가 불가 |
| 주소 저장 API 테스트, `npm run test:api` | 해당 테스트·스크립트 없음 |
| Allure 리포트, shard 2개 병렬 | 실제는 Playwright HTML·JSON 리포트, workers 2 |
| "DB 타임아웃 → Connection Pool 증설" 주간 리포트 | 외부 사이트라 DB에 손댈 수 없음. 실제로 일어나지 않은 사례 |
| 테스트 피라미드 Unit 60% / Integration 30% / E2E 10% | 블랙박스 대상이라 Unit 계층이 없음 |

그럴듯하지만 검증되지 않은 수치는 문서 전체의 신뢰를 깎는다고 판단했습니다. 그래서 고치는 대신 폐기하고, 레포에서 확인되는 사실만으로 다시 썼습니다.
