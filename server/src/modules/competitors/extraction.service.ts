import { AppError } from '../../lib/app-error.js';

export interface ExtractedMetadata {
  name: string | null;
  website: string | null;
  industry: string | null;
  location: string | null;
  description: string | null;
  services: string[];
  technologies: string[];
  raw: {
    title: string | null;
    metaDescription: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogSiteName: string | null;
    jsonLd: Record<string, unknown>[];
    htmlLang: string | null;
    techHints: string[];
  };
}

const TIMEOUT_MS = 8000;
const MAX_BODY_SIZE = 1_500_000; // 1.5MB
const USER_AGENT = 'MarketLens/1.0 (+https://marketlens.dev/bot)';

const TECH_PATTERNS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /__NEXT_DATA__|\/_next\/static\//, name: 'Next.js' },
  { pattern: /react\.development\.js|react\.production\.min\.js/, name: 'React' },
  { pattern: /vue\.global\.prod\.js|vue\.runtime\.esm-browser\.js/, name: 'Vue.js' },
  { pattern: /_stcore/, name: 'Streamlit' },
  { pattern: /webpack/, name: 'Webpack' },
  { pattern: /vite/, name: 'Vite' },
  { pattern: /vercel\.analytics/, name: 'Vercel Analytics' },
  { pattern: /google-analytics\.com|googletagmanager\.com/, name: 'Google Analytics' },
  { pattern: /posthog\.js/, name: 'PostHog' },
  { pattern: /mixpanel\.js/, name: 'Mixpanel' },
  { pattern: /segment\.com\/analytics\.js/, name: 'Segment' },
  { pattern: /intercom\.js/, name: 'Intercom' },
  { pattern: /hubspot\.js/, name: 'HubSpot' },
  { pattern: /stripe\.js/, name: 'Stripe' },
  { pattern: /tailwind/, name: 'Tailwind CSS' },
  { pattern: /bootstrap/, name: 'Bootstrap' },
  { pattern: /cloudflare/, name: 'Cloudflare' },
  { pattern: /netlify/, name: 'Netlify' },
  { pattern: /aws\.amazon\.com/, name: 'AWS' },
  { pattern: /firebase/, name: 'Firebase' },
  { pattern: /supabase/, name: 'Supabase' },
  { pattern: /prisma/, name: 'Prisma' },
  { pattern: /drizzle/, name: 'Drizzle ORM' },
  { pattern: /graphql/, name: 'GraphQL' },
  { pattern: /rest\.api/, name: 'REST API' },
];

function extractJsonLd(doc: Document): Record<string, unknown>[] {
  const results: Record<string, unknown>[] = [];
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const content = script.textContent?.trim();
      if (content) {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          results.push(...parsed.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null));
        } else if (typeof parsed === 'object' && parsed !== null) {
          results.push(parsed);
        }
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }
  return results;
}

function extractMetaTag(doc: Document, name: string): string | null {
  const meta = doc.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
  return meta?.getAttribute('content')?.trim() ?? null;
}

interface JsonLdExtracted {
  name: string | null;
  description: string | null;
  url: string | null;
  location: string | null;
  areaServed: string | null;
}

function extractFromJsonLd(jsonLd: Record<string, unknown>[], keys: string[]): JsonLdExtracted {
  const result: JsonLdExtracted = {
    name: null,
    description: null,
    url: null,
    location: null,
    areaServed: null,
  };

  for (const item of jsonLd) {
    const type = (item['@type'] as string | string[] | undefined);
    const types = Array.isArray(type) ? type : type ? [type] : [];

    if (types.includes('Organization') || types.includes('Corporation') || types.includes('WebSite') || types.includes('SoftwareApplication')) {
      for (const key of keys) {
        if (key in result && !result[key as keyof JsonLdExtracted] && typeof item[key] === 'string' && item[key].trim()) {
          result[key as keyof JsonLdExtracted] = item[key].trim();
        }
      }
    }
  }
  return result;
}

