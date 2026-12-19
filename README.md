# ReadMesh

Read a PDF or EPUB together: mark it up, discuss it, ask an Assistant, talk over a call.
**No server.** The host's browser is the room; everyone else connects to it directly (WebRTC, via [Trystero](https://github.com/dmotz/trystero)). Hosted as a static site on GitHub Pages.

## Use
1. Open the site, enter a name, choose a PDF/EPUB, **Create session**. Open the People tab and copy the **invite link** (one person, 24 hours by default).
2. Others open the link (or paste it into **Join**) and enter a name. The host sends them the document directly.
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
- `src/core/invite.ts`: invite token `CODE~hostKey~ticket`; `src/core/tickets.ts`: ticket rules.
- `src/net/`: `room.ts` (host/guest transport over Trystero, roles plugin for host verification), `db.ts` (IndexedDB persistence for the host).
- `src/assistant.ts`: model calls from the browser.
- `src/components/`: readers and panels.

## Deploy
Push to `main`. In the repo, **Settings > Pages > Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` tests, builds and publishes.

## TURN relay
Direct links fail on strict NATs, so configure a TURN server that relays the (already end-to-end encrypted) traffic. Providers with a free tier: Metered, Cloudflare Realtime TURN, or self-host [coturn](https://github.com/coturn/coturn).
- **Per user:** Settings > Connection relay (TURN). Stored on that device only.
- **Site-wide:** set repo variable `TURN_URLS` and secrets `TURN_USERNAME`, `TURN_CREDENTIAL`; the Pages build embeds them as `VITE_TURN_*`. They end up in the public JavaScript, so use a key with a usage cap you can rotate, never a paid account's master key.
Both sides do not need it, but it helps most when every participant has it, so prefer the site-wide setting.

## Known limits
- The host must keep the session open for others to join or sync; there is no always-on copy.
- Peers find each other through public relays (no data passes through them after connecting). Strict networks need a TURN relay; see **TURN relay** below. Without one, a few pairs may fail to connect.
- Anyone with a still-valid invite link can join, so share it only with people you trust (by default each link works once). The link carries the host's key: guests verify the host with Trystero's roles plugin, so nobody else can pose as the host. A bare 6-letter code is not enough to join.
- Ollama must be started with `OLLAMA_ORIGINS="*"` so the page may call it. Pages is HTTPS; browsers allow `http://localhost` from it, but Safari may block it.
- Call uses a Jitsi host (Settings > Call server). Public meet.jit.si may ask for a login; use your own host.
- No accounts. Identity is per browser.

## Invite links
An invite link is `CODE~hostKey~ticket`. The host key lets guests verify the host (Trystero roles); the ticket is a random 143-bit secret that the **host's browser** checks before sending anything to a new person. Tickets default to one person and 24 hours, can allow up to 25 people and expire after 15 minutes to 7 days, and can be cancelled. People already in a session can reconnect without a ticket. The room name never contains the ticket. Rules live in `src/core/tickets.ts` (with tests); enforcement is in `src/net/room.ts`.

## Protected rooms
The host can mark a room *protected* (at creation or later, in the People tab). Each reader's browser then shows a per-reader watermark (name, room code, date), hides the page while the window is not in front, and blocks copy, cut, print, save and the context menu (also inside the EPUB frame). Text selection still works so highlights do. These are **deterrents**: a browser cannot detect or stop screenshots, recording or a camera, and every guest holds the full file. Code: `src/components/ProtectedRoom.tsx`; the host-only switch is the `protect.set` rule in `src/core/hub.ts`.
