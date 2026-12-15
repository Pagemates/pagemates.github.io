import { describe, expect, it } from 'vitest'
import { parseInvite } from './invite'

const UID = 'AbCdEfGhIjKlMnOpQrStUv'
describe('parseInvite', () => {
  it('parses a token and keeps the id case', () => {
    expect(parseInvite(`abc234~${UID}`)).toEqual({ code: 'ABC234', hostId: UID })
  })
  it('finds the token inside a pasted link', () => {
    expect(parseInvite(`https://pagemates.github.io/#/s/ABC234~${UID}`)).toEqual({ code: 'ABC234', hostId: UID })
  })
  it('accepts a bare code (no host id)', () => {
    expect(parseInvite(' abc234 ')).toEqual({ code: 'ABC234' })
  })
  it('rejects junk and short ids', () => {
    expect(parseInvite('hello world')).toBeNull()
    expect(parseInvite('ABC234~short')).toBeNull()
  })
})