function detectTechnologies(html: string, scripts: HTMLScriptElement[]): string[] {
  const detected = new Set<string>();
  const combinedSrc = Array.from(scripts).map((s) => s.src).join(' ');

  for (const { pattern, name } of TECH_PATTERNS) {
    if (pattern.test(html) || pattern.test(combinedSrc)) {
      detected.add(name);
    }
  }

  return Array.from(detected).sort();
}

function cleanDescription(text: string | null): string | null {
  if (!text) return null;
  const cleaned = text
    .replace(/\s+/g, ' ')
    .replace(/[|•·]+\s*/g, ' ')
    .trim();
  return cleaned.length > 10 ? cleaned : null;
}

export async function extractFromUrl(url: string): Promise<ExtractedMetadata> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw AppError.badRequest(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      throw AppError.badRequest('URL does not return HTML content');
    }

    const text = await response.text();
    if (text.length > MAX_BODY_SIZE) {
      throw AppError.badRequest('Page content exceeds maximum size for extraction');
    }

    const { JSDOM } = await import('jsdom');
    const dom = new JSDOM(text, { url, pretendToBeVisual: true });
    const { document } = dom.window;

    const title = document.querySelector('title')?.textContent?.trim() ?? null;
    const metaDescription = extractMetaTag(document, 'description');
    const ogTitle = extractMetaTag(document, 'og:title');
    const ogDescription = extractMetaTag(document, 'og:description');
    const ogSiteName = extractMetaTag(document, 'og:site_name');
    const htmlLang = document.documentElement.getAttribute('lang') ?? null;

    const jsonLd = extractJsonLd(document);

    const jsonLdExtracted = extractFromJsonLd(jsonLd, [
      'name',
      'description',
      'url',
      'location',
      'areaServed',
    ]);

    const scripts = Array.from(document.querySelectorAll('script[src]')) as HTMLScriptElement[];
    const techHints = detectTechnologies(text, scripts);

    // Build description from best available source
    const description =
      cleanDescription(jsonLdExtracted.description) ??
      cleanDescription(ogDescription) ??
      cleanDescription(metaDescription) ??
      cleanDescription(title);

    // Build name from best available source
    let nameFromTitle: string | null = null;
    if (title) {
      const firstSection = title.split('|')[0] ?? title;
      const secondSection = firstSection.split('–')[0] ?? firstSection;
      const parts = secondSection.split('-');
      const firstPart = parts[0]?.trim();
      if (firstPart) nameFromTitle = firstPart;
    }
    const name =
      jsonLdExtracted.name ??
      ogTitle ??
      ogSiteName ??
      nameFromTitle;

    // Try to extract location from JSON-LD
    const location = jsonLdExtracted.location ?? jsonLdExtracted.areaServed ?? null;

    // Extract website from JSON-LD or use the fetched URL
    const website = jsonLdExtracted.url ?? url;

    // Services: try to infer from JSON-LD or meta keywords
    let services: string[] = [];
    const keywords = extractMetaTag(document, 'keywords');
    if (keywords) {
      services = keywords.split(',').map((k) => k.trim()).filter((k) => k.length > 1);
    }

    // Also try to extract from JSON-LD if it's a SoftwareApplication
    for (const item of jsonLd) {
      const itemType = item['@type'];
      const appCategory = item.applicationCategory;
      const isSoftwareApp =
        itemType === 'SoftwareApplication' ||
        (Array.isArray(itemType) && itemType.includes('SoftwareApplication'));
      if (isSoftwareApp && Array.isArray(appCategory)) {
        services = [...services, ...appCategory.filter((c): c is string => typeof c === 'string')];
      }
    }

    // Normalize services
    services = [...new Set(services.map((s) => s.trim()).filter((s) => s.length > 1))];

    return {
      name,
      website,
      industry: null, // Requires classification - leave null for now
      location,
      description,
      services: services.slice(0, 30),
      technologies: techHints.slice(0, 30),
      raw: {
        title,
        metaDescription,
        ogTitle,
        ogDescription,
        ogSiteName,
        jsonLd,
        htmlLang,
        techHints,
      },
    };
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof AppError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw AppError.badRequest('Request timed out while fetching the URL');
    }
    throw AppError.badRequest(`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}