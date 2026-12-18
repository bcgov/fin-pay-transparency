import { beforeEach, describe, it, expect, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useReportStepperStore, type ReportStage } from '../reportStepper';
import ApiService from '../../../common/apiService';
import type { IReport } from '../../../common/types';

describe('reportStepper', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });
  describe('defaults', () => {
    it('should default to the UPLOAD stage', () => {
      const store = useReportStepperStore();
      expect(store.stage).toBe<ReportStage>('UPLOAD');
    });
    it('should default undefined report id', () => {
      const store = useReportStepperStore();
      expect(store.reportId).toBe(undefined);
    });
  });

  describe('methods', () => {
    it('prefills the custom address from the report address object', async () => {
      const store = useReportStepperStore();
      const report = {
        report_id: 'report-id',
      } as IReport;
      const address = {
        address_line1: '123 Main St',
        city: 'Victoria',
        province: 'BC',
        postal_code: 'V8V 1X4',
        country: 'Canada',
      };
      const getReport = vi
        .spyOn(ApiService, 'getReport')
        .mockResolvedValue({
          ...report,
          company_address_override: address,
        });

      await store.setReportInfo(report);

      expect(store.addressChoice).toBe('custom');
      expect(store.manualAddress).toEqual(address);
      getReport.mockRestore();
    });

    describe('setStage', () => {
      it('should set the new stage value', () => {
        const store = useReportStepperStore();
        expect(store.stage).toBe<ReportStage>('UPLOAD');
        store.setStage('FINAL');
        expect(store.stage).toBe<ReportStage>('FINAL');
    });
});
describe('reset', () => {
    it('should set the new stage value', () => {
        const store = useReportStepperStore();
        store.setStage('FINAL');
        expect(store.stage).toBe<ReportStage>('FINAL');
        store.reset();
        expect(store.stage).toBe<ReportStage>('UPLOAD');
        expect(store.reportId).toBe(undefined);
      });
    });
  });
});
