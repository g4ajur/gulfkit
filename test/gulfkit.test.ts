import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addBusinessDays, addVat, businessDaysBetween, formatEmiratesId, formatIban, formatMobile, formatMoney,
  fromMinorUnits, getCountry, hasArabic, ibanBankCode, ibanCheckDigits, invoiceTotals, isBusinessDay,
  isGccCountry, isValidIban, isValidMobile, isWeekend, localTime, maskEmiratesId, nationalDay, parseMobile,
  removeVat, textDirection, toArabicDigits, toLatinDigits, toMinorUnits, validateEmiratesId, validateIban,
  whatsappLink,
} from '../src/index.js';

test('countries', () => {
  assert.equal(getCountry('ae').currency, 'AED');
  assert.equal(isGccCountry('OM'), true);
  assert.equal(isGccCountry('EG'), false);
  assert.throws(() => getCountry('US'));
});

test('arabic digits round trip', () => {
  assert.equal(toArabicDigits('050 123'), '٠٥٠ ١٢٣');
  assert.equal(toLatinDigits('٠٥٠١٢٣٤٥٦٧'), '0501234567');
  assert.equal(toLatinDigits('۰۵۰'), '050');
  assert.equal(hasArabic('مرحبا hello'), true);
  assert.equal(hasArabic('hello'), false);
  assert.equal(textDirection('123 مرحبا'), 'rtl');
  assert.equal(textDirection('Dubai دبي'), 'ltr');
});

test('UAE mobile numbers in many shapes', () => {
  for (const input of ['+971 50 123 4567', '00971501234567', '971501234567'.replace(/^/, '+'), '+971 (0)50-123-4567']) {
    assert.equal(parseMobile(input)?.e164, '+971501234567', input);
  }
  assert.equal(parseMobile('050 123 4567', 'AE')?.e164, '+971501234567');
  assert.equal(parseMobile('٠٥٠١٢٣٤٥٦٧', 'AE')?.e164, '+971501234567');
  assert.equal(formatMobile('0501234567', 'international', 'AE'), '+971 50 123 4567');
  assert.equal(formatMobile('+971501234567', 'national'), '050 123 4567');
  assert.equal(isValidMobile('+971 51 123 4567'), false, '51 is not a mobile prefix');
  assert.equal(isValidMobile('+971 4 123 4567'), false, 'landline');
  assert.equal(isValidMobile('0501234567'), false, 'no country given');
});

test('other GCC mobile numbers', () => {
  assert.equal(parseMobile('+966 55 123 4567')?.country, 'SA');
  assert.equal(formatMobile('0551234567', 'national', 'SA'), '055 123 4567');
  assert.equal(parseMobile('+968 9123 4567')?.country, 'OM');
  assert.equal(formatMobile('91234567', 'international', 'OM'), '+968 9123 4567');
  assert.equal(parseMobile('+974 5512 3456')?.country, 'QA');
  assert.equal(parseMobile('+965 6512 3456')?.country, 'KW');
  assert.equal(parseMobile('+973 3612 3456')?.country, 'BH');
  assert.equal(isValidMobile('+968 2412 3456'), false, 'Oman landline');
  assert.equal(isValidMobile('+1 202 555 0100'), false, 'not GCC');
});

test('whatsapp links', () => {
  assert.equal(whatsappLink('0501234567', 'AE'), 'https://wa.me/971501234567');
  assert.equal(whatsappLink('+971501234567', undefined, 'Hi there'), 'https://wa.me/971501234567?text=Hi%20there');
  assert.equal(whatsappLink('123'), null);
});

test('IBAN validation', () => {
  assert.deepEqual(validateIban('AE07 0331 2345 6789 0123 456'), { valid: true, iban: 'AE070331234567890123456', country: 'AE' });
  assert.equal(isValidIban('SA03 8000 0000 6080 1016 7519'), true);
  assert.equal(validateIban('AE08 0331 2345 6789 0123 456').error, 'checksum');
  assert.equal(validateIban('AE07 0331 2345').error, 'length');
  assert.equal(validateIban('GB82WEST12345698765432').error, 'country');
  assert.equal(validateIban('not an iban').error, 'format');
  assert.equal(formatIban('ae070331234567890123456'), 'AE07 0331 2345 6789 0123 456');
  assert.equal(ibanBankCode('AE070331234567890123456'), '033');
});

