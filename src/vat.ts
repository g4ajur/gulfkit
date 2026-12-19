import { COUNTRIES, getCountry, type GccCountry } from './countries.js';

export interface VatBreakdown {
  /** Amount before VAT. */
  net: number;
  vat: number;
  /** Amount including VAT. */
  gross: number;
  rate: number;
  currency: string;
}

/** Standard VAT rate for a GCC country as a fraction (0.05 = 5 percent). */
export function vatRate(country: GccCountry): number {
  return getCountry(country).vatRate;
}

/** Rounds to the currency's minor units (2 for AED and SAR, 3 for OMR, KWD and BHD), half away from zero. */
export function roundMoney(amount: number, country: GccCountry): number {
  const factor = 10 ** COUNTRIES[country].currencyMinorUnits;
  const scaled = Math.abs(amount) * factor;
  // Nudge by a tiny epsilon so values like 1.005 round as people expect.
  const rounded = Math.round(scaled + 1e-9) / factor;
  return Math.sign(amount) * rounded;
}

/** Adds VAT to a net amount. Pass `rate` to override the standard rate (for example 0 for zero-rated goods). */
export function addVat(net: number, country: GccCountry, rate = vatRate(country)): VatBreakdown {
  const vat = roundMoney(net * rate, country);
  return { net: roundMoney(net, country), vat, gross: roundMoney(net + vat, country), rate, currency: COUNTRIES[country].currency };
}

/** Splits a VAT-inclusive (gross) amount into net and VAT. */
export function removeVat(gross: number, country: GccCountry, rate = vatRate(country)): VatBreakdown {
  const net = roundMoney(gross / (1 + rate), country);
  return { net, vat: roundMoney(gross - net, country), gross: roundMoney(gross, country), rate, currency: COUNTRIES[country].currency };
}

/**
 * Totals invoice lines, computing VAT per line and summing, which is how most
 * GCC e-invoicing tools present it. Each line may carry its own rate.
 */
export function invoiceTotals(
  lines: ReadonlyArray<{ quantity: number; unitPrice: number; rate?: number }>,
  country: GccCountry,
): VatBreakdown {
  let net = 0;
  let vat = 0;
  for (const line of lines) {
    const lineNet = roundMoney(line.quantity * line.unitPrice, country);
    net += lineNet;
    vat += roundMoney(lineNet * (line.rate ?? vatRate(country)), country);
  }
  net = roundMoney(net, country);
  vat = roundMoney(vat, country);
  return { net, vat, gross: roundMoney(net + vat, country), rate: vatRate(country), currency: COUNTRIES[country].currency };
}
