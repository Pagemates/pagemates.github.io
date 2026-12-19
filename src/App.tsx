import { useEffect, useState } from 'react'
import { getName } from './identity'
import Home from './components/Home'
import SessionView from './components/SessionView'
import SettingsDialog from './components/SettingsDialog'

const codeFromHash = () => location.hash.match(/^#\/s\/([A-Za-z0-9]{6}(?:~[A-Za-z0-9]{22}(?:~[A-Za-z0-9]{24})?)?)$/)?.[1] ?? null

export default function App() {
  const [code, setCode] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const [invite, setInvite] = useState('') // an invite link was opened but we do not know the visitor's name yet

  const enter = (c: string) => { location.hash = `#/s/${c}`; setCode(c) }
  const leave = () => { history.replaceState(null, '', location.pathname); setCode(null) }

  // Private reading rooms must never be indexed: tell search engines so while a room is open.
  useEffect(() => {
    let m = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m) }
    const pub = m.dataset.public ?? (m.dataset.public = m.content || 'index, follow')
    m.content = code || /^#\/s\//.test(location.hash) ? 'noindex, nofollow' : pub
  }, [code])

  // Opening a shared link: join automatically when a name is already saved.
  useEffect(() => {
    const c = codeFromHash()
    if (!c) return
    if (!getName()) { setInvite(location.href); return }
    setCode(c)
  }, [])

  return (
    <>
      {code ? <SessionView key={code} code={code} onLeave={leave} onSettings={() => setSettings(true)} />
        : <><Home onEnter={enter} onSettings={() => setSettings(true)} invite={invite} /></>}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    </>
  )
}
