import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestPlugins } from '../../test-utils/vuetify';
import { useReportSearchStore } from '../../store/modules/reportSearchStore';
import ReportsPage from '../ReportsPage.vue';

describe('ReportsPage', () => {
  let wrapper;
  let pinia;
  let reportSearchStore;

  const initWrapper = async () => {
    const plugins = createTestPlugins({
      piniaOptions: { initialState: {} },
    });
    pinia = plugins.pinia;
    wrapper = mount(ReportsPage, {
      global: {
        plugins: plugins.plugins,
      },
    });
    reportSearchStore = useReportSearchStore();

    //wait for the async component to load
    await flushPromises();
  };

  beforeEach(async () => {
    await initWrapper();
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  describe('exportResults', () => {
    it('delegates to reportSearchStore', async () => {
      const downloadReportsCsvSpy = vi
        .spyOn(reportSearchStore, 'downloadReportsCsv')
        .mockResolvedValue(null);
      wrapper.vm.lastSubmittedReportSearchParams = { filter: [] };
      wrapper.vm.exportResults();
      expect(downloadReportsCsvSpy).toHaveBeenCalledWith(
        wrapper.vm.lastSubmittedReportSearchParams,
      );
    });
  });

  describe('search result summary', () => {
    it.each([
      { resultCount: 0, expectedText: undefined },
      { resultCount: 1, expectedText: 'Displaying 1 report' },
      { resultCount: 2, expectedText: 'Displaying 2 reports' },
    ])(
      'renders the summary correctly for $resultCount result(s)',
      async ({ resultCount, expectedText }) => {
        reportSearchStore.$patch({
          searchResults: Array.from({ length: resultCount }, () => ({
            create_date: '2024-01-01T00:00:00Z',
          })),
        });
        await wrapper.vm.$nextTick();

        if (expectedText) {
          expect(wrapper.text()).toContain(expectedText);
        } else {
          expect(wrapper.text()).not.toContain('Displaying');
        }
      },
    );
  });
});
