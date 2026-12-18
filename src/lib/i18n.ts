/**
 * Minimal i18n scaffold. English strings are passed as the fallback so the UI
 * never depends on a dictionary being complete; adding a locale only requires
 * filling in the keys below.
 */
export type Locale = 'en';

const DICTIONARIES: Record<Locale, Record<string, string>> = {
  en: {},
};

let locale: Locale = 'en';

export const setLocale = (next: Locale): void => {
  locale = next;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
  }
};

export const getLocale = (): Locale => locale;

export const t = (key: string, fallback: string): string =>
  DICTIONARIES[locale]?.[key] ?? fallback;
