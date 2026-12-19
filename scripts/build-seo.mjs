// Generates the static, crawlable side of the site from scripts/seo-content.mjs and src/guides.json:
//   public/<slug>/index.html, public/pages.css, public/sitemap.xml, public/robots.txt, public/llms.txt,
//   and the static homepage block inside index.html (between the seo:static markers).
// Run with `npm run seo` (it also runs automatically before `npm run build`).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE, NAV, PAGES } from './seo-content.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')
const guides = JSON.parse(readFileSync(join(root, 'src/guides.json'), 'utf8'))
const today = new Date().toISOString().slice(0, 10)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c')

/** width/height of a JPEG, so <img> reserves its space (no layout shift). */
function jpegSize(file) {
  const b = readFileSync(file)
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1]
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }
    i += 2 + b.readUInt16BE(i + 2)
  }
  throw new Error('bad jpeg ' + file)
}

const byslug = Object.fromEntries(PAGES.map((p) => [p.slug, p]))
const label = (slug) => guides.find((g) => g.slug === slug)?.name ?? byslug[slug]?.h1 ?? slug
const url = (slug) => `${SITE.url}/${slug}/`

const footer = () => `<footer class="site">
<div class="cols">
<div><h2>Guides</h2><ul>${guides.map((g) => `<li><a href="/${g.slug}/">${esc(g.name)}</a></li>`).join('')}</ul></div>
<div><h2>ReadMesh</h2><ul>${PAGES.filter((p) => p.group === 'site').map((p) => `<li><a href="/${p.slug}/">${esc(p.h1.replace(/^About ReadMesh$/, 'About').replace(/^Contact ReadMesh$/, 'Contact'))}</a></li>`).join('')}<li><a href="/">Open the app</a></li><li><a href="${SITE.repo}" rel="noopener">Source code</a></li></ul></div>
</div>
<p class="fine">${esc(SITE.name)}: ${esc(SITE.category.toLowerCase())}. ${esc(SITE.tagline)} No accounts, no analytics.</p>
</footer>`

