import { enMessages } from './en';

function lookupMessage(dict: Record<string, unknown>, key: string): string | undefined {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current !== 'object' || current === null || !(part in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Simple ICU-lite translation lookup.
 * Keeping every user-facing string behind keys readies the app for Hindi & Marathi.
 */
export function t(key: string, params?: Record<string, string | number>): string {
  const template = lookupMessage(enMessages, key) ?? key;
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const value = params[token];
    return value === undefined ? match : String(value);
  });
}

export function tError(messageKey: string): string {
  const translated = lookupMessage(enMessages, messageKey);
  return translated ?? enMessages.errors.UNKNOWN;
}
