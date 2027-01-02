import { test, expect, type APIRequestContext } from '@playwright/test';

const PUBLIC_ROUTES = ['/', '/about', '/projects', '/blog', '/resume', '/contact'] as const;
const PRELOADER_MARKERS = [
  'data-preloading',
  'dataset.preloading',
  'portfolio:preloaded',
  'data-preloader-cover',
  'prerendering /',
] as const;

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function assertPublicSeo(request: APIRequestContext, route: string) {
  const response = await request.get(route);
  expect(response.status(), `${route} should return HTTP 200`).toBe(200);
  const body = await response.text();

  for (const marker of PRELOADER_MARKERS) {
    expect(body, `${route} should not contain "${marker}"`).not.toContain(marker);
  }

  const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  expect(Boolean(titleMatch && stripTags(titleMatch[1]).length > 0), `${route} <title>`).toBe(true);

  const descMatch =
    body.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) ??
    body.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
  expect(Boolean(descMatch && descMatch[1].trim().length > 0), `${route} meta description`).toBe(
    true,
  );

  const canonicalMatch =
    body.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i) ??
    body.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  expect(
    Boolean(canonicalMatch && /^https?:\/\//.test(canonicalMatch[1])),
    `${route} canonical URL`,
  ).toBe(true);

  const h1Match = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  expect(Boolean(h1Match && stripTags(h1Match[1]).length > 0), `${route} <h1>`).toBe(true);

  const ldScripts = [
    ...body.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  ];
  let hasValidLd = false;
  for (const match of ldScripts) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed['@context'] === 'https://schema.org') hasValidLd = true;
    } catch {
      hasValidLd = false;
    }
  }
  expect(hasValidLd, `${route} valid schema.org JSON-LD`).toBe(true);

  // Catch CountUp rendering a zeroed placeholder instead of the real stat value in SSR HTML.
  // Excludes nested-element aria-label spans (e.g. ScrollReveal word-by-word markup on /resume).
  const ariaStatMatches = [
    ...body.matchAll(/<span[^>]*aria-label=["']([^"']*\d[^"']*)["'][^>]*>([^<]*)<\/span>/gi),
  ];
  for (const m of ariaStatMatches) {
    const label = m[1].trim();
    const text = stripTags(m[2]);
    expect(text, `${route} SSR stat matches aria-label "${label}"`).toBe(label);
  }

  const imgs = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingAlt = imgs.filter((tag) => !/\balt=/.test(tag));
  expect(imgsMissingAlt, `${route} images missing alt attribute`).toEqual([]);
}

test.describe('SEO and AEO SSR checks', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} serves complete SSR SEO markup`, async ({ request }) => {
      await assertPublicSeo(request, route);
    });
  }

  test('robots.txt, sitemap.xml, llms.txt, and playground noindex header', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    const robotsBody = await robots.text();
    expect(robotsBody).toMatch(/allow:\s*\//i);
    expect(robotsBody).toMatch(/disallow:\s*\/share\//i);
    expect(robotsBody).toMatch(/disallow:\s*\/playground/i);
    expect(robotsBody).not.toContain('/studio-7f3c9a');
    expect(robotsBody).toMatch(/sitemap:\s*https?:\/\/\S+sitemap\.xml/i);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain('<urlset');
    for (const route of PUBLIC_ROUTES) {
      expect(sitemapBody).toContain(`${route}</loc>`);
    }

    // Verify one dynamic blog and one project page from the sitemap if published.
    for (const prefix of ['/projects/', '/blog/']) {
      const m = sitemapBody.match(new RegExp(`<loc>https?://[^<]*(${prefix}[^<]+)</loc>`));
      if (m) await assertPublicSeo(request, m[1]);
    }

    const llms = await request.get('/llms.txt');
    expect(llms.status()).toBe(200);
    expect(llms.headers()['content-type'] ?? '').toMatch(/^text\/(plain|markdown)/i);
    const llmsBody = await llms.text();
    expect(llmsBody).toContain('Biraj Buddhacharya');
    expect(llmsBody).toContain('/projects');

    const playground = await request.get('/playground');
    expect(playground.headers()['x-robots-tag'] ?? '').toMatch(/noindex/i);
  });
});
