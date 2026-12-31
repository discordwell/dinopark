/**
 * Figures that would lie on one another on the screen are drawn beside one another. By the rules a truck stops where its men can fire, and the animal walks up to it or over it: at the catch the one lay on the other, and which
 * was the animal could not be told; and people who fled were one white lump (2026-12-31). An animal is drawn where it is; the others give way to it and to each other, no farther than `most`, and go back as soon as there is
 * room. Drawing only: no rule knows of it.
 */
export interface Point { readonly x: number; readonly y: number }
/** Where its feet are, how far it goes to each side of them and how high over them, in pixels. */
export interface Body {
  readonly key: string
  readonly at: Point
  readonly half: number
  readonly high: number
  /** The farthest it is drawn from its place; 0 for one that never gives way. */
  readonly most: number
  /** Whose place it had before it was a figure of its own: men who get down begin where their truck is drawn. */
  readonly from?: string
}
export interface Apart {
  settle(bodies: readonly Body[], seconds: number): void
  /** How far from its place one is drawn. */
  of(key: string): Point
}
const NONE: Point = { x: 0, y: 0 }
/** Pixels a second one goes aside at most; rounds of pushing a picture, and as many more the first time; and how much of the way back is taken in a second. */
const PACE = 130, ROUNDS = 6, FIRST = 40, BACK = 1.2
/** Sideways is the shorter way: up and down the ground is drawn half as long. */
const SIDEWAYS = 1.7

export function createApart(): Apart {
  let off = new Map<string, Point>()
  return {
    of: (key) => off.get(key) ?? NONE,
    settle(bodies, seconds) {
      const first = off.size === 0, was = bodies.map((b) => off.get(b.key) ?? off.get(b.from ?? '') ?? NONE), back = first ? 1 : Math.exp(-BACK * seconds)
      const go = was.map((p) => ({ x: p.x * back, y: p.y * back }))
      // An animal comes last in each round: whatever the others make of it between them, it stays free.
      const pairs: (readonly [number, number])[] = [], last: (readonly [number, number])[] = []
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]!, b = bodies[j]!, room = a.half + b.half + a.most + b.most
        if (Math.abs(a.at.x - b.at.x) > room || Math.abs(a.at.y - b.at.y) > room || (a.most === 0 && b.most === 0)) continue
        ;(a.most === 0 || b.most === 0 ? last : pairs).push([i, j])
      }
      pairs.push(...last)
      for (let n = first ? FIRST : ROUNDS; n > 0; n--) for (const [i, j] of pairs) {
        const a = bodies[i]!, b = bodies[j]!, p = go[i]!, q = go[j]!, dx = b.at.x + q.x - a.at.x - p.x, sides = a.half + b.half - Math.abs(dx)
        if (sides <= 0) continue
        const ay = a.at.y + p.y, by = b.at.y + q.y, ups = Math.min(ay, by) - Math.max(ay - a.high, by - b.high)
        if (ups <= 0) continue
        const asA = b.most === 0 ? 1 : a.most === 0 ? 0 : 0.5, side = sides < ups * SIDEWAYS, by_ = side ? sides : ups, sign = (side ? dx : by - ay) < 0 ? -1 : 1, axis = side ? 'x' : 'y'
        p[axis] -= sign * by_ * asA
        q[axis] += sign * by_ * (1 - asA)
      }
      off = new Map(bodies.map((b, i) => {
        const p = go[i]!, long = Math.hypot(p.x, p.y), k = long > b.most ? b.most / long : 1, to = { x: p.x * k, y: p.y * k }, from = was[i]!, d = Math.hypot(to.x - from.x, to.y - from.y), step = first ? Infinity : PACE * seconds
        return [b.key, d > step ? { x: from.x + ((to.x - from.x) * step) / d, y: from.y + ((to.y - from.y) * step) / d } : to]
      }))
    },
  }
}
