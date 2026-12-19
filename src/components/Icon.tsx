// One consistent line-icon set (24px grid, 1.75 stroke) instead of emoji, which render differently per platform.
const P: Record<string, string> = {
  back: 'M15 5l-7 7 7 7',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  back15: 'M4 12a8 8 0 108-8H8M8 1l-3 3 3 3M9 10v5M12 10h3.5M12 10v2.5h2a1.25 1.25 0 010 2.5h-2',
  fwd15: 'M20 12a8 8 0 11-8-8h4M16 1l3 3-3 3M9 10v5M12 10h3.5M12 10v2.5h2a1.25 1.25 0 010 2.5h-2',
  headphones: 'M4 15v-3a8 8 0 0116 0v3M4 15a2 2 0 012-2h1v6H6a2 2 0 01-2-2zM20 15a2 2 0 00-2-2h-1v6h1a2 2 0 002-2z',
  settings: 'M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM19.4 13a7.6 7.6 0 000-2l2-1.5-2-3.4-2.3.9a7.7 7.7 0 00-1.7-1L15 3.5h-4l-.4 2.5a7.7 7.7 0 00-1.7 1l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 000 2l-2 1.5 2 3.4 2.3-.9a7.7 7.7 0 001.7 1l.4 2.5h4l.4-2.5a7.7 7.7 0 001.7-1l2.3.9 2-3.4z',
  bookmark: 'M7 4h10v16l-5-3.5L7 20z',
  highlight: 'M4 20h6M14.5 4.5l5 5L10 19l-5 1 1-5zM12 7l5 5',
  remark: 'M4 5h16v11H9l-5 4z',
  summary: 'M6 3h9l3 3v15H6zM9 11h6M9 15h6M9 7h3',
  review: 'M5 5h14M5 12h14M5 19h9M3.5 5h.01M3.5 12h.01M3.5 19h.01',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  call: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.3a3.5 3.5 0 010 6.4M18 14a6.5 6.5 0 013.5 6',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  book: 'M4 5.5C6 4.5 9 4.5 12 6c3-1.5 6-1.5 8-.5v13c-2-1-5-1-8 .5-3-1.5-6-1.5-8-.5z M12 6v13',
  monitor: 'M3 5h18v11H3zM9 20h6M12 16v4',
  panel: 'M3 5h18v14H3zM15 5v14',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  copy: 'M8 8h11v12H8zM5 16V4h11',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  flag: 'M6 21V4M6 5h11l-2 4 2 4H6',
  plus: 'M12 5v14M5 12h14',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  zoomin: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.5-4.5M11 8v6M8 11h6',
  zoomout: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.5-4.5M8 11h6',
  fitwidth: 'M3 5v14M21 5v14M7 12h10M7 12l3-3M7 12l3 3M17 12l-3-3M17 12l-3 3',
  fitpage: 'M4 4h16v16H4zM9 9h6v6H9z',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  compress: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  textsize: 'M3 19l5-14 5 14M5 14h6M15 19l3.5-9 3.5 9M16.5 16h4',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
}

export default function Icon({ name, size = 20 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={P[name] ?? ''} />
    </svg>
  )
}
