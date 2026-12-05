import * as cheerio from 'cheerio';
import dns from 'dns/promises';
import net from 'net';
import type { LinkPreviewData } from '../src/types/chess';

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    parsed = new URL(normalized);
  } catch {
    throw new LinkPreviewError('INVALID_URL', 'Please enter a valid http:// or https:// website URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new LinkPreviewError('INVALID_URL', 'Only http:// and https:// URLs are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new LinkPreviewError('BLOCKED_HOST', 'Local or private network addresses cannot be previewed.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new LinkPreviewError('BLOCKED_HOST', 'Private or reserved IP addresses cannot be previewed.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) {
      throw new LinkPreviewError('UNREACHABLE', `Could not resolve hostname "${host}".`);
    }
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new LinkPreviewError('BLOCKED_HOST', 'Target hostname resolves to a restricted network address.');
      }
    }
  } catch (err) {
    if (err instanceof LinkPreviewError) throw err;
    throw new LinkPreviewError('UNREACHABLE', `Could not reach "${host}". Check the domain spelling and try again.`);
  }

  return parsed;
}

function resolveAbsoluteHttpUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || /^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

export class LinkPreviewError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function fetchLinkPreview(rawInput: string): Promise<LinkPreviewData> {
  if (!rawInput || typeof rawInput !== 'string' || rawInput.trim().length > 2048) {
    throw new LinkPreviewError('INVALID_URL', 'Please provide a valid website URL under 2048 characters.');
  }

  let currentUrl = await assertSafePublicUrl(rawInput);
  let response: Response | null = null;

  for (let redirects = 0; redirects < 4; redirects++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChessMasterLinkPreview/1.0; +https://chessmaster.app)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/*;q=0.8,*/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timer);

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          throw new LinkPreviewError('HTTP_ERROR', `Website returned redirect status ${res.status} without a destination.`);
        }
        const nextUrl = new URL(location, currentUrl.toString());
        currentUrl = await assertSafePublicUrl(nextUrl.toString());
        continue;
      }

      response = res;
      break;
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof LinkPreviewError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new LinkPreviewError('TIMEOUT', 'The website took too long to respond (8s timeout).');
      }
      throw new LinkPreviewError('UNREACHABLE', 'Unable to connect to the target website.');
    }
  }

  if (!response) {
    throw new LinkPreviewError('UNREACHABLE', 'Too many redirects while fetching the website.');
  }

  if (!response.ok) {
    throw new LinkPreviewError(
      'HTTP_ERROR',
      `Website responded with HTTP ${response.status} (${response.statusText || 'Error'}).`
    );
  }

  const finalUrl = currentUrl.toString();
  const domain = currentUrl.hostname.replace(/^www\./, '');
  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  if (contentType.startsWith('image/')) {
    return {
      url: rawInput.trim(),
      finalUrl,
      domain,
      title: currentUrl.pathname.split('/').filter(Boolean).pop() || domain,
      description: `Direct image resource hosted on ${domain}`,
      image: finalUrl,
      favicon: `${currentUrl.origin}/favicon.ico`,
      siteName: domain,
      fetchedAt: new Date().toISOString(),
    };
  }

  if (!contentType.includes('html') && !contentType.includes('xml') && !contentType.includes('text/plain')) {
    return {
      url: rawInput.trim(),
      finalUrl,
      domain,
      title: domain,
      description: `Resource (${contentType || 'unknown format'}) from ${domain}`,
      image: null,
      favicon: `${currentUrl.origin}/favicon.ico`,
      siteName: domain,
      fetchedAt: new Date().toISOString(),
    };
  }

  const reader = response.body?.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  const maxBytes = 1_500_000;
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        chunks.push(value);
        if (totalBytes >= maxBytes) {
          await reader.cancel();
          break;
        }
      }
    }
  }
  const html = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
  const $ = cheerio.load(html);

  const pickMeta = (...selectors: string[]): string => {
    for (const sel of selectors) {
      const content = $(sel).attr('content') || $(sel).text();
      if (content && content.trim()) return content.trim();
    }
    return '';
  };

  const title =
    pickMeta('meta[property="og:title"]', 'meta[name="twitter:title"]', 'meta[name="title"]') ||
    $('title').first().text().trim() ||
    domain;

  const description =
    pickMeta(
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
      'meta[name="description"]'
    ) || `Visit ${domain} to view this page.`;

  const rawImage =
    $('meta[property="og:image"]').attr('content') ||
    $('meta[property="og:image:secure_url"]').attr('content') ||
    $('meta[name="twitter:image"]').attr('content') ||
    $('meta[name="twitter:image:src"]').attr('content') ||
    $('link[rel="image_src"]').attr('href');

  const rawFavicon =
    $('link[rel="icon"]').attr('href') ||
    $('link[rel="shortcut icon"]').attr('href') ||
    $('link[rel="apple-touch-icon"]').attr('href') ||
    '/favicon.ico';

  const siteName =
    pickMeta('meta[property="og:site_name"]', 'meta[name="application-name"]') || domain;

  return {
    url: rawInput.trim(),
    finalUrl,
    domain,
    title: title.slice(0, 220),
    description: description.slice(0, 420),
    image: resolveAbsoluteHttpUrl(rawImage, finalUrl),
    favicon: resolveAbsoluteHttpUrl(rawFavicon, finalUrl),
    siteName: siteName.slice(0, 120),
    fetchedAt: new Date().toISOString(),
  };
}
