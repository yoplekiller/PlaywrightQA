import { test, expect } from '../../fixtures/pages';
import { searchCases } from '../data/searchCases';
import path from 'path';
import fs from 'fs';

// 스크린샷 저장 디렉토리 설정
const screenshotDir = path.resolve(__dirname, '../../screenshots');
if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir);
}

// 2026-12-10: 검색어 3개를 한 테스트에서 반복하던 구조를 검색어마다 별도 테스트로 나눔.
// 검색 결과 화면은 뜬 뒤 URL을 "...&page=1"로 한 번 더 바꾸는데, 반복 구조에서는 그 이동이
// 다음 반복의 page.goto('/main')과 겹쳐 Firefox(NS_BINDING_ABORTED)·WebKit("interrupted by another
// navigation")에서 실패했다(PR #7 CI). 테스트마다 새 페이지면 앞 검색의 이동이 끼어들 수 없다.
for (const { tc_id, search_term } of searchCases) {
    test(`상품 검색 smoke 테스트 - ${tc_id} ${search_term} @smoke @regression`, async ({ page, mainPage, searchPage }) => {
        await page.goto('/main');
        await page.setViewportSize({ width: 1280, height: 720 });

        await mainPage.searchGoods(search_term);
        await expect(page).toHaveURL(/\/search(?:\?|$)/, { timeout: 10000 });

        // 검색 결과 확인
        await searchPage.expectSearchResultsVisible(search_term);

        // 스크린샷 저장
        const safeSearchTerm = search_term.replace(/[\/:*?"<>|]/g, '_');
        const screenshotPath = path.join(screenshotDir, `${tc_id}_${safeSearchTerm}.png`);
        await page.screenshot({ path: screenshotPath });
    });
}
