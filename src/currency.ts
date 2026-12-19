import { COUNTRIES, type CurrencyCode, type GccCountry } from './countries.js';

const BY_CURRENCY: Record<CurrencyCode, GccCountry> = {
  AED: 'AE', SAR: 'SA', OMR: 'OM', QAR: 'QA', KWD: 'KW', BHD: 'BH',
};

export interface FormatMoneyOptions {
  /** 'en' (default) or 'ar'. Any BCP 47 locale is accepted. */
  locale?: string;
  /** Show the currency code (AED 10.00) instead of the locale's symbol. Default true. */
  code?: boolean;
}

/**
 * Formats an amount in a GCC currency with the right number of decimals
 * (3 for OMR, KWD and BHD). Uses Intl.NumberFormat, so Arabic output uses
 * Arabic-Indic digits where the runtime's locale data does.
 */
export function formatMoney(amount: number, currency: CurrencyCode, options: FormatMoneyOptions = {}): string {
  const minor = COUNTRIES[BY_CURRENCY[currency]].currencyMinorUnits;
  const { locale = 'en', code = true } = options;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: code ? 'code' : 'symbol',
    minimumFractionDigits: minor,
    maximumFractionDigits: minor,
  }).format(amount);
}

/** Converts a major-unit amount to integer minor units (fils, halalas, baisa) without float drift. */
export function toMinorUnits(amount: number, currency: CurrencyCode): number {
  const minor = COUNTRIES[BY_CURRENCY[currency]].currencyMinorUnits;
  return Math.round(Number((amount * 10 ** minor).toFixed(6)));
}

export function fromMinorUnits(units: number, currency: CurrencyCode): number {
  const minor = COUNTRIES[BY_CURRENCY[currency]].currencyMinorUnits;
  return units / 10 ** minor;
}

/** Country that issues a GCC currency. */
export function currencyCountry(currency: CurrencyCode): GccCountry {
  return BY_CURRENCY[currency];
}
