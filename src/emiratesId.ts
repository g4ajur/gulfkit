import { toLatinDigits } from './arabic.js';

export interface EmiratesIdResult {
  valid: boolean;
  /** Digits only, 15 characters, when the shape is right. */
  digits?: string;
  /** Year part of the number (usually the holder's birth year). */
  year?: number;
  error?: 'format' | 'prefix' | 'checksum';
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

/**
 * Checks the shape of a UAE Emirates ID number: 784-YYYY-NNNNNNN-C,
 * the 784 country prefix and the Luhn check digit.
 * This is an offline format check only; it does not query any government service.
 */
export function validateEmiratesId(input: string): EmiratesIdResult {
  const digits = toLatinDigits(input).replace(/[\s-]/g, '');
  if (!/^\d{15}$/.test(digits)) return { valid: false, error: 'format' };
  if (!digits.startsWith('784')) return { valid: false, digits, error: 'prefix' };
  const year = Number(digits.slice(3, 7));
  if (!luhnValid(digits)) return { valid: false, digits, year, error: 'checksum' };
  return { valid: true, digits, year };
}

export function isValidEmiratesId(input: string): boolean {
  return validateEmiratesId(input).valid;
}

/** Formats 15 digits as 784-YYYY-NNNNNNN-C, or returns null when the shape is wrong. */
export function formatEmiratesId(input: string): string | null {
  const digits = toLatinDigits(input).replace(/[\s-]/g, '');
  if (!/^\d{15}$/.test(digits)) return null;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 14)}-${digits.slice(14)}`;
}

/** Masks all but the last four digits, for receipts and logs: 784-****-****567-1. */
export function maskEmiratesId(input: string): string | null {
  const formatted = formatEmiratesId(input);
  if (!formatted) return null;
  const digits = formatted.replace(/-/g, '');
  return `784-****-****${digits.slice(11, 14)}-${digits.slice(14)}`;
}
