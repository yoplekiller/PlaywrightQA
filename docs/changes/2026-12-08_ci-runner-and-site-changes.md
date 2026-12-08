# 2026-12-08 CI 25일 실패 원인(러너 OS 변경) + 재개 후 드러난 결함 2건

## 무엇이 / 왜

| # | 현상 | 원인 | 수정 |
|---|---|---|---|
| 1 | 11-14 ~ 12-08 스케줄 실행이 매일 20초 만에 실패 (Visual Regression도 11-16부터) | `ubuntu-latest`가 Ubuntu 26.04로 바뀜 → `npx playwright install --with-deps chromium`이 `Playwright does not support chromium on ubuntu26.04-x64`로 종료. **25일 동안 테스트가 한 번도 실행되지 않았음** | 두 워크플로우 `runs-on: ubuntu-24.04` 고정 (ca8df6a) |
| 2 | `ui_goods_page` CI 실패 (11-12~13, 실행 재개 후 12-08 재현). 로컬은 통과 | `clickFirstGoods`가 검색 결과 화면을 기다리지 않고 `a[href^="/goods/"]` 첫 번째를 클릭 → CI(느린 환경)에선 메인 화면의 추천 상품(주꾸미)을 눌러 '바나나' 확인 실패. 같은 메서드를 쓰는 다른 테스트는 각자 `/search` URL을 기다려서 통과했음 | `clickFirstGoods` 안에서 `/search` URL 대기 (b6be8bd) |
| 3 | `ui_login_failed` CI 실패 (12-08) | 컬리 로그인 화면 문구 변경: "아이디를 입력해주세요" → "아이디 5자 이상 입력", "비밀번호 10자 이상 입력" (+ 보안 서비스 안내 박스) | `LoginPage`·`auth.setup` 로케이터가 이전·새 문구 둘 다 매칭 (b6be8bd) |

판단 근거: 실패 로그(1), CI 실패 스크린샷 — 상품 상세에 주꾸미 상품이 열려 있음(2), 로그인 화면 placeholder가 바뀌어 있음(3).
2번 원인은 스크린샷과 코드 비교로 낸 결론이고, 느린 환경을 로컬에서 재현해 보지는 않았음. 수정 후 CI 통과로 확인.

## 검증

| 대상 | 결과 |
|---|---|
| 러너 고정 후 첫 CI (ca8df6a) | 실행 재개: 27 통과 / known 3 / **실패 2** (위 2·3번) |
| 로컬 `ui_goods_page` + `ui_login_failed` `--repeat-each=3` | 9/9 |
| 로컬 regression 전체 (chromium) | 32/32 |
| 수정 후 CI (b6be8bd) | **29 통과 / known issue 3 / 실패 0 / flaky 0** (11-01 기준과 같음) |
| Visual Regression 수동 실행 (24.04) | 통과 |

## 배운 점

- 빨간불이 매일 나오면 원인을 안 보게 된다. 11-01에 known issue를 실패와 분리하는 리포터를 만들었지만, **테스트 전 단계(설치)에서 죽으면 분류표 자체가 안 나온다.** "테스트 실패"와 "테스트가 안 돌았음"은 다른 알림이어야 한다 (미구현).
- `ubuntu-latest`처럼 움직이는 태그는 재현성을 깬다. 브라우저 바이너리를 받는 프로젝트는 러너 OS를 고정하고, Playwright 버전을 올릴 때 같이 올린다.
