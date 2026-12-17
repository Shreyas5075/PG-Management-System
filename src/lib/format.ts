/**
 * Pure formatters. No React, no domain imports, no side effects.
 *
 * These are the last stop before a string reaches the screen, which is why they
 * take a locale: Section 10 requires the app be i18n-ready from the start.
 */

export function formatRupees(amount: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDistance(meters: number, locale = 'en-IN'): string {
  const useKm = meters >= 1000;
  const value = useKm ? meters / 1000 : Math.round(meters / 50) * 50;
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: useKm ? 'kilometer' : 'meter',
    maximumFractionDigits: useKm ? 1 : 0,
  }).format(value);
}
