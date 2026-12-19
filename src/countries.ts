/** ISO 3166-1 alpha-2 codes of the six GCC member states. */
export type GccCountry = 'AE' | 'SA' | 'OM' | 'QA' | 'KW' | 'BH';

export type CurrencyCode = 'AED' | 'SAR' | 'OMR' | 'QAR' | 'KWD' | 'BHD';

/** Day of week, 0 = Sunday ... 6 = Saturday (same as Date#getUTCDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CountryInfo {
  code: GccCountry;
  nameEn: string;
  nameAr: string;
  dialCode: string;
  currency: CurrencyCode;
  /** Number of digits after the decimal point for the currency. */
  currencyMinorUnits: number;
  /** IANA time zone of the capital. */
  timeZone: string;
  /** Fixed UTC offset in minutes. None of the GCC states use daylight saving time. */
  utcOffsetMinutes: number;
  /** Official weekend days. */
  weekend: readonly Weekday[];
  /** Standard VAT rate as a fraction (0.05 = 5 percent). 0 where no VAT is in force. */
  vatRate: number;
  /** Length of a valid IBAN for the country. */
  ibanLength: number;
  /** National day as [month (1-12), day]. */
  nationalDay: readonly [number, number];
}

export const COUNTRIES: Readonly<Record<GccCountry, CountryInfo>> = Object.freeze({
  AE: {
    code: 'AE', nameEn: 'United Arab Emirates', nameAr: 'الإمارات العربية المتحدة',
    dialCode: '971', currency: 'AED', currencyMinorUnits: 2,
    timeZone: 'Asia/Dubai', utcOffsetMinutes: 240, weekend: [6, 0],
    vatRate: 0.05, ibanLength: 23, nationalDay: [12, 2],
  },
  SA: {
    code: 'SA', nameEn: 'Saudi Arabia', nameAr: 'المملكة العربية السعودية',
    dialCode: '966', currency: 'SAR', currencyMinorUnits: 2,
    timeZone: 'Asia/Riyadh', utcOffsetMinutes: 180, weekend: [5, 6],
    vatRate: 0.15, ibanLength: 24, nationalDay: [9, 23],
  },
  OM: {
    code: 'OM', nameEn: 'Oman', nameAr: 'سلطنة عُمان',
    dialCode: '968', currency: 'OMR', currencyMinorUnits: 3,
    timeZone: 'Asia/Muscat', utcOffsetMinutes: 240, weekend: [5, 6],
    vatRate: 0.05, ibanLength: 23, nationalDay: [11, 18],
  },
  QA: {
    code: 'QA', nameEn: 'Qatar', nameAr: 'قطر',
    dialCode: '974', currency: 'QAR', currencyMinorUnits: 2,
    timeZone: 'Asia/Qatar', utcOffsetMinutes: 180, weekend: [5, 6],
    vatRate: 0, ibanLength: 29, nationalDay: [12, 18],
  },
  KW: {
    code: 'KW', nameEn: 'Kuwait', nameAr: 'الكويت',
    dialCode: '965', currency: 'KWD', currencyMinorUnits: 3,
    timeZone: 'Asia/Kuwait', utcOffsetMinutes: 180, weekend: [5, 6],
    vatRate: 0, ibanLength: 30, nationalDay: [2, 25],
  },
  BH: {
    code: 'BH', nameEn: 'Bahrain', nameAr: 'البحرين',
    dialCode: '973', currency: 'BHD', currencyMinorUnits: 3,
    timeZone: 'Asia/Bahrain', utcOffsetMinutes: 180, weekend: [5, 6],
    vatRate: 0.1, ibanLength: 22, nationalDay: [12, 16],
  },
});

export const GCC_COUNTRIES: readonly GccCountry[] = ['AE', 'SA', 'OM', 'QA', 'KW', 'BH'];

export function isGccCountry(value: string): value is GccCountry {
  return (GCC_COUNTRIES as readonly string[]).includes(value.toUpperCase());
}

export function getCountry(code: GccCountry | string): CountryInfo {
  const upper = code.toUpperCase();
  if (!isGccCountry(upper)) throw new RangeError(`Not a GCC country code: ${code}`);
  return COUNTRIES[upper];
}
