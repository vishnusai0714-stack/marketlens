/**
 * Normalises a display name into a stable, case-insensitive lookup key.
 * Used instead of Postgres `citext` so uniqueness works without extensions.
 */
export function toNameKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

/**
 * Accepts a public website entered with or without a scheme and returns a
 * canonical URL, or null when the value is not a valid http(s) address.
 */
export function normalizeWebsite(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (!url.hostname.includes('.')) return null;

  url.hostname = url.hostname.toLocaleLowerCase('en-US');
  url.username = '';
  url.password = '';
  url.hash = '';
  url.search = '';

  // Canonical https keeps http/https duplicates of the same site from being stored twice.
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
    if (url.port === '80') url.port = '';
  }
  if (url.port === '443') url.port = '';

  const path = url.pathname.replace(/\/+$/, '');
  return `${url.protocol}//${url.host}${path}`;
}

/** Trims tag values, collapses whitespace and removes case-insensitive duplicates. */
export function dedupeTags(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of values) {
    const value = raw.trim().replace(/\s+/g, ' ');
    if (!value) continue;
    const key = toNameKey(value);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }

  return result;
}
