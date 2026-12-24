import { expect, Locator, Page } from 'playwright/test';
import { AdminPortalPage } from '../admin-portal-page';
import { PagePaths } from '../../utils';

type DisplayedReportRow = {
  submissionDate: string;
  employerName: string;
  naics: string;
  employeeCount: string;
  year: string;
  isLocked: boolean; // true if "unlock report" button is present, false if "lock report" button is present
  hasUrl: boolean;
};

export class SearchReportsPage extends AdminPortalPage {
  searchInput: Locator;
  searchButton: Locator;
  resetButton: Locator;
  filterButton: Locator;
  reportYearFilterInput: Locator;
  lockFilterInput: Locator;
  applyFilterButton: Locator;
  openReportButton: Locator;
  lockReportButton: Locator;
  withdrawReportButton: Locator;
  reportHistoryButton: Locator;
  noReportsLocator: Locator;
  confirmDialogButton: Locator;
  tableRows: Locator;
  loadingRow: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = this.page.getByLabel('Search by employer name');
    this.searchButton = this.page.getByRole('button', { name: 'Search' });
    this.resetButton = this.page.getByRole('button', { name: 'Reset' });
    this.filterButton = this.page.getByRole('button', { name: 'Filter' });
    this.reportYearFilterInput = this.page.getByLabel('Report Year');
    this.lockFilterInput = this.page.getByLabel('Locked/Unlocked');
    this.applyFilterButton = this.page.getByRole('button', {
      name: 'Apply',
    });
    this.openReportButton = this.page.getByRole('button', {
      name: 'Open report',
    });
    this.lockReportButton = this.page.getByRole('button', {
      name: 'Lock report',
    });
    this.withdrawReportButton = this.page.getByRole('button', {
      name: 'Withdraw report',
    });
    this.reportHistoryButton = this.page.getByRole('button', {
      name: 'Admin action history',
    });
    this.noReportsLocator = this.page.getByText(
      'No reports matched the search criteria',
    );

    this.confirmDialogButton = this.page.getByRole('button', {
      name: 'Yes',
    });

    // Locator for all table rows (excluding header)
    const table = this.page.locator('table').first();
    this.tableRows = table.locator('tbody tr');

