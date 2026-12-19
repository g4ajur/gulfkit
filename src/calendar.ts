import { COUNTRIES, type GccCountry, type Weekday } from './countries.js';

/** A calendar date as YYYY-MM-DD. */
export type IsoDate = string;

function parseIso(date: IsoDate | Date): Date {
  if (date instanceof Date) return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new RangeError(`Expected YYYY-MM-DD, got ${date}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function toIso(d: Date): IsoDate {
  return d.toISOString().slice(0, 10);
}

/** True when the date falls on the country's official weekend (Sat-Sun in the UAE, Fri-Sat elsewhere). */
export function isWeekend(date: IsoDate | Date, country: GccCountry): boolean {
  return COUNTRIES[country].weekend.includes(parseIso(date).getUTCDay() as Weekday);
}

export interface BusinessDayOptions {
  /** Extra non-working dates (public holidays) as YYYY-MM-DD. */
  holidays?: Iterable<IsoDate>;
}

/** True when the date is neither a weekend day nor one of the given holidays. */
export function isBusinessDay(date: IsoDate | Date, country: GccCountry, options: BusinessDayOptions = {}): boolean {
  const iso = toIso(parseIso(date));
  const holidays = new Set(options.holidays ?? []);
  return !isWeekend(iso, country) && !holidays.has(iso);
}

/**
 * Adds (or with a negative count, subtracts) business days, skipping the
 * country's weekend and any holidays you pass. Islamic holidays move with
 * the moon sighting each year, so pass the dates your authority announces.
 */
export function addBusinessDays(
  date: IsoDate | Date,
  days: number,
  country: GccCountry,
  options: BusinessDayOptions = {},
): IsoDate {
  const holidays = new Set(options.holidays ?? []);
  const d = parseIso(date);
  const step = days < 0 ? -1 : 1;
  let remaining = Math.abs(days);
  while (remaining > 0) {
    d.setUTCDate(d.getUTCDate() + step);
    const iso = toIso(d);
    if (!isWeekend(iso, country) && !holidays.has(iso)) remaining--;
  }
  return toIso(d);
}

/** Counts business days from `start` (exclusive) to `end` (inclusive). */
export function businessDaysBetween(
  start: IsoDate | Date,
  end: IsoDate | Date,
  country: GccCountry,
  options: BusinessDayOptions = {},
): number {
  const holidays = new Set(options.holidays ?? []);
  const a = parseIso(start);
  const b = parseIso(end);
  const sign = b >= a ? 1 : -1;
  let count = 0;
  const d = new Date(a);
  while (sign > 0 ? d < b : d > b) {
    d.setUTCDate(d.getUTCDate() + sign);
    const iso = toIso(d);
    if (!isWeekend(iso, country) && !holidays.has(iso)) count += sign;
  }
  return count;
}

/** The country's national day in a given year, as YYYY-MM-DD. Observed holidays may span extra days. */
export function nationalDay(country: GccCountry, year: number): IsoDate {
  const [month, day] = COUNTRIES[country].nationalDay;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Local wall-clock date and time in a GCC country for an instant.
 * GCC states have fixed offsets with no daylight saving, so this needs no time zone database.
 */
export function localTime(instant: Date | number, country: GccCountry): { date: IsoDate; time: string; utcOffset: string } {
  const offset = COUNTRIES[country].utcOffsetMinutes;
  const shifted = new Date((instant instanceof Date ? instant.getTime() : instant) + offset * 60_000);
  const iso = shifted.toISOString();
  const sign = offset >= 0 ? '+' : '-';
  const hh = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
  const mm = String(Math.abs(offset) % 60).padStart(2, '0');
  return { date: iso.slice(0, 10), time: iso.slice(11, 16), utcOffset: `${sign}${hh}:${mm}` };
}
