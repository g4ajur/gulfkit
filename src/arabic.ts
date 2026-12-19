const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';

/** Converts Western digits (0-9) to Arabic-Indic digits (٠-٩). Other characters are kept. */
export function toArabicDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]);
}

/**
 * Converts Arabic-Indic (٠-٩) and Eastern Arabic-Indic / Persian (۰-۹) digits to 0-9.
 * Useful before validating numbers typed on an Arabic keyboard.
 */
export function toLatinDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : EASTERN_ARABIC_INDIC.indexOf(d));
  });
}

const ARABIC_LETTER = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** True when the text contains at least one Arabic-script character. */
export function hasArabic(text: string): boolean {
  return ARABIC_LETTER.test(text);
}

/**
 * Guesses the base direction of a string from its first strong character,
 * so mixed Arabic/English UI text can be given the right `dir` attribute.
 */
export function textDirection(text: string): 'rtl' | 'ltr' {
  for (const ch of text) {
    if (ARABIC_LETTER.test(ch) || /[\u0590-\u05FF]/.test(ch)) return 'rtl';
    if (/[A-Za-z\u00C0-\u024F]/.test(ch)) return 'ltr';
  }
  return 'ltr';
}
