// Content for the static, crawlable pages. Edit here, then run `npm run seo` (it also runs before every build).
// Only describe features that exist. Anything not built yet goes in `upcoming` on the features page.

export const SITE = {
  url: 'https://readmesh.github.io',
  name: 'ReadMesh',
  product: 'ReadMesh Collaborator',
  category: 'Collaborative Reading & Listening Platform',
  tagline: 'Read together. Listen together. Learn together.',
  repo: 'https://github.com/ReadMesh/readmesh.github.io',
  issues: 'https://github.com/ReadMesh/readmesh.github.io/issues',
}

export const NAV = [
  ['/', 'Open the app'], ['/features/', 'Features'], ['/how-it-works/', 'How it works'], ['/privacy/', 'Privacy'], ['/about/', 'About'], ['/faq/', 'FAQ'],
]

const CTA = 'Start a Reading Room'

export const PAGES = [
  {
    slug: 'features', group: 'site', title: 'ReadMesh Features: What Works Now and What Is Coming',
    desc: 'Everything ReadMesh can do today for PDFs, EPUBs and audiobooks, and what is still planned. Shared rooms, annotations, synchronized listening and an optional AI Assistant.',
    h1: 'ReadMesh features', lead: 'What you can use today, and what is still on the way.', image: 'home',
    imageAlt: 'The ReadMesh home page with a shared sample page and two readers',
    body: `<h2>Available now</h2>
<ul class="check">
<li><b>PDF reading:</b> zoom 50% to 400%, pinch, fit width or whole page, swipe or tap to turn pages, reading mode. <a href="/pdf-reader/">PDF reader</a></li>
<li><b>EPUB reading:</b> adjustable text size from 80% to 210%, chapter-aware positions. <a href="/epub-reader/">EPUB reader</a></li>
<li><b>Audiobook playback:</b> MP3, M4A, M4B, AAC, OGG, Opus, WAV and FLAC (as far as your browser supports them), skip 15 seconds, speed 0.75x to 2x, progress remembered on your device. <a href="/audiobook-player/">Audiobook player</a></li>
<li><b>Shared reading rooms:</b> open a room, send an invite link, read together. <a href="/collaborative-reading/">Collaborative reading</a></li>
<li><b>Synchronized listening:</b> the host presents and followers stay in step, including play and pause. <a href="/synchronized-listening/">Synchronized listening</a></li>
<li><b>Annotations:</b> bookmarks, highlights (PDF and EPUB), and remarks with replies, shared or private, plus a review list. <a href="/annotations/">Annotations</a></li>
<li><b>AI Assistant (optional):</b> summaries and explanations of the PDF or EPUB page you are on, using your own provider. <a href="/ai-reading-assistant/">AI reading</a></li>
<li><b>Voice and video call</b> in the room, through Jitsi.</li>
<li><b>Protected rooms:</b> a host switch that puts each reader's name over the page, hides the page when a window loses focus, and blocks copy, print and save. It discourages copying and cannot stop screenshots or a phone camera. <a href="/privacy/">Details</a></li>
<li><b>Controlled invites:</b> every invite link is a one-time secret. By default it works for one person and expires after 24 hours, and the host can change both, or cancel open links.</li>
<li><b>Verified hosts:</b> invite links carry the host's key so guests join the real host.</li>
</ul>
<h2>Not available yet</h2>
<p>These are planned and <b>do not exist today</b>. They are listed so nobody has to guess.</p>
<ul class="soon">
<li>AI features for audiobooks (they need a transcript, which ReadMesh does not create yet).</li>
<li>Chapter lists and chapter jumps for M4B audiobooks.</li>
<li>Streaming audio while it transfers. Today the whole file arrives before playback, up to 100 MB.</li>
<li>Sleep timer.</li>
<li>Highlighting text in a transcript.</li>
</ul>
<p>Want something prioritised? <a href="/contact/">Tell us</a>.</p>`,
  },
  {
    slug: 'pdf-reader', group: 'guide', title: 'Collaborative PDF Reader: Read PDFs Together Online',
    desc: 'Read a PDF with friends, classmates or colleagues on the same page at the same moment. Zoom, pinch, highlight and reply in the margin. Free, no sign-up, no upload to a server.',
    h1: 'Read a PDF together online', lead: 'Share one link and everyone is on the same page of the same PDF.', image: 'pdf-room',
    imageAlt: 'A PDF open in a ReadMesh room with a shared highlight and a remark in the side panel',
    body: `<h2>A shared PDF reader without the upload</h2>
<p>Most shared readers ask you to upload the file to their servers first. With ReadMesh the PDF goes from the host's browser to each reader's browser over an encrypted peer-to-peer connection. No ReadMesh server receives it.</p>
<h2>Made for reading on any screen</h2>
<p>Zoom from 50% to 400%, pinch on a phone or tablet, fit the page width or the whole page, and turn pages by swiping or tapping the edge, even while zoomed in. Reading mode hides the controls so the page gets the whole screen.</p>
<h2>Read together, your way</h2>
<ul><li><b>Own pace:</b> everyone reads freely and you can see where each reader is on the reading rail.</li><li><b>Follow:</b> stay on the page another reader is presenting.</li><li><b>Present:</b> move the whole room to the page you are discussing.</li></ul>
<h2>Highlight and reply</h2>
<p>Select text to highlight it in your own colour, or write a remark on the page. Shared marks appear for everyone as soon as they are made. See <a href="/annotations/">annotations</a>.</p>
<h2>Good to know</h2>
<p>PDFs up to 100 MB. The host keeps the tab open while others read. Read <a href="/how-it-works/">how it works</a> for the details.</p>`,
    related: ['epub-reader', 'collaborative-reading', 'annotations'],
  },
  {
    slug: 'epub-reader', group: 'guide', title: 'Read EPUB Books Together Online | ReadMesh EPUB Reader',
    desc: 'Read an EPUB book together in your browser. Everyone sees the same chapter, can resize the text to suit them, and shares highlights and margin remarks. Free and private.',
    h1: 'Read EPUB books together', lead: 'Open an EPUB, share a link, and read the same chapter side by side.', image: 'epub-room',
    imageAlt: 'An EPUB book open in a ReadMesh room with the Marks panel beside it',
    body: `<h2>Your own text size, the same book</h2>
<p>EPUB text reflows, so each reader sets the size that suits them, from 80% to 210%, without moving anyone else. Your choice is remembered on your device.</p>
<h2>Chapter-aware positions</h2>
<p>ReadMesh shows each reader's chapter and progress. Present to bring the room to the passage you are talking about, or follow someone else.</p>
<h2>Highlights and remarks</h2>
<p>Select a sentence to highlight it in your colour and add a remark the whole group can answer. A review list gathers every note in book order. See <a href="/annotations/">annotations</a>.</p>
<h2>Comfortable anywhere</h2>
<p>Tap the page edges to turn pages on a phone or tablet, tap the middle to hide the controls, and pick a light, dark or sepia theme.</p>
<h2>Please share only what you may</h2>
<p>The host's browser sends the file to the readers, so use books you have the right to share with your group: public-domain titles, your own writing, or material you have permission to circulate.</p>`,
    related: ['pdf-reader', 'book-clubs', 'annotations'],
  },
  {
    slug: 'audiobook-player', group: 'guide', title: 'Audiobook Player with Shared Listening | ReadMesh',
    desc: 'Play an audiobook in your browser with speed control, bookmarks and remembered progress, then listen together with friends in step with a presenter. MP3, M4A, M4B and more.',
    h1: 'Audiobook player for listening together', lead: 'Open an audio file, set your speed, and listen alone or in step with your group.', image: 'audiobook-room',
    imageAlt: 'The ReadMesh audiobook player with a seek bar, play button and playback speed choices',
    body: `<h2>What the player does</h2>
<ul><li>Play and pause, skip back or forward 15 seconds, and seek anywhere on the timeline.</li><li>Playback speed from 0.75x to 2x, remembered on your device.</li><li>Progress tracking: ReadMesh remembers where you stopped and resumes there next time.</li><li>Bookmarks and remarks pinned to a moment, shown as dots on the timeline.</li><li>Lock-screen and headset controls on phones, where the browser supports them.</li></ul>
<h2>Supported files</h2>
<p>MP3, M4A, M4B, AAC, OGG, Opus, WAV and FLAC, as far as your browser can play them. Files up to 100 MB. For longer audiobooks, split the file into parts.</p>
<h2>Listen together</h2>
<p>The host presses Present, readers press Follow, and everyone's playback stays within a few seconds of the presenter, including play and pause. See <a href="/synchronized-listening/">synchronized listening</a>.</p>
<h2>Honest limits</h2>
<ul><li>The whole file travels to each listener before it plays. There is no streaming yet.</li><li>No chapter list yet, and the AI Assistant needs text, so it is not available for audio. See <a href="/features/">what is coming</a>.</li></ul>`,
    related: ['synchronized-listening', 'annotations', 'features'],
  },
  {
    slug: 'collaborative-reading', group: 'guide', title: 'Collaborative Reading Rooms: Read Together in Real Time',
    desc: 'Open a private reading room for a PDF, EPUB or audiobook, share the link and read together in real time. See where everyone is and bring the room to the same place.',
    h1: 'Collaborative reading rooms', lead: 'A room is a document, a link and the people you invited.', image: 'pdf-room',
    imageAlt: 'Two readers in one ReadMesh room, with their positions shown above the document',
    body: `<h2>Start a Reading Room</h2>
<p>Choose a file, enter your name and start. Your browser becomes the room. Send the invite link to the people you want to read with.</p>
<h2>See where everyone is</h2>
<p>For PDFs, a reading rail shows each reader's page. For books and audio, each reader shows their chapter or time. You always know who is ahead.</p>
<h2>Three ways to read</h2>
<ul><li><b>Own pace</b> for independent reading.</li><li><b>Follow</b> to stay with the presenter.</li><li><b>Present</b> to lead the room.</li></ul>
<h2>Talk it through</h2>
<p>Use <a href="/annotations/">annotations</a> in the margin, or open the in-room voice and video call (Jitsi) to discuss out loud.</p>
<h2>You own the room</h2>
<p>The invite link carries the host's cryptographic key, so guests can tell they are joining the real host. It also holds a one-time ticket: the host's browser lets in only people with a valid ticket, so a link that is forwarded after it has been used or has expired does not work. The room lives in the host's browser. When the host closes the tab the room ends, and the host can reopen it later.</p>`,
    related: ['synchronized-listening', 'book-clubs', 'study-groups'],
  },
  {
    slug: 'synchronized-listening', group: 'guide', title: 'Synchronized Listening: Listen to Audiobooks Together',
    desc: 'Listen to the same audiobook at the same moment. The presenter plays, pauses and seeks, and followers stay in step. Private, peer to peer, no accounts.',
    h1: 'Synchronized listening', lead: 'Press play once and the whole room listens together.', image: 'audiobook-room',
    imageAlt: 'The host presenting an audiobook in a room with one listener following',
    body: `<h2>How it works</h2>
<ol><li>The host opens an audio file and starts a room.</li><li>Listeners join with the invite link and receive the file directly from the host.</li><li>The host presses <b>Present</b>. Listeners press <b>Follow</b>.</li><li>When the presenter plays, pauses or jumps, followers do the same.</li></ol>
<h2>How close is the sync?</h2>
<p>Positions are shared every couple of seconds and followers are pulled back only when they drift more than a few seconds, so everyone stays within a few seconds of the presenter. It is built for discussion, not for frame-accurate playback.</p>
<h2>Browser autoplay rules</h2>
<p>Some browsers block audio that starts without a tap. If that happens, ReadMesh asks listeners to press play once, and they are then in step.</p>
<h2>Leave the group any time</h2>
<p>Choose <b>Own pace</b> and the player is yours again, with your own speed and position.</p>
<p>See the full <a href="/audiobook-player/">audiobook player</a>.</p>`,
    related: ['audiobook-player', 'collaborative-reading', 'book-clubs'],
  },
  {
    slug: 'annotations', group: 'guide', title: 'Shared Annotations: Highlights, Bookmarks and Remarks',
    desc: 'Mark up PDFs, EPUBs and audiobooks together. Bookmarks, highlights and remarks with replies, shared with the room or kept private, and a review list of everything.',
    h1: 'Shared annotations', lead: 'Notes live where the idea is, and everyone can answer them.', image: 'pdf-room',
    imageAlt: 'A highlighted sentence and a remark with the author, shown in the Marks panel',
    body: `<h2>Four kinds of marks</h2>
<ul><li><b>Bookmarks</b> to save a place. Private by default.</li><li><b>Highlights</b> on selected text in PDFs and EPUBs, in each reader's own colour.</li><li><b>Remarks</b> with threaded replies, on a page, chapter or moment of audio.</li><li><b>Summaries</b> of a page, a section or the whole document.</li></ul>
<h2>Shared or private</h2>
<p>Every mark can be shared with the room or kept to yourself. Private marks are never sent to anyone else, and you can flip a mark either way later.</p>
<h2>Review everything</h2>
<p>The Review tab lists every mark in document order, so a group can walk through the remarks it has not discussed yet and tick them off.</p>
<h2>On audiobooks</h2>
<p>Bookmarks and remarks attach to a time. They show as dots on the timeline and jump there when selected. Highlights need text, so they apply to PDFs and EPUBs.</p>`,
    related: ['pdf-reader', 'study-groups', 'ai-reading-assistant'],
  },
  {
    slug: 'ai-reading-assistant', group: 'guide', title: 'AI Reading Assistant for PDFs and EPUBs | ReadMesh',
    desc: 'An optional AI Assistant that summarizes and explains the page you are reading. Off by default, uses your own Anthropic key or a local Ollama model. See exactly what data leaves your device.',
    h1: 'AI reading assistant', lead: 'Ask about the page you are on. Off until you turn it on.', image: 'pdf-room',
    imageAlt: 'The ReadMesh side panel with its Assistant tab next to a PDF page',
    body: `<h2>What it does</h2>
<p>For PDFs and EPUBs, the Assistant can summarize the current page, explain a hard passage and answer a question about it. You can post an answer to the room as a summary or remark.</p>
<h2>What data leaves your device</h2>
<p>This is the only part of ReadMesh that sends reading text to a third party, and only after you set it up and press a button:</p>
<ul><li><b>Anthropic:</b> the text of the current page and your question go straight from your browser to the Anthropic API with the key you provide. ReadMesh has no server in between.</li><li><b>Ollama on your device:</b> the text goes to a model running on your own computer. Nothing leaves your machine.</li></ul>
<p>Your key is stored in your browser only. The Assistant reads only the page you are on, not the whole document. If you never open Settings and add a key or model, nothing is sent.</p>
<h2>Limits</h2>
<ul><li>Audiobooks have no text yet, so the Assistant is not available for audio.</li><li>AI answers can be wrong. Check anything important against the source.</li></ul>
<p>More in the <a href="/privacy/">privacy page</a>.</p>`,
    related: ['pdf-reader', 'study-groups', 'annotations'],
  },
  {
    slug: 'book-clubs', group: 'guide', title: 'Online Book Club Software, Free and Private | ReadMesh',
    desc: 'Run an online book club where everyone reads the same chapter at the same moment. Share an EPUB, PDF or audiobook by link and discuss in the margin, with no platform in between.',
    h1: 'Run an online book club', lead: 'Same book, same moment, margin notes everyone sees. No platform, no feed.', image: 'epub-room',
    imageAlt: 'A book open in a ReadMesh room with the discussion panel on the right',
    body: `<h2>Read along with your community</h2>
<p>Pick a book you may share as an EPUB, PDF or audiobook, open a room and send the link. Members join in their browsers and read or listen alongside you. No sign-up for anyone.</p>
<h2>Discuss in the margin</h2>
<p>Highlight a passage and leave a remark. Replies stay attached to the page, so the conversation happens where the idea is, not in a chat you have to scroll back through.</p>
<h2>Keep the club in step</h2>
<p>Use Present to bring everyone to the paragraph you are discussing, or let members read at their own pace and watch the reading rail to see who is where.</p>
<h2>Review before the meeting</h2>
<p>The review list collects every remark in book order. Tick off the ones you have discussed.</p>
<h2>Share responsibly</h2>
<p>Use books you have the right to share with your group, such as public-domain titles, your own work or material you have permission to circulate.</p>`,
    related: ['epub-reader', 'audiobook-player', 'collaborative-reading'],
  },
  {
    slug: 'study-groups', group: 'guide', title: 'Study Group Reading Tool: Read, Annotate, Discuss',
    desc: 'Read a paper, chapter or recording together with your study group. Annotate in the margin, ask questions in place, and review every note afterwards. Free, private, no accounts.',
    h1: 'A reading tool for study groups', lead: 'Read the same text, ask questions on the page, and review the notes together.', image: 'pdf-room',
    imageAlt: 'A study group reading a document with highlights and questions in the margin',
    body: `<h2>Questions where they arise</h2>
<p>Highlight the line you do not understand and ask about it right there. Anyone can reply in the thread.</p>
<h2>Teach from one page</h2>
<p>A tutor or group leader can Present so every learner's view moves to the page being explained, then let everyone return to their own pace.</p>
<h2>Revise from the notes</h2>
<p>The review list gathers all highlights and remarks in order. Summaries of a page, section or the whole text can be written and shared.</p>
<h2>On any device</h2>
<p>Learners open a link on a phone, tablet or laptop and join with a name. Nothing to install and no accounts to manage.</p>
<h2>An optional helper</h2>
<p>The <a href="/ai-reading-assistant/">AI Assistant</a> can explain a difficult passage. It is off by default and the <a href="/privacy/">privacy page</a> states exactly what it sends.</p>`,
    related: ['annotations', 'ai-reading-assistant', 'pdf-reader'],
  },
  {
    slug: 'how-it-works', group: 'site', title: 'How ReadMesh Works: Peer-to-Peer Reading Rooms',
    desc: 'ReadMesh turns your browser into a private reading room. Open a PDF, EPUB or audiobook, share a link and read together over an encrypted peer-to-peer connection. No accounts, no analytics.',
    h1: 'How ReadMesh works', lead: 'A reading room that lives in your browser, with no server in the middle.', image: 'home',
    imageAlt: 'The ReadMesh home page where a session is started',
    body: `<h2>1. Open a document</h2><p>Choose a PDF, EPUB or audio file and start a Reading Room. Your browser becomes the room: it keeps the file, the marks and the list of readers.</p>
<h2>2. Share the invite link</h2><p>The link carries your browser's cryptographic key, so guests only join your real room and not an impostor's. It also carries a one-time ticket. By default the link works for one person and expires after 24 hours. You can allow a few more people, shorten the time, or cancel open links at any moment.</p>
<h2>3. Read or listen at the same moment</h2><p>Guests receive the file straight from your browser over an encrypted WebRTC peer-to-peer connection, then read at their own pace, follow, or let the host present.</p>
<h2>4. Mark and discuss</h2><p>Add bookmarks, highlights and remarks. Share them with the room or keep them private.</p>
<h2>How peers find each other</h2>
<p>Browsers need a way to introduce themselves. ReadMesh uses public signaling relays (Nostr) and STUN servers for that. They can see connection details such as IP addresses and the room identifier, but never your documents or notes. If a network blocks direct connections, an optional TURN relay can carry the encrypted traffic.</p>
<h2>What this means for you</h2>
<ul><li>No account and no sign-in.</li><li>No analytics and no database of your reading.</li><li>The host keeps the tab open. The room ends when the host leaves.</li></ul>
<p>The exact list of what is and is not private is on the <a href="/privacy/">privacy page</a>.</p>`,
    related: ['collaborative-reading', 'features', 'privacy'],
  },
  {
    slug: 'about', group: 'site', title: 'About ReadMesh: A Collaborative Reading and Listening Platform',
    desc: 'ReadMesh Collaborator is a free, open source, private platform for reading and listening together. It runs in your browser with no accounts and no analytics.',
    h1: 'About ReadMesh', lead: 'Read together. Listen together. Learn together.',
    body: `<h2>What it is</h2>
<p><b>ReadMesh</b> is the brand. <b>ReadMesh Collaborator</b> is the product: a collaborative reading and listening platform for PDFs, EPUBs and audiobooks. People read the same page, or listen at the same moment, and mark up what matters together.</p>
<h2>Why it exists</h2>
<p>Reading together usually means making an account and handing your files and habits to a platform. ReadMesh is built on the opposite idea: your browser is the room, your file goes straight to the people you invite, and there is no ReadMesh server collecting anything.</p>
<h2>What it is not</h2>
<ul><li>Not a library. ReadMesh does not host books or audio. You bring the file.</li><li>Not a social network. There are no profiles, feeds or accounts.</li><li>Not anonymous. Connection helpers can see network details. The <a href="/privacy/">privacy page</a> explains.</li></ul>
<h2>Open source and free</h2>
<p>ReadMesh is free to use and its code is public at <a href="${SITE.repo}" rel="noopener">${SITE.repo.replace('https://', '')}</a>. It is hosted on GitHub Pages.</p>
<h2>Learn more</h2>
<p><a href="/features/">Features</a>, <a href="/how-it-works/">how it works</a>, <a href="/faq/">FAQ</a> and <a href="/contact/">contact</a>.</p>`,
  },
  {
    slug: 'contact', group: 'site', title: 'Contact ReadMesh: Questions, Bugs and Ideas',
    desc: 'Ask a question, report a bug or suggest a feature for ReadMesh. The project is open source and handled through public GitHub issues.',
    h1: 'Contact ReadMesh', lead: 'Questions, bugs and ideas are all welcome.',
    body: `<h2>Open an issue on GitHub</h2>
<p>ReadMesh is an open source project and does not have a support inbox. The best way to reach us is a public issue: <a href="${SITE.issues}" rel="noopener">github.com/ReadMesh/readmesh.github.io/issues</a>. You need a free GitHub account.</p>
<h2>What to include</h2>
<ul><li>What you expected and what happened.</li><li>Your browser and device (for example, Safari on iPad).</li><li>The type and rough size of the file, if it is about reading or listening. Please do not attach private documents.</li></ul>
<h2>Security concerns</h2>
<p>If you find a security problem, please open an issue that describes the area affected without posting exploit details, and say that you would like a private channel.</p>
<h2>Before you write</h2>
<p>The <a href="/faq/">FAQ</a> and <a href="/features/">features</a> page answer the most common questions, including what is not built yet.</p>`,
  },
  {
    slug: 'privacy', group: 'site', title: 'Privacy: What ReadMesh Does and Does Not See',
    desc: 'ReadMesh has no accounts, no analytics and no server that stores your files, notes or reading. Here is exactly what stays private, what connection helpers can see, and what the optional AI sends.',
    h1: 'Privacy: what ReadMesh does and does not see', lead: 'Plain facts, including the limits.',
    body: `<h2>What ReadMesh does not do</h2>
<ul><li>No accounts or sign-in.</li><li>No analytics or tracking scripts.</li><li>No ReadMesh server that receives or stores your documents, audio, marks or reading activity.</li></ul>
<h2>How your file travels</h2>
<p>The host's browser sends the file directly to each guest's browser over an encrypted WebRTC peer-to-peer connection. The host keeps the session in their own browser storage. Settings such as zoom, text size and playback speed stay on your device.</p>
<h2>What connection helpers can see</h2>
<p>To find each other, browsers use public signaling relays and STUN servers. They can see connection metadata such as IP addresses and the room identifier. They cannot read documents, audio or notes. If your network blocks direct connections, an optional TURN relay can carry the traffic, still encrypted between the readers.</p>
<h2>Optional features that involve third parties</h2>
<ul>
<li><b>AI Assistant:</b> off until you add a key or choose a model. When you use it, the text of the page you are on and your question go to the provider you chose: Anthropic (directly from your browser, using your own key) or Ollama running on your own device. Nothing is sent unless you press a button. Not available for audio.</li>
<li><b>Call:</b> uses Jitsi, so voice and video go through Jitsi's servers, not the peer-to-peer link. Only if you start a call.</li>
</ul>
<h2>Protected rooms: what they do and do not do</h2>
<p>A host can switch on a protected room. Every reader's browser then puts that reader's name, the room code and the date faintly over the page (so a leaked capture shows who made it), hides the page while the window is not in front, and blocks copy, cut, print, save and the context menu. This <b>discourages</b> copying. A web page cannot detect or stop screenshots, screen recording or a photo of the screen, and every reader's browser holds the full file, so a determined reader can still copy it. Readers see a "Protected" label and a note on what it means.</p>
<h2>Hosting</h2>
<p>This website is served by GitHub Pages. Like any web host, GitHub can see ordinary request information for the pages. Fonts are served from this site, not from a third party.</p>
<h2>Search engines</h2>
<p>Only the public pages of this site are meant to be indexed. Reading rooms live at addresses that carry a <code>#</code> fragment, which search engines never request, and the app marks room views as not to be indexed. Your documents are never part of the site.</p>
<h2>Questions</h2>
<p>See the <a href="/faq/">FAQ</a>, <a href="/how-it-works/">how it works</a> or <a href="/contact/">contact</a>.</p>`,
  },
  {
    slug: 'faq', group: 'site', title: 'ReadMesh FAQ: Accounts, Files, Audiobooks, Privacy and Devices',
    desc: 'Answers about ReadMesh: no accounts, how files travel, supported PDF, EPUB and audio formats, synchronized listening, the AI Assistant, devices and what is private.',
    h1: 'Frequently asked questions', lead: 'Short answers about reading and listening together with ReadMesh.', faq: true,
    qa: [
      ['Do I need an account to use ReadMesh?', 'No. There are no accounts. Enter a name, open a document and share the link.'],
      ['Is my file uploaded to a server?', 'No ReadMesh server receives your file. It goes from the host\'s browser directly to each guest\'s browser over an encrypted peer-to-peer connection.'],
      ['What file types can I use?', 'PDF and EPUB files, and audio files in MP3, M4A, M4B, AAC, OGG, Opus, WAV or FLAC format (as far as your browser can play them), up to 100 MB each.'],
      ['Can we listen to an audiobook together?', 'Yes. The host presses Present and listeners press Follow. Playback, pauses and seeks are shared, and everyone stays within a few seconds of the presenter.'],
      ['Does the AI Assistant work on audiobooks?', 'Not yet. It needs text, and ReadMesh does not create transcripts yet. It works on PDFs and EPUBs.'],
      ['What happens when the host closes the tab?', 'The room ends, because the host\'s browser is the room. Guests can rejoin when the host reopens the session.'],
      ['Can I use ReadMesh on my phone or tablet?', 'Yes. It supports pinch zoom, swipe or edge-tap page turns, a reading mode that hides the controls, and a touch-friendly audio player.'],
      ['Can someone else reuse my invite link?', 'By default no. A link works for one person and expires after 24 hours. The host can allow up to 25 people, choose a shorter time, or cancel open links. People already in the session stay in.'],
      ['Can ReadMesh stop screenshots?', 'No, and no website can. Browsers give a page no way to detect or block screenshots, screen recording or a phone camera. A host can switch on a protected room, which watermarks each reader\'s name over the page, hides the page when the window loses focus, and blocks copy and print. That discourages copying and helps trace leaks. It does not prevent them.'],
      ['Is ReadMesh free?', 'Yes. It is free to use and open source.'],
      ['Is everything completely anonymous?', 'No. Public signaling relays and STUN servers can see connection details such as IP addresses, though never your documents or notes. The privacy page has the full picture.'],
      ['What does the AI Assistant send, and where?', 'Only after you set it up and press a button, it sends the text of the page you are on and your question to Anthropic (with your own key) or to Ollama on your own computer.'],
      ['Where can I report a bug or ask for a feature?', 'On the public GitHub issues page, linked from the contact page.'],
    ],
  },
]
