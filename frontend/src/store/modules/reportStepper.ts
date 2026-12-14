import { ref } from 'vue';
import { defineStore } from 'pinia';
import ApiService from '../../common/apiService';
import type { IReport } from '../../common/types';
import {
  EMPTY_MANUAL_ADDRESS,
  type AddressChoice,
  type IManualAddress,
} from '../../components/addressSelector/addressSelector';

export type ReportStage = 'UPLOAD' | 'REVIEW' | 'FINAL';
export enum ReportMode {
  New = 'new',
  View = 'view',
  Edit = 'edit',
}

export interface IStageOption {
  label: string;
  value: ReportStage;
  url: string;
  isDisabled: (current: ReportStage) => boolean;
  isComplete: (current: ReportStage) => boolean;
}

export const REPORT_STAGES: IStageOption[] = [
  {
    label: 'Upload',
    value: 'UPLOAD',
    url: '/generate-report-form',
    isDisabled: (stage) => stage === 'FINAL',
    isComplete: (stage) => ['UPLOAD', 'REVIEW', 'FINAL'].includes(stage),
  },
  {
    label: 'Review',
    value: 'REVIEW',
    url: '/draft-report',
    isDisabled: (stage) => stage === 'FINAL' || stage === 'UPLOAD',
    isComplete: (stage) => ['REVIEW', 'FINAL'].includes(stage),
  },
  {
    label: 'Report',
    value: 'FINAL',
    url: '/published-report',
    isDisabled: (stage) =>
      (['REVIEW', 'UPLOAD'] as ReportStage[]).includes(stage),
    isComplete: (stage) => ['FINAL'].includes(stage),
  },
];

export const useReportStepperStore = defineStore('reportStepper', () => {
  const stage = ref<ReportStage>('UPLOAD');
  const reportId = ref<string>();
  const reportInfo = ref<IReport>();
  const reportData = ref<IReport>();
  const publishedAddressOverride = ref<string | null>(); // If there's a published report, store the overide address seperately
  const mode = ref<ReportMode>();
  const addressChoice = ref<AddressChoice | null>(null);
  const manualAddress = ref<IManualAddress>({ ...EMPTY_MANUAL_ADDRESS });

  const setStage = (value: ReportStage) => {
    stage.value = value;
  };

  const reset = () => {
    mode.value = ReportMode.New;
    stage.value = 'UPLOAD';
    reportId.value = undefined;
    reportData.value = undefined;
    publishedAddressOverride.value = undefined;
    reportInfo.value = undefined;
    addressChoice.value = null;
    manualAddress.value = { ...EMPTY_MANUAL_ADDRESS };
  };

  const setReportInfo = async (
    report: IReport,
    replacePublishedAddress: boolean = true,
  ) => {
    reportId.value = report.report_id;
    const loadedReport = report.report_id
      ? await ApiService.getReport(report.report_id)
      : report;
    if (!addressChoice.value) {
      addressChoice.value = loadedReport.company_address_override
        ? 'existing'
        : 'business';
    }
    reportData.value = loadedReport;
    if (replacePublishedAddress)
      publishedAddressOverride.value = loadedReport.company_address_override;
  };

  const setMode = (newMode: ReportMode) => {
    mode.value = newMode;
  };

  return {
    stage,
    reportId,
    reportInfo,
    reportData,
    publishedAddressOverride,
    mode,
    addressChoice,
    manualAddress,
    setStage,
    reset,
    setReportInfo,
    setMode,
  };
});
