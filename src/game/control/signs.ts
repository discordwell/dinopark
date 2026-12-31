/**
 * Where the plates with names and numbers stand on the map. Each stands over what it belongs to, or beside or under it where something is there already, and then a thin line leads to it. None lies on a figure or on another
 * plate as long as there is room; one that has a place keeps it till another is clearly better, and goes there and does not jump. At the catch a name, two clocks, a number of darts and a truck's numeral had shared some
 * sixty pixels (2026-12-31).
 */
import type { Point } from './apart.ts'

export interface Rect { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
/** `of`: what it belongs to, which it never covers. `likes`: on which side of it it stands where there is room. */
export interface Sign { readonly key: string; readonly w: number; readonly h: number; readonly of: Rect; readonly likes?: 'over' | 'under' }
/** Something that is to stay seen, and how much it matters: an animal 3, a truck 2, somebody in the crowd a third. */
export interface Full extends Rect { readonly weighs: number }
/** Its upper left corner; `led`: it does not stand close by what it belongs to. */
export interface Laid extends Point { readonly led: boolean }

/** Steps away from what it belongs to; how much rather it stays where it is; what lying on something costs, by how much that matters and a pixel of it; and the same out of the room there is. */
const STEPS = [0, 14, 32, 56, 86, 122, 164] as const, STAYS = 16, ON = 30, ON_PIXEL = 0.05, OUT = 60, OUT_PIXEL = 4
/** The share of its way it takes in a second: there in a fifth of one. */
const GOES = 13

const covers = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

/** The places a sign may have, by where its corner is from the middle of what it belongs to, the likeliest first; `gap`: between the two. */
function placesOf(s: Sign, gap: number, unit: number): readonly { readonly id: string; readonly x: number; readonly y: number; readonly costs: number; readonly near: boolean }[] {
  const w = s.of.x1 - s.of.x0, h = s.of.y1 - s.of.y0, over = s.likes === 'under' ? 26 : 0, under = s.likes === 'under' ? 0 : 26
  return STEPS.flatMap((step, n) => {
    const d = step * unit, up = -h / 2 - gap - d - s.h, down = h / 2 + gap + d, right = w / 2 + gap + d, left = -w / 2 - gap - d - s.w, near = n === 0
    return [
      { id: `o${n}`, x: -s.w / 2, y: up, costs: over + step, near }, { id: `or${n}`, x: -w / 2, y: up, costs: over + step + 5, near }, { id: `ol${n}`, x: w / 2 - s.w, y: up, costs: over + step + 6, near },
      { id: `r${n}`, x: right, y: -s.h / 2, costs: step + 14, near }, { id: `ru${n}`, x: right, y: h / 2 - s.h - d / 2, costs: step + 15, near },
      { id: `l${n}`, x: left, y: -s.h / 2, costs: step + 16, near }, { id: `lu${n}`, x: left, y: h / 2 - s.h - d / 2, costs: step + 17, near },
      { id: `u${n}`, x: -s.w / 2, y: down, costs: under + step, near }, { id: `ur${n}`, x: -w / 2, y: down, costs: under + step + 5, near }, { id: `ul${n}`, x: w / 2 - s.w, y: down, costs: under + step + 6, near },
    ]
  }).sort((a, b) => a.costs - b.costs)
}

export interface Signs {
  /** The first of them have the first choice. `unit`: pixels to one of 720 high. */
  lay(signs: readonly Sign[], full: readonly Full[], room: Rect, unit: number, seconds: number): ReadonlyMap<string, Laid>
}
export function createSigns(): Signs {
  let kept = new Map<string, { readonly id: string; readonly x: number; readonly y: number }>()
  return {
    lay(signs, full, room, unit, seconds) {
      const had = kept, laid = new Map<string, Laid>(), taken: Full[] = [...full], goes = 1 - Math.exp(-GOES * seconds)
      kept = new Map()
      for (const s of signs) {
        const mx = (s.of.x0 + s.of.x1) / 2, my = (s.of.y0 + s.of.y1) / 2, was = had.get(s.key), over: Full[] = [...taken, { ...s.of, weighs: 4 }]
        let best: { readonly id: string; readonly x: number; readonly y: number; readonly near: boolean } | null = null, least = Infinity
        for (const p of placesOf(s, 5 * unit, unit)) {
          if (p.costs - STAYS >= least) break
          const at = { x0: mx + p.x, y0: my + p.y, x1: mx + p.x + s.w, y1: my + p.y + s.h }
          const out = Math.max(0, room.x0 - at.x0, at.x1 - room.x1) + Math.max(0, room.y0 - at.y0, at.y1 - room.y1)
          let costs = p.costs - (p.id === was?.id ? STAYS : 0) + (out > 0 ? OUT + out * OUT_PIXEL : 0)
          for (const f of over) { if (costs >= least) break; const on = covers(at, f); if (on > 0) costs += f.weighs * (ON + on * ON_PIXEL) }
          if (costs < least) { least = costs; best = p }
        }
        const to = best!, x = was ? was.x + (to.x - was.x) * goes : to.x, y = was ? was.y + (to.y - was.y) * goes : to.y
        kept.set(s.key, { id: to.id, x, y })
        laid.set(s.key, { x: mx + x, y: my + y, led: !to.near })
        // The others keep clear of where it will stand.
        taken.push({ x0: mx + to.x - 2 * unit, y0: my + to.y - 2 * unit, x1: mx + to.x + s.w + 2 * unit, y1: my + to.y + s.h + 2 * unit, weighs: 5 })
      }
      return laid
    },
  }
}
