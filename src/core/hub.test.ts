import { describe, expect, it } from 'vitest'
import { handle, snapshot, type Out } from './hub'
import { addParticipant, createSession } from './store'

const setup = () => {
  const s = createSession({ title: 'T', docName: 't.pdf', docType: 'pdf', creator: { id: 'host', name: 'Hana' } }, 'ABC234')
  addParticipant(s, { id: 'g1', name: 'Ravi' })
  addParticipant(s, { id: 'g2', name: 'Ravi' })
  return s
}
const loc = { kind: 'pdf' as const, page: 3, label: 'p.3' }
const recipients = (o: Out, pids: string[]) => pids.filter((p) => !o.only || o.only(p))

describe('participants', () => {
  it('suffixes duplicate names and assigns colours', () => {
    const s = setup()
    expect(s.participants.g1.label).toBe('Ravi')
    expect(s.participants.g2.label).toBe('Ravi · 2')
    expect(new Set(Object.values(s.participants).map((p) => p.color)).size).toBe(3)
  })
})

describe('marks', () => {
  it('shared marks reach everyone, private ones only the author', () => {
    const s = setup()
    const shared = handle(s, 'g1', { t: 'mark.add', mark: { type: 'remark', location: loc, text: 'hi' } })
    expect(recipients(shared[0], ['host', 'g1', 'g2'])).toEqual(['host', 'g1', 'g2'])
    const priv = handle(s, 'g1', { t: 'mark.add', mark: { type: 'bookmark', location: loc } })
    expect(recipients(priv[0], ['host', 'g1', 'g2'])).toEqual(['g1'])
    expect(snapshot(s, 'g2', []).marks).toHaveLength(1)
    expect(snapshot(s, 'g1', []).marks).toHaveLength(2)
  })
  it('rejects bad input', () => {
    const s = setup()
    expect(() => handle(s, 'g1', { t: 'mark.add', mark: { type: 'remark', location: loc, text: '  ' } })).toThrow('text required')
    expect(() => handle(s, 'g1', { t: 'mark.add', mark: { type: 'nope', location: loc } })).toThrow('bad mark type')
    expect(() => handle(s, 'g1', { t: 'mark.add', mark: { type: 'remark', location: loc, text: 'x', parentId: 'zzz' } })).toThrow('bad parent')
  })
  it('only the author edits; creator may delete any remark, deleting removes replies', () => {
    const s = setup()
    handle(s, 'g1', { t: 'mark.add', mark: { type: 'remark', location: loc, text: 'q' } })
    const id = s.marks[0].id
    handle(s, 'g2', { t: 'mark.add', mark: { type: 'remark', location: loc, text: 'a', parentId: id } })
    expect(() => handle(s, 'g2', { t: 'mark.update', id, patch: { text: 'hack' } })).toThrow('not allowed')
    expect(() => handle(s, 'g2', { t: 'mark.delete', id })).toThrow('not allowed')
    const out = handle(s, 'host', { t: 'mark.delete', id })
    expect(out[0].msg.ids).toHaveLength(2)
    expect(s.marks).toHaveLength(0)
  })
  it('making a shared mark private removes it for others', () => {
    const s = setup()
    handle(s, 'g1', { t: 'mark.add', mark: { type: 'highlight', location: loc } })
    const out = handle(s, 'g1', { t: 'mark.update', id: s.marks[0].id, patch: { visibility: 'private' } })
    expect(recipients(out[0], ['host', 'g1', 'g2'])).toEqual(['host', 'g2'])
    expect(out[0].msg.op).toBe('delete')
    expect(recipients(out[1], ['host', 'g1', 'g2'])).toEqual(['g1'])
  })
  it('private marks cannot be marked discussed', () => {
    const s = setup()
    handle(s, 'g1', { t: 'mark.add', mark: { type: 'bookmark', location: loc } })
    expect(() => handle(s, 'g2', { t: 'mark.discussed', id: s.marks[0].id, value: true })).toThrow()
  })
})

describe('presenter', () => {
  it('free take-over; only the presenter drives location; only they can stop', () => {
    const s = setup()
    handle(s, 'g1', { t: 'present', loc })
    expect(s.presenterId).toBe('g1')
    handle(s, 'g2', { t: 'position', loc: { ...loc, page: 9, label: 'p.9' } })
    expect(s.presenterLoc?.page).toBe(3)
    handle(s, 'g1', { t: 'position', loc: { ...loc, page: 5, label: 'p.5' } })
    expect(s.presenterLoc?.page).toBe(5)
    expect(handle(s, 'g2', { t: 'present.stop' })).toEqual([])
    expect(s.presenterId).toBe('g1')
    handle(s, 'g1', { t: 'present.stop' })
    expect(s.presenterId).toBeNull()
  })
})

describe('session.delete', () => {
  it('creator only', () => {
    const s = setup()
    expect(() => handle(s, 'g1', { t: 'session.delete' })).toThrow()
    expect(handle(s, 'host', { t: 'session.delete' })[0].msg.t).toBe('deleted')
  })
})
