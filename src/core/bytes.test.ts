import { describe, expect, it } from 'vitest'
import { toArrayBuffer } from './bytes'

describe('toArrayBuffer', () => {
  it('returns an ArrayBuffer unchanged', () => {
    const b = new ArrayBuffer(4)
    expect(toArrayBuffer(b)).toBe(b)
  })
  it('copies exactly the bytes of a view that is a window into a bigger buffer', () => {
    const big = new Uint8Array([9, 9, 1, 2, 3, 9])
    const out = toArrayBuffer(big.subarray(2, 5))
    expect(out).toBeInstanceOf(ArrayBuffer)
    expect([...new Uint8Array(out)]).toEqual([1, 2, 3])
  })
})
