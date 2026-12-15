# BesideYou

Read a PDF or EPUB together: mark it up, discuss it, ask an Assistant, talk over a call.
**No server.** The host's browser is the room; everyone else connects to it directly (WebRTC, via [Trystero](https://github.com/dmotz/trystero)). Hosted as a static site on GitHub Pages.

## Use
1. Open the site, enter a name, choose a PDF/EPUB, **Create session**. Share the 6-character code (or the page link).
2. Others open the site, enter a name and the code, **Join**. The host sends them the document directly.
3. **Present** takes over as Presenter; **Follow** tracks the Presenter; reading on your own = Independent.
4. Select text, then **Highlight** or **Remark**. Bookmarks are private by default.
5. **Assistant** (Settings): Anthropic with your own key, or Ollama on your own machine. Both are called straight from your browser. It reads only the page you are on.

The host's session (file + marks) is saved in that browser (IndexedDB). Close the tab and **Resume** it later from the home page.

## Develop
```
npm ci
npm run dev      # http://localhost:5173
npm test         # host rules (src/core)
npm run build    # static site in dist/
```

## Layout
- `src/core/`: pure session rules (`marks.ts`, `hub.ts`, `store.ts`), tested with Vitest. The host runs them; guests send actions, the host applies and broadcasts. Private marks are only ever sent to their author.
- `src/net/`: `room.ts` (host/guest transport over Trystero), `db.ts` (IndexedDB persistence for the host).
- `src/assistant.ts`: model calls from the browser.
- `src/components/`: readers and panels.

## Deploy
Push to `main`. In the repo, **Settings > Pages > Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` tests, builds and publishes.

## Known limits
- The host must keep the session open for others to join or sync; there is no always-on copy.
- Peers find each other through public relays (no data passes through them after connecting). Some strict networks need a TURN relay; Trystero's defaults use public STUN only, so a few pairs may fail to connect.
- Anyone who knows the code can join, and a guest who knows it could pose as the host to other guests. Share codes only with people you trust.
- Ollama must be started with `OLLAMA_ORIGINS="*"` so the page may call it. Pages is HTTPS; browsers allow `http://localhost` from it, but Safari may block it.
- Call uses a Jitsi host (Settings > Call server). Public meet.jit.si may ask for a login; use your own host.
- No accounts. Identity is per browser.
