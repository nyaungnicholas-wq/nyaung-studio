// Technical SEO + content-rule check for every public page. Run: node seo-check.mjs
// Prints "SEO CHECK OK" or lists every problem and exits 1.
import fs from 'node:fs';

const SITE = 'https://nicholasnyaung.com/';
const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
const redirected = new Set((vercel.redirects || []).map((r) => r.source.replace(/^\//, '')));
const pages = fs.readdirSync('.').filter((f) => f.endsWith('.html'));
const noindex = (h) => /<meta[^>]+name="robots"[^>]+noindex/i.test(h);
const problems = [];
const bad = (f, m) => problems.push(`${f}: ${m}`);
const titles = new Map(), descs = new Map();

for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8');
  const visible = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  // content rules apply to every page, indexed or not
  if (/Alpaca[^<]{0,80}(account|paper)|Stock Trader V7/i.test(visible)) bad(f, 'Alpaca-derived figure in visible text');
  if (/\b(15|33|26|fifteen|thirty-three) (projects|products|builds)\b/i.test(visible)) bad(f, 'stale project count');
  for (const m of h.matchAll(/href="([^"#?]+\.html)(?:[#?][^"]*)?"/g)) {
    const t = m[1].replace(/^\//, '').replace(/^https:\/\/nicholasnyaung\.com\//, '');
    if (/^https?:/.test(t)) continue;
    if (!fs.existsSync(t)) bad(f, `broken link ${m[1]}${redirected.has(t) ? ' (redirected, but link it directly)' : ''}`);
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { bad(f, 'invalid JSON-LD'); }
  }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) bad(f, 'img without alt');
  if (f === '404.html' || noindex(h)) continue;

  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  const canon = (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  const expected = f === 'index.html' ? SITE : SITE + f;
  if (!title) bad(f, 'no title'); else {
    if (title.replace(/&amp;/g, '&').length > 70) bad(f, `title too long (${title.length})`);
    if (titles.has(title)) bad(f, `duplicate title with ${titles.get(title)}`); titles.set(title, f);
  }
  if (!desc) bad(f, 'no meta description'); else {
    if (desc.length < 70 || desc.length > 170) bad(f, `description length ${desc.length}`);
    if (descs.has(desc)) bad(f, `duplicate description with ${descs.get(desc)}`); descs.set(desc, f);
  }
  if (canon !== expected) bad(f, `canonical ${canon} (want ${expected})`);
  if ((visible.match(/<h1\b/g) || []).length !== 1) bad(f, `h1 count ${(visible.match(/<h1\b/g) || []).length}`);
  if (!/<meta property="og:title"/.test(h) || !/<meta property="og:image"/.test(h)) bad(f, 'missing og:title/og:image');
  if (!/<html[^>]+lang="en"/.test(h)) bad(f, 'no lang');
}

const sm = fs.readFileSync('sitemap.xml', 'utf8');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, '') || 'index.html');
for (const l of locs) {
  if (!fs.existsSync(l)) bad('sitemap.xml', `lists missing page ${l}`);
  else if (noindex(fs.readFileSync(l, 'utf8'))) bad('sitemap.xml', `lists noindex page ${l}`);
}
for (const f of pages) if (f !== '404.html' && !noindex(fs.readFileSync(f, 'utf8')) && !locs.includes(f)) bad('sitemap.xml', `missing ${f}`);
const robots = fs.readFileSync('robots.txt', 'utf8');
if (!/Sitemap:\s*https:\/\/nicholasnyaung\.com\/sitemap\.xml/i.test(robots)) bad('robots.txt', 'no sitemap line');
for (const r of vercel.redirects || []) if (fs.existsSync(r.source.slice(1))) bad('vercel.json', `redirect source still exists: ${r.source}`);

// every case page must be reachable by a plain link from work.html
const workHtml = fs.readFileSync('work.html', 'utf8');
for (const f of pages.filter((p) => p.startsWith('work-'))) if (!workHtml.includes(`href="${f}"`)) bad('work.html', `no crawlable link to ${f}`);

// local business signals on the homepage
const home = fs.readFileSync('index.html', 'utf8');
const ld = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const biz = ld['@graph'].find((n) => n['@type'] === 'ProfessionalService');
if (!biz || biz.address?.addressLocality !== 'Chino Hills') bad('index.html', 'ProfessionalService address is not Chino Hills');
if (!/Chino Hills/.test(home.match(/<title>[^<]*<\/title>/)[0])) bad('index.html', 'title lacks Chino Hills');

if (problems.length) { console.log(problems.join('\n')); console.log(`SEO CHECK FAILED: ${problems.length} problem(s) across ${pages.length} pages`); process.exit(1); }
console.log(`SEO CHECK OK: ${pages.length} pages, ${locs.length} sitemap URLs, ${(vercel.redirects || []).length} redirects`);
