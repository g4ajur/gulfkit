import { COUNTRIES, isGccCountry, type GccCountry } from './countries.js';

function normalize(iban: string): string {
  return iban.replace(/[\s-]/g, '').toUpperCase();
}

/** ISO 13616 mod-97 check. */
function mod97(rearranged: string): number {
  let remainder = 0;
  for (const ch of rearranged) {
    const value = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of value) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder;
}

export interface IbanResult {
  valid: boolean;
  /** Normalized IBAN without spaces, upper case. */
  iban: string;
  country?: GccCountry;
  /** Why the IBAN failed, when it did. */
  error?: 'format' | 'country' | 'length' | 'checksum';
}

/**
 * Validates an IBAN from a GCC country: allowed characters, country,
 * the country's IBAN length and the ISO 13616 mod-97 checksum.
 * A valid result means the number is well formed, not that the account exists.
 */
export function validateIban(input: string): IbanResult {
  const iban = normalize(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return { valid: false, iban, error: 'format' };
  const cc = iban.slice(0, 2);
  if (!isGccCountry(cc)) return { valid: false, iban, error: 'country' };
  const country = cc as GccCountry;
  if (iban.length !== COUNTRIES[country].ibanLength) return { valid: false, iban, country, error: 'length' };
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  if (mod97(rearranged) !== 1) return { valid: false, iban, country, error: 'checksum' };
  return { valid: true, iban, country };
}

export function isValidIban(input: string): boolean {
  return validateIban(input).valid;
}

/** Groups an IBAN in blocks of four for display: `AE07 0331 2345 6789 0123 456`. */
export function formatIban(input: string): string {
  return normalize(input).replace(/(.{4})(?=.)/g, '$1 ');
}

/**
 * Returns the bank identifier embedded in a valid GCC IBAN
 * (3 digits for AE and OM, 2 for SA, 4 letters for QA, KW and BH).
 */
export function ibanBankCode(input: string): string | null {
  const result = validateIban(input);
  if (!result.valid || !result.country) return null;
  const lengths: Record<GccCountry, number> = { AE: 3, OM: 3, SA: 2, QA: 4, KW: 4, BH: 4 };
  return result.iban.slice(4, 4 + lengths[result.country]);
}

/** Computes the two check digits for a country code and BBAN. Handy for test data. */
export function ibanCheckDigits(country: string, bban: string): string {
  const rearranged = normalize(bban) + country.toUpperCase() + '00';
  return String(98 - mod97(rearranged)).padStart(2, '0');
}
