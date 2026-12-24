import { expect, test } from '@playwright/test';
import { SearchReportsPage } from './pages/reports/search-reports-page';

const prSeedFixture = {
  employerName: 'CrownCorpDev1',
  year: '2024',
  url: 'https://example.com/pay-transparency-report',
};
const fixtureSetting = process.env.E2E_ADMIN_USE_PR_SEED_FIXTURE;
if (fixtureSetting && fixtureSetting !== 'true' && fixtureSetting !== 'false') {
  throw new Error('E2E_ADMIN_USE_PR_SEED_FIXTURE must be true or false');
}
const usePrSeedFixture = fixtureSetting === 'true';

test.describe.serial('Reports', () => {
  test('should show at least one report with a URL', async ({ page }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();
    if (usePrSeedFixture) {
      await reportsPage.searchReports(prSeedFixture.employerName);
      await reportsPage.verifyReportUrl(
        prSeedFixture.employerName,
        prSeedFixture.year,
        prSeedFixture.url,
      );
    } else {
      await reportsPage.verifyAtLeastOneReportHasUrl();
    }
  });

  test('should toggle filter visibility and reset page layout', async ({
    page,
  }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();
    await reportsPage.verifyReportButtons();

    // Filter should be hidden initially
    await reportsPage.verifyFilterHidden();

    // Toggle filter to show it
    await reportsPage.toggleFilterDisplay();
    await reportsPage.verifyFilterDisplayed();

    // Reset to hide filter again
    await reportsPage.reset();
    await reportsPage.verifyFilterHidden();
  });

  test('should search by employer and show only matching reports', async ({
    page,
  }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();

    // Get initial reports
    const initialReports = await reportsPage.getDisplayedReports();
    expect(initialReports.length).toBeGreaterThan(0);

    // Search for first employer
    const firstEmployerName = initialReports[0].employerName;
    await reportsPage.searchReports(firstEmployerName);

    // Get search results and verify all have the same employer
    const searchResults = await reportsPage.getDisplayedReports();
    await reportsPage.verifyAllReportsHaveSameEmployer(
      searchResults,
      firstEmployerName,
    );
  });

  test('should toggle lock on first report and reflect the change in the table', async ({
    page,
  }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();
    // Get displayed reports
    const displayedReports = await reportsPage.getDisplayedReports();
    expect(displayedReports.length).toBeGreaterThan(0);

    // Lock that report using row number
    await reportsPage.toggleReportLock(0);

    // Verify the search results match our expected modified object
    displayedReports[0].isLocked = !displayedReports[0].isLocked;
    await reportsPage.verifySearchResultsMatch(displayedReports);

    // Unlock that report using row number
    await reportsPage.toggleReportLock(0);

    // Verify the search results match our expected modified object
    displayedReports[0].isLocked = !displayedReports[0].isLocked;
    await reportsPage.verifySearchResultsMatch(displayedReports);
  });

  test('should filter and display only unlocked reports', async ({ page }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();

    // Ensure there is at least one of each locked and unlocked report
    const allReports = await reportsPage.getDisplayedReports();
    if (
      !allReports.some((r) => r.isLocked) ||
      !allReports.some((r) => !r.isLocked)
    ) {
      await reportsPage.toggleReportLock(0);
    }

    // Toggle filter and set to search for unlocked reports
    await reportsPage.toggleFilterDisplay();
    await reportsPage.setFilterLocked(false); // false means unlocked
    await reportsPage.applyFilter();

    // Get displayed reports and verify they are all unlocked
    await reportsPage.verifyDisplayedReportsLockStatus(false);
  });

  test('should withdraw a report and reduce the report count', async ({
    page,
  }) => {
    const reportsPage = new SearchReportsPage(page);
    await reportsPage.visit();
    await reportsPage.validatePage();

    // Get initial count of all reports
    const initialReports = await reportsPage.getDisplayedReports();
    const initialCount = initialReports.length;
    expect(initialCount).toBeGreaterThan(0); //This test requires at least one report to exist.
    const rowToWithdraw = usePrSeedFixture
      ? initialReports.findIndex(
          (report) => report.employerName !== prSeedFixture.employerName,
        )
      : 0;
    expect(
      rowToWithdraw,
      'No report available outside the PR URL fixture',
    ).toBeGreaterThanOrEqual(0);
    await reportsPage.withdrawReport(
      rowToWithdraw,
      usePrSeedFixture ? prSeedFixture.employerName : undefined,
    );

    // Get reports after withdrawal and verify count is one less
    const reportsAfterWithdraw = await reportsPage.getDisplayedReports();
    const finalCount = reportsAfterWithdraw.length;
    expect(finalCount).toBe(initialCount - 1);
  });
});
