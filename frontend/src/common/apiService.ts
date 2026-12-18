import { DateTimeFormatter, ZonedDateTime, nativeJs } from '@js-joda/core';
import axios from 'axios';
import { saveAs } from 'file-saver';
import {
  Announcement,
  IAnnouncementSearchResult,
} from '../types/announcements';
import { ApiRoutes } from '../utils/constant';
import { authStore } from '../store/modules/auth';
import { IConfigValue, IReport, IReportAddress } from './types';

enum REPORT_FORMATS {
  HTML = 'html',
  PDF = 'pdf',
  JSON = 'json',
}

export interface ISubmission {
  id?: string;
  companyName: string;
  companyAddress: string;
  companyAddressOverride: IReportAddress | null;
  naicsCode: string;
  employeeCountRangeId: string;
  startDate: string;
  endDate: string;
  reportingYear: number;
  dataConstraints: string | null;
  comments: string | null;
  rows: any[];
}

export interface IReport {
  report_id: string;
  report_start_date: string;
  report_end_date: string;
  reporting_year: number;
  create_date: string;
  update_date: string;
  is_unlocked: boolean;
  naics_code: string;
  report_status: string;
  employee_count_range_id: string;
  user_comment: string | null;
  data_constraints: string | null;
  company_address_override: IReportAddress | null;
}

// Buffer concurrent requests while refresh token is being acquired
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom: any) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
}

// Create new non-global axios instance and intercept strategy
const apiAxios = axios.create();

const responseErrorInterceptor = async (error) => {
  const originalRequest = error.config;

  // If there's an error, but not authentication related, reject immediately
  // If this request has already been retried, don't retry again
  if (error.response?.status !== 401 || originalRequest.authAlreadyRetried) {
    throw new Error('AxiosError', { cause: error });
  }

  originalRequest.authAlreadyRetried = true; // Mark as retried to prevent authentication loops

  try {
    const aStore = authStore();
    await aStore.getJwtToken();

    if (!aStore.isAuthenticated || !aStore.jwtToken) {
      throw new Error('Authentication failed');
    }

    // The auth store already updates ApiService headers, but we need to update
    // the original request headers for the retry
    originalRequest.headers['Authorization'] = `Bearer ${aStore.jwtToken}`;
    originalRequest.headers['x-correlation-id'] =
      localStorage.getItem('correlationID');

    processQueue(null, aStore.jwtToken);

    // Retry the original request
    return apiAxios.request(originalRequest);
  } catch (e) {
    processQueue(e, null);

    globalThis.location.href = '/token-expired';
    throw new Error('token expired', { cause: e });
  }
};

const intercept = apiAxios.interceptors.response.use(
  (config) => config,
  responseErrorInterceptor,
);

