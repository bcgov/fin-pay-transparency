import { expect, test } from '@playwright/test';
import { SearchReportsPage } from './pages/reports/search-reports-page';

const employer = 'CrownCorpDev1';
const url = 'https://example.com/pay-transparency-report';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page }) => {
  await page.route('http://fixture.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html></html>' }),
  );
  await page.goto('http://fixture.test/');
  await page.setContent(`
    <table><tbody>
      <tr><td>date</td><td>CrownCorpDev1</td><td>54</td><td>300</td><td>2024</td>
        <td><a aria-label="External Url" href="${url}">link</a>
        <button aria-label="Withdraw report" onclick="document.body.dataset.selected='protected'">withdraw</button></td></tr>
      <tr><td>date</td><td>Other Employer</td><td>54</td><td>300</td><td>2024</td>
        <td><a aria-label="External Url" href="https://example.com/other">link</a>
        <button aria-label="Withdraw report" onclick="document.body.dataset.selected='other'">withdraw</button></td></tr>
    </tbody></table>
    <button onclick="fetch('/admin-api/v1/reports', {method:'PATCH'})">Yes</button>
  `);
});

test('matches the fixture by employer, year and exact URL', async ({
  page,
}) => {
  const reports = new SearchReportsPage(page);
  await reports.verifyReportUrl(employer, '2024', url);
  await expect(
    reports.verifyReportUrl(employer, '2023', url),
  ).rejects.toThrow();
  await expect(
    reports.verifyReportUrl(employer, '2024', 'https://example.com/other'),
  ).rejects.toThrow();
});

test('refuses to withdraw the protected fixture', async ({ page }) => {
  const reports = new SearchReportsPage(page);
  await expect(reports.withdrawReport(0, employer)).rejects.toThrow();
  await expect(page.locator('body')).not.toHaveAttribute('data-selected');
});

test('withdraws another report with fixture protection enabled', async ({
  page,
}) => {
  await page.route('**/admin-api/v1/reports', (route) =>
    route.fulfill({ status: 200, body: '{}' }),
  );
  const reports = new SearchReportsPage(page);
  await reports.withdrawReport(1, employer);
  await expect(page.locator('body')).toHaveAttribute('data-selected', 'other');
});