    // Locator for the loading row
    this.loadingRow = this.page.getByText('Loading items...');
  }

  async visit() {
    await this.page.goto(PagePaths.REPORTS);
  }

  async validatePage(): Promise<void> {
    await expect(this.searchInput).toBeVisible();
    await expect(this.searchButton).toBeVisible();
    await expect(this.filterButton).toBeVisible();
  }

  async getDisplayedReports(): Promise<DisplayedReportRow[]> {
    await this.waitForTableToFinishLoading();

    // If the 'No reports matched the search criteria' message is visible, return an empty array
    if (await this.noReportsLocator.isVisible()) {
      return [];
    }

    // Get all table rows (excluding header)
    const rows = await this.tableRows.all();

    const reports: DisplayedReportRow[] = [];

    for (const row of rows) {
      const cells = await row.locator('td').all();

      if (cells.length >= 5) {
        // Extract data from the first 5 columns: Submission Date, Employer Name, NAICS, Employee Count, Year
        const submissionDate = await cells[0].textContent();
        const employerName = await cells[1].textContent();
        const naics = await cells[2].textContent();
        const employeeCount = await cells[3].textContent();
        const year = await cells[4].textContent();

        // Determine lock status by checking which button is present in the row
        const unlockButton = row.getByRole('button', { name: 'Unlock report' });
        const isLocked = await unlockButton.isVisible();
        const hasUrl = await row
          .getByRole('link', { name: 'External Url' })
          .isVisible();

        // Create a report row object from the displayed data
        const reportRow: DisplayedReportRow = {
          submissionDate: submissionDate?.trim() || '',
          employerName: employerName?.trim() || '',
          naics: naics?.trim() || '',
          employeeCount: employeeCount?.trim() || '',
          year: year?.trim() || '',
          isLocked: isLocked,
          hasUrl: hasUrl,
        };

        reports.push(reportRow);
      }
    }

    return reports;
  }

  // === PAGE MODIFICATION FUNCTIONS ===

  async searchReports(companyName: string) {
    await this.searchInput.fill(companyName);
    await this.clickSearchButton();
  }

  async reset() {
    // Only click the Reset button if it is enabled
    if (await this.resetButton.isEnabled()) {
      await this.resetButton.click();
    }
  }

  async clickSearchButton() {
    const searchResponse = this.waitForSearchResults();
    await this.searchButton.click();
    await searchResponse;
    await this.waitForTableToFinishLoading();
  }

  async toggleFilterDisplay() {
    await this.filterButton.click();
  }

  /**
   *
   * @param year The year to filter by, or null/undefined for "any"
   */
  async setFilterYear(year?: number | null) {
    await this.reportYearFilterInput.click({ force: true, button: 'right' });
    await this.page.waitForTimeout(2000);

    if (year === null || year === undefined) {
      // Select first option which is "any"
      const anyOption = await this.page.getByLabel('Year: Any').first();
      await anyOption.click();
    } else {
      const option = await this.page.getByLabel(`Year: ${year}`);
      await option.click();
    }
  }

  /**
   *
   * @param findLocked The status to filter by, or null/undefined for "any"
   */
  async setFilterLocked(findLocked?: boolean | null) {
    await this.lockFilterInput.click({ force: true, button: 'right' });
    await this.page.waitForTimeout(2000);

    if (findLocked == null) {
      // Select first option which is "any"
      const anyOption = await this.page
        .getByText('Any', { exact: true })
        .first();
      await anyOption.click();
    } else {
      const lockStatus = findLocked ? 'Locked' : 'Unlocked';
      const lockOption = await this.page.getByText(lockStatus, { exact: true });
      await lockOption.click();
    }
  }

  async applyFilter() {
    const filterResponse = this.waitForSearchResults();
    await this.applyFilterButton.click();
    await filterResponse;
    await this.waitForTableToFinishLoading();
  }

  async toggleReportLock(rowNumber: number) {
    // Find the specific row by row number (0-based index)
    const targetRow = this.tableRows.nth(rowNumber);

    // Get the toggle button for locking/unlocking the report
    let toggleButton = targetRow.getByRole('button', {
      name: 'Unlock report',
    });
    if (!(await toggleButton.isVisible())) {
      toggleButton = targetRow.getByRole('button', {
        name: 'Lock report',
      });
    }
    const response = this.waitForActionResult();
    await toggleButton.click();
    await this.confirmDialogButton.click();
    await response;
    await this.waitForTableToFinishLoading();
  }

  async withdrawReport(rowNumber: number, protectedEmployerName?: string) {
    let targetRow = this.tableRows.nth(rowNumber);
    if (protectedEmployerName) {
      targetRow = targetRow.filter({
        hasNot: this.page.getByRole('cell', {
          name: protectedEmployerName,
          exact: true,
        }),
      });
      await expect(targetRow, 'Cannot withdraw the PR URL fixture').toHaveCount(
        1,
      );
    }
    const response = this.waitForActionResult();
    await targetRow.getByRole('button', { name: 'Withdraw report' }).click();
    await this.confirmDialogButton.click();
    await response;
    await this.waitForTableToFinishLoading();
  }

  // === PAGE VERIFICATION FUNCTIONS ===

  async verifyReportButtons() {
    await expect(this.openReportButton.first()).toBeVisible();
    await expect(this.lockReportButton.first()).toBeVisible();
    await expect(this.withdrawReportButton.first()).toBeVisible();
    await expect(this.reportHistoryButton.first()).toBeVisible();
  }

  async verifyFilterDisplayed() {
    await expect(this.reportYearFilterInput).toBeVisible();
    await expect(this.lockFilterInput).toBeVisible();
    await expect(this.applyFilterButton).toBeVisible();
  }

  async verifyFilterHidden() {
    await expect(this.reportYearFilterInput).not.toBeVisible();
    await expect(this.lockFilterInput).not.toBeVisible();
    await expect(this.applyFilterButton).not.toBeVisible();
  }

  async verifyAllReportsHaveSameEmployer(
    reports: DisplayedReportRow[],
    expectedEmployerName: string,
  ) {
    expect(reports.length).toBeGreaterThan(0);
    for (const report of reports) {
      expect(report.employerName).toBe(expectedEmployerName);
    }
  }

  async verifyDisplayedReportsLockStatus(isLocked: boolean) {
    const actualReports = await this.getDisplayedReports();
    expect(actualReports.length).toBeGreaterThan(0);
    for (const report of actualReports) {
      expect(report.isLocked).toBe(isLocked);
    }
  }

  async verifyAtLeastOneReportHasUrl() {
    const actualReports = await this.getDisplayedReports();
    expect(actualReports.length).toBeGreaterThan(0);
    expect(actualReports.some((report) => report.hasUrl)).toBe(true);
  }

  async verifyReportUrl(employerName: string, year: string, url: string) {
    const report = this.tableRows
      .filter({
        has: this.page.getByRole('cell', { name: employerName, exact: true }),
      })
      .filter({
        has: this.page.getByRole('cell', { name: year, exact: true }),
      });
    await expect(report).toHaveCount(1);
    const link = report.getByRole('link', { name: 'External Url' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', url);
  }

  async verifySearchResultsMatch(expectedReports: DisplayedReportRow[]) {
    // Get the actual displayed reports from the page
    const actualReports = await this.getDisplayedReports();
    await expect(actualReports).toMatchObject(expectedReports);
  }

  // === UTILITY FUNCTIONS ===

  waitForSearchResults() {
    return this.page.waitForResponse(
      (res) =>
        res.url().includes('/admin-api/v1/reports') && res.status() === 200,
    );
  }

  waitForActionResult() {
    return this.page.waitForResponse(
      (res) =>
        res.url().includes('/admin-api/v1/reports') &&
        res.status() === 200 &&
        res.request().method() === 'PATCH',
    );
  }

  // Wait for any loading states to complete
  async waitForTableToFinishLoading() {
    // First check if the loading row exists and wait for it to disappear
    await this.loadingRow.waitFor({ state: 'detached' });

    // Wait for the table loading state to finish
    await this.page.waitForFunction(
      () => !document.querySelector('.v-data-table--loading'),
    );
  }
}
