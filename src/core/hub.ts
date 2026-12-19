// Realtime rules, run by the host. `handle` is pure apart from mutating the session:
// it returns the messages to deliver, so it can be tested without any network.
import * as M from './marks'
import { visibleMarks, type HostSession } from './store'

export type Msg = { t: string; [k: string]: any } // JSON over the wire; fields are validated by the rule functions
/** A message and an optional filter on which participants (by id) receive it. */
export interface Out { msg: Msg; only?: (pid: string) => boolean }

export const toAll = (msg: Msg): Out => ({ msg })
export const toOne = (pid: string, msg: Msg): Out => ({ msg, only: (p) => p === pid })

export const presence = (s: HostSession, online: string[]): Out =>
  toAll({ t: 'participants', participants: Object.values(s.participants), online })

export function snapshot(s: HostSession, pid: string, online: string[]): Msg {
  return {
    t: 'state',
    session: {
      code: s.code, title: s.title, docName: s.docName, docType: s.docType,
      creatorId: s.creatorId, presenterId: s.presenterId, presenterLoc: s.presenterLoc, protected: !!s.protected,
    },
    positions: s.positions,
    participants: Object.values(s.participants),
    online,
    marks: visibleMarks(s, pid),
  }
}

type Any = any // incoming messages are untrusted JSON; every field is validated by the rule functions

export function handle(s: HostSession, pid: string, msg: Any): Out[] {
  s.lastActive = Date.now()
  switch (msg?.t) {
    case 'position': { // everyone shares position metadata; only the Presenter drives Following
      const meta = M.positionMeta(msg.loc)
      if (!meta) return []
      s.positions[pid] = meta
      const out = [toAll({ t: 'positions', positions: s.positions })]
      if (s.presenterId === pid) {
        s.presenterLoc = M.cleanLoc(msg.loc)
        out.push(toAll({ t: 'presenterLoc', loc: s.presenterLoc }))
      }
      return out
    }
    case 'present.stop': // Presenter steps back to Own pace; nobody presents
      if (s.presenterId !== pid) return []
      s.presenterId = null
      s.presenterLoc = null
      return [toAll({ t: 'presenter', presenterId: null, loc: null })]
    case 'present': // free take-over
      s.presenterId = pid
      s.presenterLoc = M.cleanLoc(msg.loc) || s.presenterLoc
      return [toAll({ t: 'presenter', presenterId: pid, loc: s.presenterLoc })]
    case 'protect.set': // only the host switches the protected room on or off, for everyone
      if (pid !== s.creatorId) throw new Error('only the host can change this')
      s.protected = !!msg.value
      return [toAll({ t: 'protect', value: s.protected })]
    case 'session.delete': // only the creator may end the session for everyone
      if (pid !== s.creatorId) throw new Error('only the creator can delete')
      return [toAll({ t: 'deleted' })]
    case 'mark.discussed': {
      const m = s.marks.find((x) => x.id === msg.id)
      if (!m) throw new Error('mark not found')
      M.setDiscussed(m, msg.value)
      return [toAll({ t: 'mark', op: 'update', mark: m })]
    }
    case 'mark.add': {
      const mark = M.buildMark(msg.mark, pid, msg.mark?.fromAssistant ? 'assistant' : 'participant')
      if (mark.parentId && !s.marks.some((m) => m.id === mark.parentId && m.type === 'remark')) throw new Error('bad parent')
      s.marks.push(mark)
      return [{ msg: { t: 'mark', op: 'add', mark }, only: (p) => mark.visibility === 'shared' || p === pid }]
    }
    case 'mark.update': {
      const m = s.marks.find((x) => x.id === msg.id)
      // visibility of an assistant-posted mark may still be flipped by its poster
      if (!m || (!M.canEdit(m, pid) && !(m.authorId === pid && !msg.patch?.text))) throw new Error('not allowed')
      const was = m.visibility
      M.applyEdit(m, msg.patch || {})
      if (was === 'shared' && m.visibility === 'private') {
        return [
          { msg: { t: 'mark', op: 'delete', ids: [m.id] }, only: (p) => p !== pid },
          toOne(pid, { t: 'mark', op: 'update', mark: m }),
        ]
      }
      return [{ msg: { t: 'mark', op: was === 'private' ? 'add' : 'update', mark: m }, only: (p) => m.visibility === 'shared' || p === pid }]
    }
    case 'mark.delete': {
      const m = s.marks.find((x) => x.id === msg.id)
      if (!m || !M.canDelete(s, m, pid)) throw new Error('not allowed')
      return [toAll({ t: 'mark', op: 'delete', ids: M.removeMark(s, m.id) })]
    }
  }
  return []
}
