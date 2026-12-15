/** WebRTC hands binary back as a view (Uint8Array); epub.js needs a true ArrayBuffer of exactly those bytes. */
export function toArrayBuffer(v: ArrayBuffer | ArrayBufferView): ArrayBuffer {
  if (v instanceof ArrayBuffer) return v
  return (v.buffer as ArrayBuffer).slice(v.byteOffset, v.byteOffset + v.byteLength)
}
