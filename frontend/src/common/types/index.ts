export interface IConfigValue {
  maxUploadFileSize: number;
  reportEditDurationInDays: number;
  reportingYearOptions: number[];
}

export interface IReportAddress {
  address_line1: string;
  city: string;
  province: string;
  postal_code: string;
  country: string;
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
  report_url: string | null;
  company_address_override: IReportAddress | null;
}