export default {
  apiAxios: apiAxios,
  intercept: intercept,
  processQueue,
  failedQueue,

  setAuthHeader(token) {
    if (token) {
      apiAxios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete apiAxios.defaults.headers.common['Authorization'];
    }
  },
  setCorrelationID(correlationID) {
    if (correlationID) {
      apiAxios.defaults.headers.common['x-correlation-id'] = correlationID;
    } else {
      delete apiAxios.defaults.headers.common['x-correlation-id'];
    }
  },
  async postSubmission(data: ISubmission) {
    try {
      const resp = await apiAxios.post(ApiRoutes.POST_SUBMISSION, data);
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to post the submission');
    } catch (e) {
      console.log(`Submission not successful`);
      throw e;
    }
  },
  async getEmployeeCountRanges() {
    try {
      const resp = await apiAxios.get(ApiRoutes.EMPLOYEE_COUNT_RANGES);
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to fetch employee count ranges from API');
    } catch (e) {
      console.log(`Failed to get employee count ranges from API - ${e}`);
      throw e;
    }
  },
  async getNaicsCodes() {
    try {
      const resp = await apiAxios.get(ApiRoutes.NAICS_CODES);
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to fetch NAICS codes from API');
    } catch (e) {
      console.log(`Failed to get NAICS from API - ${e}`);
      throw e;
    }
  },
  async getUserInfo() {
    try {
      return await apiAxios.get(ApiRoutes.USER);
    } catch (e) {
      console.log(`Failed to get from Nodejs getUserInfo API - ${e}`);
      throw e;
    }
  },
  async getConfig() {
    try {
      const { data } = await apiAxios.get<IConfigValue>(ApiRoutes.CONFIG);

      return data;
    } catch (e) {
      console.log(`Failed to do get from Nodejs getConfig API - ${e}`);
      throw e;
    }
  },
  /**
   * Returns all published or draft reports for the current employer.
   * @param {object} filters an object of this form:
   * {
   *   report_status?: string, //Optional.  If specified must be one of: 'Published' or 'Draft'
   *   reporting_year: number, //Optional
   * }
   * @returns {Array.<{report_id: String, reporting_year: number, revision: Number}>}
   */
  async getReports(filters?: {
    report_status?: string;
    reporting_year?: number;
  }) {
    try {
      const resp = await apiAxios.get<IReport[]>(ApiRoutes.REPORT, {
        params: filters,
      });
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to fetch reports from API');
    } catch (e) {
      console.log(`Failed to get reports from API - ${e}`);
      throw e;
    }
  },

  /**
   * Get the form details of an existing report
   * @param {string} reportId
   * @returns {report_id, user_comment, employee_count_range_id, naics_code, report_start_date, report_end_date, report_status, revision, data_constraints}
   */
  async getReport(reportId): Promise<IReport> {
    try {
      const resp = await apiAxios.get(ApiRoutes.REPORT + reportId);
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to fetch report from API');
    } catch (e) {
      console.log(`Failed to get report from API - ${e}`);
      throw e;
    }
  },

  /**
   * Get the report as HTML
   * @param {string} reportId
   * @returns {string} HTML version of the report
   */
  async getHtmlReport(reportId) {
    try {
      const resp = await apiAxios.get(ApiRoutes.REPORT + reportId, {
        headers: { accept: 'text/html' },
        responseType: 'text',
      });
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to fetch html report from API');
    } catch (e) {
      console.log(`Failed to get html report from API - ${e}`);
      throw e;
    }
  },

  /**
   * Download the report in a PDF format.
   * @param {string} reportId
   */
  async getPdfReport(reportId) {
    try {
      const resp = await apiAxios.get(ApiRoutes.REPORT + reportId, {
        headers: { accept: 'application/pdf' },
        responseType: 'blob',
      });

      if (resp?.data) {
        //get/create filename
        let fileName = '';
        if (resp?.headers['content-disposition']) {
          const startFileNameIndex =
            resp.headers['content-disposition'].indexOf('filename=') + 9;
          const endFileNameIndex =
            resp.headers['content-disposition'].lastIndexOf('.pdf') + 4;
          fileName = resp.headers['content-disposition'].substring(
            startFileNameIndex,
            endFileNameIndex,
          );
        }
        if (!fileName) fileName = 'pay_transparency_report.pdf';

        //make the browser save the file
        saveAs(resp.data, fileName, { type: 'application/pdf' } as any);
      } else {
        throw new Error('Unable to fetch pdf report from API');
      }
    } catch (e) {
      console.log(`Failed to get pdf report from API - ${e}`);
      throw e;
    }
  },

  /**
   * Change the status of an existing report from Draft to Published.
   * @param {string} reportId  The id of a Draft report that should be Published
   */
  async publishReport(reportId: string): Promise<any> {
    try {
      const resp = await apiAxios.put(ApiRoutes.REPORT + reportId);
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unexpected response from publishReport API');
    } catch (e) {
      console.log(`Failed to get reports from API - ${e}`);
      throw e;
    }
  },

  async getPublishedAnnouncements(): Promise<Announcement[]> {
    const result = await this.getAnnouncements();
    return result?.items;
  },

  async getAnnouncements(): Promise<IAnnouncementSearchResult> {
    try {
      const resp = await apiAxios.get<IAnnouncementSearchResult>(
        ApiRoutes.ANNOUNCEMENTS,
      );
      if (resp?.data) {
        return resp.data;
      }
      throw new Error('Unable to get announcements from API');
    } catch (e) {
      console.log(`Failed to get announcements from API - ${e}`);
      throw e;
    }
  },

  async downloadFile(fileId: string) {
    try {
      const { data, headers } = await apiAxios.get(
        `${ApiRoutes.RESOURCES}/${fileId}`,
        {
          responseType: 'blob',
        },
      );
      const filename = headers['content-disposition']
        .split('filename=')[1]
        .trim('"');

      const url = globalThis.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      return url;
    } catch (error) {
      console.log(`Failed to get from Nodejs downloadFile API - ${error}`);
      throw error;
    }
  },

  async addOrUpdateReportUrl(
    reportId: string,
    reportUrl: string,
    hasPreviousValue: boolean = false,
  ) {
    // If there's no previous value and the URL is empty or whitespace only, reject
    if (!hasPreviousValue && (!reportUrl || reportUrl.trim() === '')) {
      throw new Error('reportUrl is required');
    }

    try {
      const resp = await apiAxios.post(ApiRoutes.REPORT_URL + reportId, {
        reportUrl,
      });

      if (resp?.data) {
        return resp.data;
      }

      throw new Error('Unexpected response from addOrUpdateReportUrl API');
    } catch (e) {
      console.log(`Failed to save or update report URL from API - ${e}`);
      throw e;
    }
  },
};

export const ApiServicePrivate = {
  /* converts the given date into an ISO 8601 datetime string in the local 
     timezone.  For example: "2024-08-27T10:25:48.29-07:00"
  */
  dateToApiDateTimeString(date: Date) {
    const jodaZonedDateTime = ZonedDateTime.from(nativeJs(date));
    return DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(jodaZonedDateTime);
  },

  responseErrorInterceptor: responseErrorInterceptor,
};
