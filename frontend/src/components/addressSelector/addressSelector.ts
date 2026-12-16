import type { IReportAddress } from '../../common/types';

export type AddressChoice = 'business' | 'custom';

export const EMPTY_MANUAL_ADDRESS: IReportAddress = {
  address_line1: '',
  city: '',
  province: '',
  postal_code: '',
  country: '',
};
