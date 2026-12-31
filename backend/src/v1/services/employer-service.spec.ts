import { vi, describe, it, expect, afterEach } from 'vitest';
import { employerService } from '../services/employer-service.js';
import {
  EmployerFilterType,
  EmployerKeyEnum,
  EmployerMetrics,
  EmployerSortType,
} from '../types/employers.js';
import prismaReadOnly from '../prisma/__mocks__/prisma-client-readonly-replica.js';
import { pay_transparency_company } from '../prisma/generated/client.js';

const mockCountPayTransparencyCompanies =
  prismaReadOnly.pay_transparency_company.count;
const mockFindManyPayTransparencyCompanies =
  prismaReadOnly.pay_transparency_company.findMany;

vi.mock('../prisma/prisma-client-readonly-replica');

describe('employer-service', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getEmployerMetrics', () => {
    it('returns the number of employers logged on', async () => {
      const numCompaniesLoggedOnToDate = 16;
      const numCompaniesLoggedOnThisYear = 5;
      mockCountPayTransparencyCompanies
        .mockResolvedValueOnce(numCompaniesLoggedOnToDate)
        .mockResolvedValueOnce(numCompaniesLoggedOnThisYear);
      const employerMetrics: EmployerMetrics =
        await employerService.getEmployerMetrics();
      expect(employerMetrics.num_employers_logged_on_this_year).toBe(
        numCompaniesLoggedOnThisYear,
      );
    });
    it('uses BCs new time zone', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-02T12:00:00.000Z'));

      const numCompaniesLoggedOnToDate = 16;
      const numCompaniesLoggedOnThisYear = 5;
      mockCountPayTransparencyCompanies
        .mockResolvedValueOnce(numCompaniesLoggedOnToDate)
        .mockResolvedValueOnce(numCompaniesLoggedOnThisYear);

      await employerService.getEmployerMetrics();

      expect(mockCountPayTransparencyCompanies).toHaveBeenNthCalledWith(2, {
        where: {
          create_date: {
            gte: new Date('2026-01-01T07:00:00.000Z'),
            lt: new Date('2027-01-01T07:00:00.000Z'),
          },
        },
      });
    });
  });
  describe('getEmployer', () => {
    it('prisma queries to be formed correctly with name, year, and date filters', async () => {
      await employerService.getEmployer(
        50, //limit:
        0, //offset:
        [
          //sort:
          { field: 'create_date', order: 'asc' },
          { field: 'company_name', order: 'desc' },
        ],
        [
          //filter:
          { key: EmployerKeyEnum.Name, operation: 'like', value: 'bc' },
          {
            key: EmployerKeyEnum.Year,
            operation: 'in',
            value: [2023, 2024],
          },
          {
            key: EmployerKeyEnum.Date,
            operation: 'between',
            value: ['2024-01-01T00:00:00Z', '2024-12-31T23:59:59Z'],
          },
        ],
      );
      expect(mockFindManyPayTransparencyCompanies).toHaveBeenCalledWith({
        orderBy: [{ create_date: 'asc' }, { company_name: 'desc' }],
        select: { company_id: true, company_name: true, create_date: true },
        skip: 0,
        take: 50,
        where: {
          OR: [
            {
              create_date: {
                gte: new Date('2023-01-01T00:00:00.000Z'),
                lt: new Date('2024-01-01T00:00:00.000Z'),
              },
            },
            {
              create_date: {
                gte: new Date('2024-01-01T00:00:00.000Z'),
                lt: new Date('2025-01-01T00:00:00.000Z'),
              },
            },
          ],
          company_name: { contains: 'bc', mode: 'insensitive' },
          create_date: {
            gte: new Date('2024-01-01T00:00:00Z'),
            lte: new Date('2024-12-31T23:59:59Z'),
          },
        },
      });
      expect(mockCountPayTransparencyCompanies).toHaveBeenCalled();
    });
    it('default to work', async () => {
      await employerService.getEmployer(1000);
      expect(mockFindManyPayTransparencyCompanies).toHaveBeenCalledWith({
        orderBy: [{ company_name: 'asc' }],
        select: { company_id: true, company_name: true, create_date: true },
        skip: 0,
        take: 1000,
        where: {},
      });
      expect(mockCountPayTransparencyCompanies).toHaveBeenCalled();
    });
  });
  describe('getEmployerCSV', () => {
    it('fetches all matching employers once and formats them as CSV', async () => {
      mockFindManyPayTransparencyCompanies.mockClear();
      mockCountPayTransparencyCompanies.mockClear();
      mockFindManyPayTransparencyCompanies.mockResolvedValueOnce([
        {
          company_id: '1',
          company_name: '=2+2',
          create_date: new Date('2024-02-20T00:00:00.000Z'),
        } as pay_transparency_company,
        {
          company_id: '2',
          company_name: 'corpcorp',
          create_date: new Date('2024-02-20T00:00:00.000Z'),
        } as pay_transparency_company,
      ]);
      const sort: EmployerSortType = [{ field: 'create_date', order: 'desc' }];
      const filter: EmployerFilterType = [
        { key: EmployerKeyEnum.Name, operation: 'like', value: 'Test' },
      ];

      const csv = await employerService.getEmployerCSV(sort, filter);

      expect(
        mockFindManyPayTransparencyCompanies,
      ).toHaveBeenCalledExactlyOnceWith({
        orderBy: [{ create_date: 'desc' }],
        select: { company_id: true, company_name: true, create_date: true },
        skip: 0,
        take: undefined,
        where: {
          company_name: { contains: 'Test', mode: 'insensitive' },
        },
      });
      expect(mockCountPayTransparencyCompanies).not.toHaveBeenCalled();
      expect(csv).toMatchInlineSnapshot(`
        ""Employer Name","Date of First Log In"
        "=2+2","2024-02-20T00:00:00.000Z"
        "corpcorp","2024-02-20T00:00:00.000Z""
      `);
    });
  });
});
