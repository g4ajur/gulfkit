import { toLatinDigits } from './arabic.js';
import { COUNTRIES, GCC_COUNTRIES, type GccCountry } from './countries.js';

interface PhoneRule {
  /** Length of the national significant number (without the trunk 0). */
  length: number;
  /** Prefixes of mobile numbers in the national significant number. */
  mobile: readonly string[];
  /** Grouping used for display of mobile numbers, as digit counts. */
  mobileGroups: readonly number[];
  /** Whether a leading 0 trunk prefix is used when dialling inside the country. */
  trunkZero: boolean;
}

/**
 * Format rules for mobile numbers. These are structural checks, not a carrier
 * lookup: a number can pass and still be unassigned.
 */
const RULES: Record<GccCountry, PhoneRule> = {
  AE: { length: 9, mobile: ['50', '52', '54', '55', '56', '58'], mobileGroups: [2, 3, 4], trunkZero: true },
  SA: { length: 9, mobile: ['5'], mobileGroups: [2, 3, 4], trunkZero: true },
  OM: { length: 8, mobile: ['7', '9'], mobileGroups: [4, 4], trunkZero: false },
  QA: { length: 8, mobile: ['3', '5', '6', '7'], mobileGroups: [4, 4], trunkZero: false },
  KW: { length: 8, mobile: ['4', '5', '6', '9'], mobileGroups: [4, 4], trunkZero: false },
  BH: { length: 8, mobile: ['3', '66'], mobileGroups: [4, 4], trunkZero: false },
};

export interface ParsedPhone {
  country: GccCountry;
  /** National significant number, digits only, no trunk 0. */
  nationalNumber: string;
  /** E.164 form, for example +971501234567. */
  e164: string;
  isMobile: boolean;
}

function clean(input: string): string {
  return toLatinDigits(input).replace(/[\s\-().\u200e\u200f]/g, '');
}

/**
 * Parses a GCC mobile number written in any common way:
 * `+971 50 123 4567`, `00971501234567`, `0501234567` (with a default country),
 * or with Arabic-Indic digits. Returns `null` when it is not a valid mobile number.
 */
export function parseMobile(input: string, defaultCountry?: GccCountry): ParsedPhone | null {
  let digits = clean(input);
  let country: GccCountry | undefined;

  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (defaultCountry) {
    const rule = RULES[defaultCountry];
    if (rule.trunkZero && digits.startsWith('0')) digits = digits.slice(1);
    digits = COUNTRIES[defaultCountry].dialCode + digits;
  } else {
    return null;
  }

  if (!/^\d+$/.test(digits)) return null;

  for (const code of GCC_COUNTRIES) {
    if (digits.startsWith(COUNTRIES[code].dialCode)) {
      country = code;
      break;
    }
  }
  if (!country) return null;

  let national = digits.slice(COUNTRIES[country].dialCode.length);
  const rule = RULES[country];
  if (rule.trunkZero && national.length === rule.length + 1 && national.startsWith('0')) {
    national = national.slice(1);
  }
  if (national.length !== rule.length) return null;
  const isMobile = rule.mobile.some((p) => national.startsWith(p));
  if (!isMobile) return null;

  return { country, nationalNumber: national, e164: `+${COUNTRIES[country].dialCode}${national}`, isMobile };
}

/** True when the input is a valid GCC mobile number. */
export function isValidMobile(input: string, defaultCountry?: GccCountry): boolean {
  return parseMobile(input, defaultCountry) !== null;
}

function group(digits: string, sizes: readonly number[]): string {
  const parts: string[] = [];
  let i = 0;
  for (const size of sizes) {
    parts.push(digits.slice(i, i + size));
    i += size;
  }
  if (i < digits.length) parts.push(digits.slice(i));
  return parts.filter(Boolean).join(' ');
}

/**
 * Formats a mobile number for display.
 * - `international`: `+971 50 123 4567`
 * - `national`: `050 123 4567` (trunk 0 added where the country uses one)
 * - `e164`: `+971501234567`
 * Returns `null` when the number is not valid.
 */
export function formatMobile(
  input: string,
  style: 'international' | 'national' | 'e164' = 'international',
  defaultCountry?: GccCountry,
): string | null {
  const parsed = parseMobile(input, defaultCountry);
  if (!parsed) return null;
  if (style === 'e164') return parsed.e164;
  const rule = RULES[parsed.country];
  const grouped = group(parsed.nationalNumber, rule.mobileGroups);
  if (style === 'national') return rule.trunkZero ? `0${grouped}` : grouped;
  return `+${COUNTRIES[parsed.country].dialCode} ${grouped}`;
}

/** Builds a WhatsApp click-to-chat link (wa.me) for a GCC mobile number, or `null` if invalid. */
export function whatsappLink(input: string, defaultCountry?: GccCountry, message?: string): string | null {
  const parsed = parseMobile(input, defaultCountry);
  if (!parsed) return null;
  const base = `https://wa.me/${parsed.e164.slice(1)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
