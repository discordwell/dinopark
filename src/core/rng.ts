/** A seeded random stream. The same seed gives the same sequence on every platform. */
export interface Rng {
  /** A float in [0, 1). */
  next(): number
  /** An integer in [0, n). */
  int(n: number): number
  pick<T>(items: readonly [T, ...T[]]): T
  /**
   * An independent stream named by `label`. It depends only on this stream's seed and the
   * label: drawing from this stream before or after the fork does not change the child, and
   * drawing from the child does not change this stream.
   */
  fork(label: string): Rng
  /** The same stream from where it stands: what the one draws the other does not see. */
  copy(): Rng
}

/** sfc32 (Chris Doty-Humphrey's Small Fast Counting generator), seeded through splitmix32. */
export function createRng(seed: number): Rng {
  const key = seed >>> 0
  const seedWord = splitmix32(key)
  return stream(key, seedWord(), seedWord(), seedWord(), seedWord())
}

function stream(key: number, a: number, b: number, c: number, d: number): Rng {
  const next = (): number => {
    const t = (((a + b) | 0) + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) | 0
    return (t >>> 0) / 4294967296
  }
  const int = (n: number): number => Math.floor(next() * n)

  return {
    next,
    int,
    pick: <T>(items: readonly [T, ...T[]]): T => items[int(items.length)] as T,
    fork: (label) => createRng(hashLabel(key, label)),
    copy: () => stream(key, a, b, c, d),
  }
}

function splitmix32(state: number): () => number {
  return () => {
    state = (state + 0x9e3779b9) | 0
    let t = state ^ (state >>> 16)
    t = Math.imul(t, 0x21f0aaad)
    t ^= t >>> 15
    t = Math.imul(t, 0x735a2d97)
    return (t ^ (t >>> 15)) >>> 0
  }
}

/** FNV-1a over the label's UTF-16 code units, starting from the parent's key. */
function hashLabel(key: number, label: string): number {
  let h = (key ^ 0x811c9dc5) >>> 0
  for (let i = 0; i < label.length; i++) {
    h = Math.imul(h ^ label.charCodeAt(i), 0x01000193)
  }
  return h >>> 0
}
