// Builds blog.html and one page per post (blog-<slug>.html) from the HTML bodies in posts/.
// Add a post: drop its body in posts/<slug>.html, add a row below, run: node gen-blog.mjs && node gen-sitemap.mjs
import fs from 'node:fs';

export const POSTS = [
  { slug: 'probate-realtor-website', date: '2026-12-09', cat: 'Realtor websites',
    title: 'What a Probate Realtor Website Needs',
    desc: 'Probate sellers arrive mid-process with specific questions. What a probate realtor website needs, using a live LA and Orange County realtor site as the example.' },
  { slug: 'small-business-website-checklist', date: '2026-12-09', cat: 'Small business',
    title: 'Website Checklist for Chino Hills and OC Businesses',
    desc: 'A practical website checklist for small businesses in Chino Hills, Orange County and the Inland Empire: homepage, speed, forms, local SEO and ownership.' },
  { slug: 'website-cost', date: '2026-12-09', cat: 'Pricing',
    title: 'What Decides the Cost of a Small Business Website',
    desc: 'What moves the price of a small business website: pages, custom design, content, forms and integrations, tools, SEO and ongoing care. Plus how fixed quotes work.' },
];

const SITE = 'https://nicholasnyaung.com/';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nice = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const head = (path, title, desc, type, ld) => `<!DOCTYPE html>
<html lang="en" data-page="blog">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)} | Nicholas Nyaung</title>
  <link rel="canonical" href="${SITE}${path}" />
  <meta name="description" content="${esc(desc)}" />
  <meta name="theme-color" content="#f5efe6" />
  <script>document.documentElement.classList.add('js');</script>
  <meta property="og:type" content="${type}" />
  <meta property="og:url" content="${SITE}${path}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:image" content="${SITE}assets/og.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${SITE}assets/og.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bowlby+One&family=Caveat+Brush&family=Manrope:wght@400;500;600;700&display=swap" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap" />
  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg" />
  <link rel="stylesheet" href="styles.css?v=8" />
  <link rel="stylesheet" href="paper.css?v=5" />
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;

const SCRIPTS = `
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
  <script defer src="https://unpkg.com/lenis@1.1.14/dist/lenis.min.js"></script>
  <script src="data.js?v=9"></script>
  <script src="components.js?v=6"></script>
  <script src="app.js?v=6"></script>
  <script type="importmap">{ "imports": { "three": "https://unpkg.com/three@0.160.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/" } }</script>
  <script defer src="motion.js?v=6"></script>
  <script defer src="premium.js?v=4"></script>
  <script defer src="assistant.js?v=6"></script>
  <script defer src="interactive.js?v=4"></script>`;

const CTA = `
    <section class="cta-band">
      <div class="wrap">
        <div class="cta-card reveal">
          <span class="eyebrow" style="justify-content:center">Need a website?</span>
          <h2>Let's build <span class="brand-text">yours.</span></h2>
          <p>Tell me about your business. You'll get a plain-English plan and a fixed quote.</p>
          <div class="cta-actions">
            <a href="contact.html" class="btn btn-primary btn-lg">Start a project</a>
            <a href="services.html" class="btn btn-ghost btn-lg">See services</a>
          </div>
        </div>
      </div>
    </section>`;

const author = { '@id': SITE + '#nicholas' };

for (const p of POSTS) {
  const body = fs.readFileSync(`posts/${p.slug}.html`, 'utf8').trim();
  const path = `blog-${p.slug}.html`;
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.desc,
    datePublished: p.date, dateModified: p.date, author, publisher: { '@id': SITE + '#business' },
    image: SITE + 'assets/og.png', mainEntityOfPage: SITE + path, isPartOf: { '@id': SITE + '#site' } };
  fs.writeFileSync(path, head(path, p.title, p.desc, 'article', ld) + `
<body>
  <canvas id="hero-canvas" aria-hidden="true"></canvas>
  <main id="top">
    <section class="page-hero">
      <div class="wrap case-wrap">
        <a href="blog.html" class="case-back">&larr; All posts</a>
        <span class="eyebrow reveal">${esc(p.cat)}</span>
        <h1 class="reveal" data-d="1">${esc(p.title)}</h1>
        <p class="post-meta reveal" data-d="2">By <a href="about.html">Nicholas Nyaung</a> &middot; <time datetime="${p.date}">${nice(p.date)}</time></p>
      </div>
    </section>
    <section style="padding-top:8px">
      <div class="wrap case-wrap">
        <article class="prose reveal">
${body}
        </article>
      </div>
    </section>${CTA}
  </main>
${SCRIPTS}
</body>
</html>
`);
}

const list = POSTS.map((p) => `      <article class="post reveal">
        <div class="post-meta"><span class="post-cat">${esc(p.cat)}</span> &middot; <time datetime="${p.date}">${nice(p.date)}</time></div>
        <h2><a href="blog-${p.slug}.html">${esc(p.title)}</a></h2>
        <p>${esc(p.desc)}</p>
        <p><a href="blog-${p.slug}.html">Read the post &rarr;</a></p>
      </article>`).join('\n');

const blogLd = { '@context': 'https://schema.org', '@type': 'Blog', name: 'Nicholas Nyaung — Blog', url: SITE + 'blog.html', author,
  blogPost: POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}blog-${p.slug}.html`, datePublished: p.date })) };
fs.writeFileSync('blog.html', head('blog.html', 'Blog: Websites for Small Businesses and Realtors', 'Plain-English posts on websites for small businesses and realtors in Chino Hills, Orange County and the Inland Empire, by web developer Nicholas Nyaung.', 'website', blogLd) + `
<body>
  <canvas id="hero-canvas" aria-hidden="true"></canvas>
  <main id="top">
    <section class="page-hero">
      <div class="wrap case-wrap">
        <span class="eyebrow reveal">Blog</span>
        <h1 class="reveal" data-d="1">Websites, <span class="brand-text">explained plainly.</span></h1>
        <p class="lede reveal" data-d="2">Short posts for small-business owners and realtors who want a website that brings in work.</p>
      </div>
    </section>
    <section style="padding-top:10px">
      <div class="wrap case-wrap">
${list}
        <p class="post-note reveal">Looking for engineering notes? Read my <a href="writing.html">build notes</a>.</p>
      </div>
    </section>${CTA}
  </main>
${SCRIPTS}
</body>
</html>
`);
console.log(`BLOG OK: blog.html + ${POSTS.length} posts`);
