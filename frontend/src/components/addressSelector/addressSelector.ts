export type AddressChoice = 'business' | 'existing' | 'custom';

export interface IManualAddress {
  street: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}

export const EMPTY_MANUAL_ADDRESS: IManualAddress = {
  street: '',
  city: '',
  province: '',
  postalCode: '',
  country: '',
};

export function formatManualAddress(address: IManualAddress): string {
  return [
    address.street,
    address.city,
    address.province,
    address.country,
    address.postalCode,
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}