function page(p) {
  const u = url(p.slug)
  const crumbs = [['ReadMesh', SITE.url + '/'], [p.group === 'guide' ? 'Guides' : null, null], [p.h1, u]].filter((c) => c[0] && !(c[0] === 'Guides'))
  const ld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
    { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, url: u, description: p.desc, isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url + '/' } }]
  if (p.faq) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
  let figure = ''
  if (p.image) {
    const f = join(pub, 'img', p.image + '.jpg')
    const { w, h } = jpegSize(f)
    figure = `<figure><img src="/img/${p.image}.jpg" width="${w}" height="${h}" alt="${esc(p.imageAlt)}" fetchpriority="high" decoding="async" /><figcaption>${esc(p.imageAlt)}</figcaption></figure>`
  }
  const body = p.faq ? p.qa.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('\n') + '<p>More: <a href="/privacy/">privacy</a>, <a href="/features/">features</a>, <a href="/how-it-works/">how it works</a>.</p>' : p.body
  const related = p.related?.length ? `<aside class="related" aria-labelledby="rel"><h2 id="rel">Keep exploring</h2><ul>${p.related.map((s) => `<li><a href="/${s}/">${esc(label(s))}</a></li>`).join('')}</ul></aside>` : ''
  const nav = NAV.map(([h, t]) => `<a href="${h}"${h === `/${p.slug}/` ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}" />
<link rel="canonical" href="${u}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="theme-color" content="#241B3D" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="stylesheet" href="/pages.css" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="${SITE.name}" />
<meta property="og:title" content="${esc(p.title)}" />
<meta property="og:description" content="${esc(p.desc)}" />
<meta property="og:url" content="${u}" />
<meta property="og:image" content="${SITE.url}/og-image.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(p.title)}" />
<meta name="twitter:description" content="${esc(p.desc)}" />
<meta name="twitter:image" content="${SITE.url}/og-image.png" />
${ld.map((x) => `<script type="application/ld+json">${json(x)}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site"><a class="brand" href="/">${SITE.name}</a><nav aria-label="Main">${nav}</nav></header>
<main id="main">
<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">ReadMesh</a></li><li aria-current="page">${esc(p.h1)}</li></ol></nav>
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.lead)}</p>
${figure}
${body}
${related}
<p class="cta"><a class="btn" href="/">Start a Reading Room</a> <a class="btn ghost" href="/features/">See all features</a></p>
</main>
${footer()}
</body>
</html>
`
}

// 1. pages (remove stale generated folders first)
const keep = new Set(PAGES.map((p) => p.slug))
const generated = join(root, 'scripts', '.generated.json')
if (existsSync(generated)) for (const s of JSON.parse(readFileSync(generated, 'utf8'))) if (!keep.has(s)) rmSync(join(pub, s), { recursive: true, force: true })
for (const p of PAGES) { mkdirSync(join(pub, p.slug), { recursive: true }); writeFileSync(join(pub, p.slug, 'index.html'), page(p)) }
writeFileSync(generated, JSON.stringify([...keep]))

// 2. css
writeFileSync(join(pub, 'pages.css'), `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#faf9fc;color:#241b3d;font:17px/1.65 Georgia,"Times New Roman",serif}
.skip{position:absolute;left:-999px;top:0;background:#241b3d;color:#fff;padding:8px 14px;z-index:9}.skip:focus{left:8px;top:8px}
header.site{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;padding:12px 24px;border-bottom:1px solid #e3deee;background:#fff}
.brand{font:700 20px/1 system-ui,sans-serif;color:#241b3d;text-decoration:none}
header.site nav{display:flex;flex-wrap:wrap;gap:4px 18px;font:15px system-ui,sans-serif}header.site nav a{color:#4a3f6b;text-decoration:none;padding:8px 0}header.site nav a:hover,header.site nav a[aria-current]{color:#9b2c55;text-decoration:underline}
main{max-width:46rem;margin:0 auto;padding:22px 24px 56px}h1{font-size:2.2rem;line-height:1.2;margin:.3em 0 .3em}h2{font-size:1.35rem;margin:1.7em 0 .4em}
.lead{font-size:1.25rem;color:#4a3f6b}a{color:#9b2c55}li{margin:.35em 0}
.crumbs ol{list-style:none;display:flex;gap:8px;padding:0;margin:0;font:14px system-ui,sans-serif;color:#6b6283}.crumbs li{margin:0}.crumbs li+li::before{content:"/";margin-right:8px}.crumbs a{color:#6b6283}
figure{margin:1.6em 0}figure img{display:block;width:100%;height:auto;border:1px solid #e3deee;border-radius:12px;box-shadow:0 8px 24px #241b3d1a}figcaption{font:13.5px system-ui,sans-serif;color:#6b6283;margin-top:8px}
ul.check{list-style:none;padding-left:0}ul.check li{padding-left:1.6em;position:relative}ul.check li::before{content:"\\2713";position:absolute;left:0;color:#1a7f4b;font-weight:700}
ul.soon{padding-left:1.2em}ul.soon li{color:#4a3f6b}
.related{margin-top:2.4em;padding-top:1em;border-top:1px solid #e3deee}.related h2{margin-top:.4em;font-size:1.1rem}.related ul{display:flex;flex-wrap:wrap;gap:6px 20px;padding:0;list-style:none}
.cta{margin-top:2.2em;display:flex;flex-wrap:wrap;gap:12px}.btn{display:inline-block;background:#9b2c55;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font:600 16px system-ui,sans-serif}.btn:hover{background:#7d2244}.btn.ghost{background:transparent;color:#9b2c55;border:1px solid #9b2c55}
footer.site{border-top:1px solid #e3deee;padding:26px 24px;color:#6b6283;font:14.5px system-ui,sans-serif;background:#fff}footer.site .cols{max-width:46rem;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px 56px}footer.site h2{font-size:14px;margin:0 0 6px;color:#241b3d}footer.site ul{list-style:none;margin:0;padding:0}footer.site li{margin:2px 0}footer.site a{color:#4a3f6b;display:inline-block;padding:3px 0}.fine{max-width:46rem;margin:18px auto 0;font-size:13px}
code{font:.9em ui-monospace,monospace;background:#efeaf7;padding:1px 5px;border-radius:4px}
@media (prefers-color-scheme:dark){body{background:#17121f;color:#ece8f5}header.site,footer.site{background:#1e1829;border-color:#2e2740}.brand,footer.site h2{color:#ece8f5}header.site nav a,footer.site a{color:#bdb3d6}.lead,ul.soon li{color:#bdb3d6}a{color:#f08bb0}figure img{border-color:#2e2740;box-shadow:none}.related{border-color:#2e2740}code{background:#2a2238}.btn{background:#c24274}.btn.ghost{background:transparent;color:#f08bb0;border-color:#f08bb0}.crumbs ol,.crumbs a,figcaption,.fine{color:#9d93b8}}
`)

// 3. sitemap + robots
const urls = [['/', '1.0'], ...PAGES.map((p) => [`/${p.slug}/`, p.group === 'guide' ? '0.8' : '0.7'])]
writeFileSync(join(pub, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, pr]) => `  <url><loc>${SITE.url}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(pub, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`)

// 4. llms.txt
writeFileSync(join(pub, 'llms.txt'), `# ${SITE.name}

> ${SITE.name} (product: ${SITE.product}) is a free ${SITE.category.toLowerCase()} for reading PDFs and EPUBs and listening to audiobooks together, at the same moment, with other people. One person hosts a room and shares a link; everyone reads or listens together, marks passages and replies in the margin. There are no accounts and no analytics, and no ${SITE.name} server stores files, notes or reading activity: the file travels directly from the host's browser to each guest's browser over an encrypted WebRTC peer-to-peer connection.

Important limits: the host's browser is the room, so the host must keep the tab open and the room ends when the host leaves. Peers find each other through public signaling relays and STUN servers, which can see connection metadata such as IP addresses but never contents. The optional AI Assistant (PDF and EPUB only) sends the current page's text to the provider the user chose (Anthropic with their own key, or a local Ollama). The optional Call tab uses Jitsi, so audio and video are not peer-to-peer. Files are limited to 100 MB.

## Product

- [Open the app](${SITE.url}/): start a Reading Room or join one with an invite link.
${PAGES.filter((p) => p.group === 'site').map((p) => `- [${p.h1}](${url(p.slug)}): ${p.lead}`).join('\n')}

## Guides

${guides.map((g) => `- [${g.name}](${url(g.slug)}): ${g.blurb}`).join('\n')}

## Optional

- [Source code](${SITE.repo}): the open source repository.
`)

// 5. static homepage block in index.html
const home = `<!--seo:static-->
    <main class="home">
      <header class="home-bar"><span class="brand"><b>${SITE.name}</b></span></header>
      <section class="hero"><div class="hero-copy">
        <h1>ReadMesh: Be on the Same Page</h1>
        <p class="lead">${SITE.tagline} Open a PDF, EPUB or audiobook, share a link, and read or listen at the same moment. Mark what matters and reply in the margin. Nothing is uploaded to a server: the file goes straight from your browser to theirs.</p>
        <p><a href="#explore">Explore ReadMesh</a></p>
      </div></section>
      <section class="explore" id="explore" aria-labelledby="ways">
        <h2 id="ways">Read, Listen and Learn Together</h2>
        <ul class="ways">${guides.map((g) => `<li><a href="/${g.slug}/"><b>${esc(g.name)}</b><span>${esc(g.blurb)}</span></a></li>`).join('')}</ul>
        <h2>Private by design</h2>
        <p class="explain">${SITE.name} has no accounts and no analytics, and no ${SITE.name} server stores your files, notes or reading. Your browser is the room: the document travels directly to your readers over an encrypted peer-to-peer connection. Connection helpers can see network details such as IP addresses, never your documents. <a href="/privacy/">Read exactly what is and is not private</a>.</p>
      </section>
      <footer class="home-foot"><nav aria-label="Learn more"><a href="/features/">Features</a><a href="/how-it-works/">How it works</a><a href="/privacy/">Privacy</a><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/faq/">FAQ</a><a href="${SITE.repo}" rel="noopener">Source code</a></nav></footer>
    </main>
    <!--/seo:static-->`
const idx = join(root, 'index.html')
let html = readFileSync(idx, 'utf8')
if (/<!--seo:static-->[\s\S]*?<!--\/seo:static-->/.test(html)) html = html.replace(/<!--seo:static-->[\s\S]*?<!--\/seo:static-->/, () => home)
else html = html.replace('<div id="root"></div>', () => `<div id="root">\n    ${home}\n    </div>`)
writeFileSync(idx, html)
console.log(`seo: ${PAGES.length} pages, sitemap with ${urls.length} URLs, robots.txt, llms.txt, static homepage`)
