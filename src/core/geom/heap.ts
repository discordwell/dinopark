/**
 * A binary min-heap of cell indices keyed by a cost in full double precision, for Dijkstra over a grid: a cell may
 * be pushed more than once (each time its cost falls) and `pop` hands each cell out once, at its least cost, then
 * never again (lazy deletion). Round twenty-one, step 5 (ii): the site's walking distances, which `route` compares
 * for equality, so the keys stay doubles (way.ts's own heap keys the nav field in singles).
 */
export class CellHeap {
  private idx: Int32Array
  private key: Float64Array
  private size = 0
  private readonly done: Uint8Array

  /** `room`: how many it holds before it first grows. */
  constructor(cells: number, room = cells) {
    this.idx = new Int32Array(Math.max(1, room))
    this.key = new Float64Array(Math.max(1, room))
    this.done = new Uint8Array(cells)
  }

  push(cell: number, cost: number): void {
    if (this.size === this.idx.length) {
      const idx = new Int32Array(this.idx.length * 2)
      idx.set(this.idx)
      const key = new Float64Array(this.key.length * 2)
      key.set(this.key)
      this.idx = idx
      this.key = key
    }
    let c = this.size++
    while (c > 0) {
      const p = (c - 1) >> 1
      if ((this.key[p] as number) <= cost) break
      this.idx[c] = this.idx[p] as number
      this.key[c] = this.key[p] as number
      c = p
    }
    this.idx[c] = cell
    this.key[c] = cost
  }

  /** The cell of least cost not yet handed out, or -1 when none is left. */
  pop(): number {
    while (this.size > 0) {
      const top = this.idx[0] as number
      const lastI = this.idx[--this.size] as number
      const lastK = this.key[this.size] as number
      let c = 0
      for (;;) {
        const l = 2 * c + 1
        if (l >= this.size) break
        const m = l + 1 < this.size && (this.key[l + 1] as number) < (this.key[l] as number) ? l + 1 : l
        if ((this.key[m] as number) >= lastK) break
        this.idx[c] = this.idx[m] as number
        this.key[c] = this.key[m] as number
        c = m
      }
      this.idx[c] = lastI
      this.key[c] = lastK
      if (this.done[top]) continue
      this.done[top] = 1
      return top
    }
    return -1
  }
}
