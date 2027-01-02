import { execFileSync } from 'node:child_process';

const BASE_URL = (process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');

const PUBLIC_ROUTES = ['/', '/about', '/projects', '/blog', '/resume', '/contact'];
const PRELOADER_MARKERS = [
  'data-preloading',
  'dataset.preloading',
  'portfolio:preloaded',
  'data-preloader-cover',
  'prerendering /',
];

const failures = [];

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`PASS  ${label}`);
  } else {
    console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function curlFetch(path) {
  const url = `${BASE_URL}${path}`;
  const raw = execFileSync('curl', ['-sS', '-L', '-w', '\n__CURL_STATUS__:%{http_code}', '-D', '-', url], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });

  const statusMarker = raw.lastIndexOf('\n__CURL_STATUS__:');
  const status = Number(raw.slice(statusMarker + '\n__CURL_STATUS__:'.length).trim());
  const response = raw.slice(0, statusMarker);

  // Split off the final header block when redirects occurred.
  const headerBlocks = response.split(/\r?\n\r?\n/);
  let lastHeaderIdx = 0;
  for (let i = 0; i < headerBlocks.length - 1; i++) {
    if (/^HTTP\/\d/i.test(headerBlocks[i])) {
      lastHeaderIdx = i;
    }
  }
  const rawHeaders = headerBlocks[lastHeaderIdx] ?? '';
  const body = headerBlocks.slice(lastHeaderIdx + 1).join('\n\n');

  const headers = {};
  for (const line of rawHeaders.split(/\r?\n/).slice(1)) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    headers[key] = headers[key] ? `${headers[key]}, ${val}` : val;
  }

  return { status, headers, body, url };
}

function stripTags(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function checkPublicPage(route) {
  const { status, body } = curlFetch(route);
  check(`${route} returns HTTP 200`, status === 200, `got ${status}`);

  for (const marker of PRELOADER_MARKERS) {
    check(`${route} has no "${marker}" preloader marker`, !body.includes(marker));
  }

  const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  check(`${route} has non-empty <title>`, Boolean(titleMatch && stripTags(titleMatch[1]).length > 0));

  const descMatch = body.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)
    ?? body.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
  check(`${route} has non-empty meta description`, Boolean(descMatch && descMatch[1].trim().length > 0));

  const canonicalMatch = body.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)
    ?? body.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  check(`${route} has canonical URL`, Boolean(canonicalMatch && /^https?:\/\//.test(canonicalMatch[1])));

  const h1Match = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  check(`${route} has non-empty <h1>`, Boolean(h1Match && stripTags(h1Match[1]).length > 0));

  const ldScripts = [...body.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let hasValidLd = false;
  for (const match of ldScripts) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed['@context'] === 'https://schema.org') hasValidLd = true;
    } catch {
      hasValidLd = false;
    }
  }
  check(`${route} has valid schema.org JSON-LD`, hasValidLd, `found ${ldScripts.length} script(s)`);

  // Catch CountUp rendering a zeroed placeholder instead of the real stat value in SSR HTML.
  const ariaStatMatches = [...body.matchAll(/<span[^>]*aria-label=["']([^"']*\d[^"']*)["'][^>]*>([\s\S]*?)<\/span>/gi)];
  for (const m of ariaStatMatches) {
    const label = m[1].trim();
    const text = stripTags(m[2]);
    if (text !== label) {
      check(`${route} SSR stat matches aria-label`, false, `aria-label="${label}" rendered as "${text}"`);
    }
  }

  const imgs = [...body.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingAlt = imgs.filter((tag) => !/\balt=/.test(tag));
  check(
    `${route} images all include alt attribute`,
    imgsMissingAlt.length === 0,
    imgsMissingAlt.slice(0, 2).join(' | '),
  );
}

console.log(`Checking SEO/AEO via curl against ${BASE_URL}\n`);

for (const route of PUBLIC_ROUTES) {
  checkPublicPage(route);
}

const robots = curlFetch('/robots.txt');
check('/robots.txt returns HTTP 200', robots.status === 200, `got ${robots.status}`);
check('/robots.txt allows /', /allow:\s*\//i.test(robots.body));
check('/robots.txt disallows /share/', /disallow:\s*\/share\//i.test(robots.body));
check('/robots.txt disallows /playground', /disallow:\s*\/playground/i.test(robots.body));
check('/robots.txt does not expose admin slug', !robots.body.includes('/studio-7f3c9a'));
check('/robots.txt references sitemap.xml', /sitemap:\s*https?:\/\/\S+sitemap\.xml/i.test(robots.body));

const sitemap = curlFetch('/sitemap.xml');
check('/sitemap.xml returns HTTP 200', sitemap.status === 200, `got ${sitemap.status}`);
check('/sitemap.xml contains <urlset>', sitemap.body.includes('<urlset'));
for (const route of PUBLIC_ROUTES) {
  check(`/sitemap.xml lists ${route}`, sitemap.body.includes(`${route}</loc>`));
}

// Verify one dynamic blog and one project page from the sitemap if published.
for (const prefix of ['/projects/', '/blog/']) {
  const m = sitemap.body.match(new RegExp(`<loc>https?://[^<]*(${prefix}[^<]+)</loc>`));
  if (m) checkPublicPage(m[1]);
}

const llms = curlFetch('/llms.txt');
check('/llms.txt returns HTTP 200', llms.status === 200, `got ${llms.status}`);
check(
  '/llms.txt serves plain text or markdown',
  /^text\/(plain|markdown)/i.test(llms.headers['content-type'] ?? ''),
  `content-type was "${llms.headers['content-type'] ?? ''}"`,
);
check(
  '/llms.txt contains title and links',
  llms.status === 200 && llms.body.includes('Biraj Buddhacharya') && llms.body.includes('/projects'),
);

const playground = curlFetch('/playground');
check(
  '/playground sends X-Robots-Tag noindex',
  /noindex/i.test(playground.headers['x-robots-tag'] ?? ''),
  `header was "${playground.headers['x-robots-tag'] ?? ''}"`,
);

console.log('');
if (failures.length > 0) {
  console.error(`${failures.length} SEO/AEO check(s) failed.`);
  process.exit(1);
}
console.log('All SEO/AEO curl checks passed.');
