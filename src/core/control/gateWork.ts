/** The gates of a break at work: shut and opened by an order, two seconds each; broken by what is stronger than they are. */
import { GATES, ticks } from '../data/control.ts'
import { shutOff } from './gates.ts'
import { far, squareAt, toward, type Spot } from './ground.ts'
import { about, type Escape, type GateNow } from './state.ts'

/** Whether it stops anybody at this tick. */
const stops = (g: GateNow, tick: number): boolean => (tick >= g.moves ? g.shut : !g.shut && g.moves > 0)
export const isShut = (e: Escape, n: number): boolean => stops(e.gatesNow[n]!, e.tick)
/** 0 open, 1 shut, and between while it moves. */
export const shutBy = (g: GateNow, tick: number): number => { const k = Math.min(1, Math.max(0, 1 - (g.moves - tick) / ticks(GATES.moves))); return g.shut ? k : g.moves ? 1 - k : 0 }

/** Everybody works his way out anew: what was open is shut, or the other way about. */
function anew(e: Escape): void {
  const squares = e.gates.flatMap((g, n) => (isShut(e, n) ? g.line : []))
  e.closed = squares.length ? shutOff(e.ground, squares) : e.ground
  for (const b of e.beasts) if (b.mood !== 'bolt') { b.wayAt = -1e9; b.goal = null; b.thinkAt = e.tick; if (b.mood === 'hunt' || b.mood === 'away') b.way = [] }
  for (const g of e.guests) if (about(g) && g.way.length && g.mood !== 'stroll') { g.way = []; g.until = Math.min(g.until, e.tick) }
}

/** He shuts it, or opens it. False where it is so already, or broken. */
export function moveGate(e: Escape, n: number, shut: boolean): boolean {
  const g = e.gatesNow[n]
  if (!g || g.broken || g.shut === shut) return false
  g.shut = shut
  g.moves = e.tick + ticks(GATES.moves)
  return true
}
export function stepGates(e: Escape): void {
  e.gatesNow.forEach((g, n) => {
    if (g.moves !== e.tick || g.broken) return
    anew(e)
    e.events.push({ kind: 'gate', gate: n, to: g.shut ? 'shut' : 'open' })
  })
}
/** Something has gone through it. */
export function breakGate(e: Escape, n: number): void {
  const g = e.gatesNow[n]
  if (!g || g.broken) return
  g.broken = true
  g.shut = false
  g.moves = 0
  anew(e)
  e.events.push({ kind: 'gate', gate: n, to: 'broken' })
}

/** The shut gate that whoever goes on from `at` by `way` stands before, or -1. */
export function gateBefore(e: Escape, at: Spot, way: readonly Spot[], within = 9): number {
  if (e.closed === e.ground) return -1
  let left = within, from = at
  for (const to of way) {
    const d = Math.min(left, far(from, to))
    for (let m = 0; m <= d; m += 2) {
      const i = squareAt(toward(from, to, m)), n = e.gates.findIndex((g, k) => g.line.includes(i) && isShut(e, k))
      if (n >= 0) return n
    }
    left -= d
    from = to
    if (left <= 0) break
  }
  return -1
}
