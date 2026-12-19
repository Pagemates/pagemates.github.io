// Post-build checks on dist/: raw-HTML SEO content, unique titles/descriptions, canonicals, JSON-LD, sitemap, robots, and broken internal links.
// Usage: npm run build && npm run check            (set SITE_URL to check a different origin's canonicals)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, relative, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const SITE = process.env.SITE_URL || 'https://readmesh.github.io'
const errors = []
const fail = (m) => errors.push(m)
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
const files = walk(root)
const htmls = files.filter((f) => f.endsWith('.html') && !/google[0-9a-f]+\.html$/.test(f))
const route = (f) => '/' + relative(root, f).replace(/index\.html$/, '').replace(/\\/g, '/')
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1]

const titles = new Map(), descs = new Map()
for (const f of htmls) {
  const h = readFileSync(f, 'utf8'), r = route(f)
  const title = h.match(/<title>([^<]*)<\/title>/)?.[1]
  const desc = [...h.matchAll(/<meta\s+name="description"[^>]*>/g)].map((m) => attr(m[0], 'content'))[0]
  const canon = h.match(/<link rel="canonical"[^>]*>/)?.[0]
  if (!title) fail(`${r}: missing <title>`); else { if (title.length > 70) fail(`${r}: title is ${title.length} chars (keep it under 70)`); if (titles.has(title)) fail(`${r}: duplicate title with ${titles.get(title)}`); titles.set(title, r) }
  if (!desc) fail(`${r}: missing meta description`); else { if (desc.length < 70 || desc.length > 200) fail(`${r}: meta description is ${desc.length} chars`); if (descs.has(desc)) fail(`${r}: duplicate description with ${descs.get(desc)}`); descs.set(desc, r) }
  if (!canon) fail(`${r}: missing canonical`); else if (attr(canon, 'href') !== SITE + r) fail(`${r}: canonical ${attr(canon, 'href')} should be ${SITE + r}`)
  const h1s = h.match(/<h1[\s>]/g) ?? []
  if (h1s.length !== 1) fail(`${r}: expected exactly one <h1>, found ${h1s.length}`)
  if (!/<meta name="robots" content="index/.test(h)) fail(`${r}: robots meta must allow indexing`)
  if (!/property="og:title"/.test(h) || !/property="og:image"/.test(h)) fail(`${r}: missing Open Graph tags`)
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); if (!j['@context'] || !j['@type']) fail(`${r}: JSON-LD missing @context/@type`) } catch (e) { fail(`${r}: invalid JSON-LD (${e.message})`) }
  }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/ alt="[^"]+"/.test(m[0])) fail(`${r}: <img> without alt text`)
  // links and assets
  for (const m of h.matchAll(/(?:href|src)="([^"#]+)(#[^"]*)?"/g)) {
    const u = m[1]
    if (/^(https?:|mailto:|data:|tel:)/.test(u)) { if (u.startsWith(SITE) && !exists(u.slice(SITE.length))) fail(`${r}: broken absolute link ${u}`); continue }
    const target = u.startsWith('/') ? u : posix.join(posix.dirname(r === '/' ? '/x' : r + 'x'), u)
    if (!exists(target)) fail(`${r}: broken link ${u}`)
  }
}
function exists(path) {
  const clean = path.split('#')[0].split('?')[0] || '/'
  const f = join(root, clean)
  return existsSync(f) && (statSync(f).isFile() || existsSync(join(f, 'index.html')))
}

// homepage content must exist in the raw HTML (before any JavaScript runs)
const home = readFileSync(join(root, 'index.html'), 'utf8')
const raw = home.replace(/<script[\s\S]*?<\/script>/g, '')
for (const [what, re] of [['H1 "ReadMesh: Be on the Same Page"', /<h1>ReadMesh: Be on the Same Page<\/h1>/], ['H2 "Read, Listen and Learn Together"', /<h2[^>]*>Read, Listen and Learn Together<\/h2>/], ['internal links to guides', /href="\/pdf-reader\/"/], ['link to privacy', /href="\/privacy\/"/]])
  if (!re.test(raw)) fail(`/: raw HTML is missing ${what}`)
if (!/WebSite/.test(home) || !/WebApplication/.test(home)) fail('/: missing WebSite or WebApplication JSON-LD')

// robots + sitemap
const robots = readFileSync(join(root, 'robots.txt'), 'utf8')
if (!/^Sitemap: .*\/sitemap\.xml$/m.test(robots)) fail('robots.txt: missing Sitemap line')
if (/^Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt: disallows everything')
const sm = readFileSync(join(root, 'sitemap.xml'), 'utf8')
if (!/^<\?xml/.test(sm) || (sm.match(/<urlset/g) ?? []).length !== 1 || (sm.match(/<url>/g) ?? []).length !== (sm.match(/<\/url>/g) ?? []).length) fail('sitemap.xml: not well-formed')
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
for (const l of locs) if (!l.startsWith(SITE) || !exists(l.slice(SITE.length) || '/')) fail(`sitemap.xml: ${l} does not exist in the build`)
for (const f of htmls) if (!locs.includes(SITE + route(f))) fail(`sitemap.xml: missing ${route(f)}`)
if (!existsSync(join(root, 'llms.txt'))) fail('llms.txt missing')

if (errors.length) { console.error(`SEO check failed (${errors.length}):\n- ` + errors.join('\n- ')); process.exit(1) }
console.log(`SEO check passed: ${htmls.length} pages, ${locs.length} sitemap URLs, unique titles and descriptions, valid JSON-LD, no broken internal links.`)
