# gulfkit

Small, dependency-free TypeScript helpers for apps built for the GCC (UAE, Saudi Arabia, Oman, Qatar, Kuwait and Bahrain).

Every app built for this region ends up rewriting the same things: checking a `050` number, telling a Saudi IBAN from a UAE one, adding 5 percent VAT in one country and 15 in another, showing three decimals for Omani rials, and remembering that the UAE weekend is Saturday and Sunday while its neighbours rest on Friday and Saturday. gulfkit puts those pieces in one tested package.

- No dependencies, works in Node 18+ and modern browsers
- Typed, tree-shakeable ES modules
- Offline format checks only: nothing is sent anywhere

## Install

```bash
npm install gulfkit
```

## Phone numbers

Parses the ways people actually type GCC mobile numbers, including Arabic-Indic digits.

```ts
import { parseMobile, formatMobile, whatsappLink } from 'gulfkit';

parseMobile('050 123 4567', 'AE');
// { country: 'AE', nationalNumber: '501234567', e164: '+971501234567', isMobile: true }

parseMobile('٠٥٠١٢٣٤٥٦٧', 'AE')?.e164;          // '+971501234567'
formatMobile('+966551234567', 'national');      // '055 123 4567'
formatMobile('91234567', 'international', 'OM'); // '+968 9123 4567'
whatsappLink('0501234567', 'AE', 'Your driver is outside');
// 'https://wa.me/971501234567?text=Your%20driver%20is%20outside'
```

These are structural checks (country code, length, mobile prefix). A number can pass and still be unassigned.

## IBAN

```ts
import { validateIban, formatIban, ibanBankCode } from 'gulfkit';

validateIban('AE07 0331 2345 6789 0123 456');
// { valid: true, iban: 'AE070331234567890123456', country: 'AE' }

validateIban('AE08 0331 2345 6789 0123 456').error; // 'checksum'
formatIban('sa0380000000608010167519');             // 'SA03 8000 0000 6080 1016 7519'
ibanBankCode('AE070331234567890123456');            // '033'
```

Checks the country, the country's IBAN length and the ISO 13616 mod-97 checksum.

## Emirates ID

```ts
import { validateEmiratesId, formatEmiratesId, maskEmiratesId } from 'gulfkit';

validateEmiratesId('784-1990-1234567-6'); // { valid: true, digits: '784199012345676', year: 1990 }
formatEmiratesId('784199012345676');       // '784-1990-1234567-6'
maskEmiratesId('784199012345676');         // '784-****-****567-6'
```

Format, `784` prefix and Luhn check digit only. It does not contact any government service.

## VAT

| Country | Standard rate |
| --- | --- |
| UAE | 5% |
| Saudi Arabia | 15% |
| Oman | 5% |
| Bahrain | 10% |
| Qatar, Kuwait | no VAT in force |

```ts
import { addVat, removeVat, invoiceTotals } from 'gulfkit';

addVat(100, 'AE');    // { net: 100, vat: 5, gross: 105, rate: 0.05, currency: 'AED' }
removeVat(115, 'SA'); // { net: 100, vat: 15, gross: 115, rate: 0.15, currency: 'SAR' }

invoiceTotals([
  { quantity: 3, unitPrice: 19.99 },
  { quantity: 1, unitPrice: 50, rate: 0 }, // zero-rated line
], 'AE');
// { net: 109.97, vat: 3, gross: 112.97, rate: 0.05, currency: 'AED' }
```

Amounts are rounded to the currency's minor units (2 decimals, or 3 for OMR, KWD and BHD). Rates change: check them against your tax authority before you rely on them, and pass `rate` to override.

## Money

```ts
import { formatMoney, toMinorUnits } from 'gulfkit';

formatMoney(1234.5, 'AED');                 // 'AED 1,234.50'
formatMoney(1.5, 'OMR');                    // 'OMR 1.500'
formatMoney(10, 'SAR', { locale: 'ar-SA' }); // Arabic digits
toMinorUnits(19.99, 'AED');                 // 1999 fils
```

## Weekends, business days and time

```ts
import { isWeekend, addBusinessDays, businessDaysBetween, localTime } from 'gulfkit';

isWeekend('2026-12-18', 'AE'); // false (Friday is a working day in the UAE)
isWeekend('2026-12-18', 'SA'); // true

// Islamic holidays follow the moon sighting, so pass the dates your authority announces.
addBusinessDays('2026-12-01', 1, 'AE', { holidays: ['2026-12-02', '2026-12-03'] }); // '2026-12-04'

localTime(Date.UTC(2026, 11, 19, 22, 30), 'AE'); // { date: '2026-12-20', time: '02:30', utcOffset: '+04:00' }
```

## Arabic text helpers

```ts
import { toArabicDigits, toLatinDigits, textDirection } from 'gulfkit';

toArabicDigits('2026');    // '٢٠٢٦'
toLatinDigits('٠٥٠١٢٣');    // '050123'
textDirection('مرحبا Dubai'); // 'rtl'
```

## Country data

`COUNTRIES` holds, for each GCC state: names in English and Arabic, dial code, currency and its decimals, time zone and UTC offset, weekend days, standard VAT rate, IBAN length and national day.

## Development

```bash
npm install
npm test
npm run build
```

Corrections are very welcome, especially new mobile prefixes, rate changes and country rules. Please open an issue or a pull request with a source.

## License

MIT
