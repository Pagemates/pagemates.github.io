# SEO in ReadMesh

The app is a single-page React app, so everything search engines need is generated as plain HTML at build time. No backend is involved, so it works on GitHub Pages.

## How it works
- `scripts/seo-content.mjs` holds the text of every static page (features, guides, how it works, about, contact, privacy, FAQ). Only describe features that exist; unbuilt ones go in the "Not available yet" list on the features page.
- `src/guides.json` lists the nine landing pages; the homepage links to them.
- `npm run seo` (runs automatically before `npm run build`) generates `public/<page>/index.html`, `pages.css`, `sitemap.xml`, `robots.txt`, `llms.txt` and the static homepage block inside `index.html`.
- `npm run check` (after a build) verifies: raw-HTML homepage content, one H1 per page, unique titles and descriptions, canonicals, Open Graph tags, valid JSON-LD, image alt text, sitemap and robots, and no broken internal links. CI runs it before every deploy.
- `.lighthouserc.json` + `.github/workflows/lighthouse.yml` run Lighthouse CI against the deployed site after each deploy (SEO must be 100, performance 0.9+).
- Reading rooms live at `/#/s/...` (a fragment crawlers never request) and the app sets `noindex, nofollow` while a room is open.

## Add or change a page
Edit `scripts/seo-content.mjs` (and `src/guides.json` for a new landing page), then `npm run build && npm run check`.

## Google Search Console
1. Add a **URL prefix** property: `https://readmesh.github.io/` (Domain properties need DNS, which `github.io` does not offer).
2. Verify with the HTML file `googlece51539bbdd201ba.html` (already deployed) or the meta tag in `index.html`.
3. **Sitemaps** > add `sitemap.xml` > Submit.
4. **URL inspection** > paste the homepage and a few guides > **Request indexing**.
5. Check **Pages** and **Enhancements** (breadcrumbs, FAQ) after a few days.
