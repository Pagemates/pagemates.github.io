import { describe, expect, it } from 'vitest'
import { parseTurn } from './ice'

describe('parseTurn', () => {
  it('splits URLs and keeps only turn/turns', () => {
    const t = parseTurn('turn:a.example:3478, turns:a.example:443?transport=tcp stun:x.example:19302', ' u ', ' p ')
    expect(t).toEqual({ urls: ['turn:a.example:3478', 'turns:a.example:443?transport=tcp'], username: 'u', credential: 'p' })
  })
  it('returns null when nothing usable', () => {
    expect(parseTurn('')).toBeNull()
    expect(parseTurn('https://nope')).toBeNull()
  })
  it('omits empty credentials', () => {
    expect(parseTurn('turn:a:1')).toEqual({ urls: ['turn:a:1'], username: undefined, credential: undefined })
  })
})
