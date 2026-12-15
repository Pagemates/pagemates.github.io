// A quiet picture of the product on the home page: one page, two readers, a shared note.
export default function HeroSheet() {
  return (
    <figure className="sheet" aria-label="Example: two readers marking the same page">
      <div className="sheet-page" aria-hidden="true">
        <p className="sheet-run">
          It is a truth universally acknowledged, that a single man in possession of a good fortune,{' '}
          <mark className="hl a">must be in want of a wife.</mark>
        </p>
        <p className="sheet-run">
          However little known the feelings or views of such a man may be on his first entering a neighbourhood,{' '}
          <mark className="hl b">this truth is so well fixed in the minds of the surrounding families</mark>, that he is considered the rightful property of some one or other of their daughters.
        </p>
        <div className="sheet-note"><i style={{ background: '#2f6fde' }} /><span><b>Ana</b> Is she being funny here, or serious?</span></div>
        <div className="sheet-note reply"><i style={{ background: '#e26b9c' }} /><span><b>Sam</b> Funny. Read the next line.</span></div>
      </div>
      <div className="sheet-rail" aria-hidden="true">
        <span className="sheet-pin" style={{ left: '18%', ['--c' as string]: '#2f6fde' }}>A</span>
        <span className="sheet-pin" style={{ left: '22%', ['--c' as string]: '#e26b9c' }}>S</span>
      </div>
    </figure>
  )
}
