import { describe, expect, it } from 'vitest'
import { fmtTime, sameLoc, sameSpot, shortLoc, docTypeOf } from '../api'
import { buildMark, cleanLoc } from './marks'
import { createSession } from './store'
import { handle } from './hub'

describe('audio locations', () => {
  it('formats times', () => {
    expect(fmtTime(65)).toBe('1:05')
    expect(fmtTime(3725)).toBe('1:02:05')
    expect(fmtTime(NaN)).toBe('0:00')
  })
  it('detects document types', () => {
    expect(docTypeOf('a.M4B')).toBe('audio')
    expect(docTypeOf('b.pdf')).toBe('pdf')
    expect(docTypeOf('c.epub')).toBe('epub')
    expect(docTypeOf('d.exe')).toBeNull()
  })
  it('compares moments', () => {
    const a = { kind: 'audio' as const, time: 100, label: '' }
    expect(sameLoc(a, { ...a, time: 102 })).toBe(true)
    expect(sameLoc(a, { ...a, time: 110 })).toBe(false)
    expect(sameSpot(a, { ...a, time: 125 })).toBe(true)
    expect(sameSpot(a, { ...a, time: 200 })).toBe(false)
    expect(shortLoc({ ...a, time: 3725 })).toBe('1:02:05')
  })
  it('builds audio marks and rejects bad times', () => {
    const m = buildMark({ type: 'bookmark', location: { kind: 'audio', time: 61.5, label: '1:01 of 5:00' } }, 'u')
    expect(m.location.time).toBe(61.5)
    expect(buildMark({ type: 'bookmark', location: { kind: 'audio', time: -5 as number, label: '' } }, 'u').location.time).toBe(0)
    expect(buildMark({ type: 'bookmark', location: { kind: 'audio', time: Infinity, label: '' } }, 'u').location.time).toBeUndefined()
  })
  it('cleans untrusted presenter locations', () => {
    const c = cleanLoc({ kind: 'audio', time: 12, playing: true, label: 'x', evil: '<script>' } as never)!
    expect(c).toMatchObject({ kind: 'audio', time: 12, playing: true })
    expect('evil' in c).toBe(false)
    expect(cleanLoc({ kind: 'video' } as never)).toBeNull()
  })
  it('shares the presenter position through the hub', () => {
    const s = createSession({ title: 't', docName: 'a.mp3', docType: 'audio', creator: { id: 'host', name: 'H' } })
    handle(s, 'host', { t: 'present', loc: { kind: 'audio', time: 5, playing: true, label: '0:05 of 1:00' } })
    const out = handle(s, 'host', { t: 'position', loc: { kind: 'audio', time: 9, playing: true, label: '0:09 of 1:00', junk: 1 } })
    expect(s.presenterLoc).toMatchObject({ kind: 'audio', time: 9, playing: true })
    expect(JSON.stringify(out)).not.toContain('junk')
  })
})

describe('protected room', () => {
  const mkp = (p = false) => createSession({ title: 't', docName: 'a.pdf', docType: 'pdf', creator: { id: 'host', name: 'H' }, protected: p })
  it('is off unless asked for, and is part of the snapshot', async () => {
    const { snapshot } = await import('./hub')
    expect(mkp().protected).toBe(false)
    expect((snapshot(mkp(true), 'host', []) as any).session.protected).toBe(true)
  })
  it('only the host can switch it, for everyone', () => {
    const s = mkp()
    expect(() => handle(s, 'guest', { t: 'protect.set', value: true })).toThrow(/only the host/)
    const out = handle(s, 'host', { t: 'protect.set', value: true })
    expect(s.protected).toBe(true)
    expect(out[0].msg).toEqual({ t: 'protect', value: true })
    handle(s, 'host', { t: 'protect.set', value: false })
    expect(s.protected).toBe(false)
  })
})