test('IBAN check digits build valid numbers for every GCC country', () => {
  const bbans: Record<string, string> = {
    AE: '0331234567890123456', SA: '80000000608010167519', OM: '0181234567890123456',
    QA: 'DOHB00001234567890ABCDEFG', KW: 'CBKU0000000000001234560101', BH: 'NBOB00001299123456',
  };
  for (const [cc, bban] of Object.entries(bbans)) {
    const iban = cc + ibanCheckDigits(cc, bban) + bban;
    assert.equal(isValidIban(iban), true, iban);
  }
});

test('Emirates ID', () => {
  assert.deepEqual(validateEmiratesId('784-1990-1234567-6'), { valid: true, digits: '784199012345676', year: 1990 });
  assert.equal(validateEmiratesId('784-1990-1234567-5').error, 'checksum');
  assert.equal(validateEmiratesId('123-1990-1234567-6').error, 'prefix');
  assert.equal(validateEmiratesId('784 1990').error, 'format');
  assert.equal(formatEmiratesId('784199012345676'), '784-1990-1234567-6');
  assert.equal(maskEmiratesId('784199012345676'), '784-****-****567-6');
});

test('VAT', () => {
  assert.deepEqual(addVat(100, 'AE'), { net: 100, vat: 5, gross: 105, rate: 0.05, currency: 'AED' });
  assert.deepEqual(addVat(100, 'SA'), { net: 100, vat: 15, gross: 115, rate: 0.15, currency: 'SAR' });
  assert.equal(addVat(100, 'QA').vat, 0);
  assert.equal(addVat(10.555, 'OM').vat, 0.528);
  const split = removeVat(105, 'AE');
  assert.equal(split.net, 100);
  assert.equal(split.vat, 5);
  assert.equal(removeVat(110, 'BH').net, 100);
  const totals = invoiceTotals([{ quantity: 3, unitPrice: 19.99 }, { quantity: 1, unitPrice: 50, rate: 0 }], 'AE');
  assert.deepEqual(totals, { net: 109.97, vat: 3, gross: 112.97, rate: 0.05, currency: 'AED' });
});

test('money formatting and minor units', () => {
  assert.equal(formatMoney(1234.5, 'AED'), 'AED\u00a01,234.50');
  assert.equal(formatMoney(1.5, 'OMR'), 'OMR\u00a01.500');
  assert.equal(formatMoney(2, 'KWD'), 'KWD\u00a02.000');
  assert.match(formatMoney(10, 'SAR', { locale: 'ar-SA' }), /[٠-٩]/);
  assert.equal(toMinorUnits(19.99, 'AED'), 1999);
  assert.equal(toMinorUnits(1.005, 'BHD'), 1005);
  assert.equal(fromMinorUnits(1500, 'OMR'), 1.5);
});

test('weekends and business days', () => {
  // 2026-12-18 is a Friday, 2026-12-19 a Saturday, 2026-12-20 a Sunday.
  assert.equal(isWeekend('2026-12-18', 'AE'), false);
  assert.equal(isWeekend('2026-12-20', 'AE'), true);
  assert.equal(isWeekend('2026-12-18', 'SA'), true);
  assert.equal(isWeekend('2026-12-20', 'SA'), false);
  assert.equal(addBusinessDays('2026-12-18', 1, 'AE'), '2026-12-21');
  assert.equal(addBusinessDays('2026-12-17', 1, 'SA'), '2026-12-20');
  assert.equal(addBusinessDays('2026-12-21', -1, 'AE'), '2026-12-18');
  assert.equal(addBusinessDays('2026-12-01', 1, 'AE', { holidays: ['2026-12-02', '2026-12-03'] }), '2026-12-04');
  assert.equal(isBusinessDay('2026-12-02', 'AE', { holidays: ['2026-12-02'] }), false);
  assert.equal(businessDaysBetween('2026-12-14', '2026-12-21', 'AE'), 5);
  assert.equal(businessDaysBetween('2026-12-21', '2026-12-14', 'AE'), -5);
  assert.equal(nationalDay('AE', 2026), '2026-12-02');
});

test('local time without a time zone database', () => {
  const instant = Date.UTC(2026, 11, 19, 22, 30);
  assert.deepEqual(localTime(instant, 'AE'), { date: '2026-12-20', time: '02:30', utcOffset: '+04:00' });
  assert.deepEqual(localTime(instant, 'SA'), { date: '2026-12-20', time: '01:30', utcOffset: '+03:00' });
});
