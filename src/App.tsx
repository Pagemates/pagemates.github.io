import { useEffect, useState } from 'react'
import { getName } from './identity'
import Home from './components/Home'
import SessionView from './components/SessionView'
import SettingsDialog from './components/SettingsDialog'

const codeFromHash = () => location.hash.match(/^#\/s\/([A-Za-z0-9]{6}(?:~[A-Za-z0-9]{22})?)$/)?.[1] ?? null

export default function App() {
  const [code, setCode] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const [msg, setMsg] = useState('')

  const enter = (c: string) => { location.hash = `#/s/${c}`; setCode(c) }
  const leave = () => { history.replaceState(null, '', location.pathname); setCode(null) }

  // Opening a shared link: join automatically when a name is already saved.
  useEffect(() => {
    const c = codeFromHash()
    if (!c) return
    if (!getName()) { setMsg('Enter your name, then paste the invite link again to join.'); return }
    setCode(c)
  }, [])

  return (
    <>
      {code ? <SessionView key={code} code={code} onLeave={leave} onSettings={() => setSettings(true)} />
        : <><Home onEnter={enter} onSettings={() => setSettings(true)} />{msg && <p className="error banner">{msg}</p>}</>}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    </>
  )
}
