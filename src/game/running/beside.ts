/**
 * The people round him who walks in his park on his feet (R444). Where each is to be is the rules' and people.ts's, as from above; from beside them one sees how they get there. So here each
 * goes on two feet after his place: at a person's pace, round what stands in the way (the same drawn things that stop the player, core/geom/drawnWorld.ts), up a platform by its stairs, and out
 * of the player's way. And there are more of them than are drawn from above (core/running/besideHim.ts): whoever comes along behind a party of the park's, where that party has just been.
 */
import { goes, type DrawnWorld, type Round, type Stand } from '../../core/geom/drawnWorld.ts'
import { guestsHere, seenBeside } from '../../core/running/besideHim.ts'
import type { Party, Run } from '../../core/running/state.ts'
import type { Walker } from '../builder/crowd.ts'
import { CHILD } from './children.ts'
import type { People } from './people.ts'
import type { Stairs } from './stairs.ts'

/** Metres a second: at most, on stairs, and for each metre he is behind his place; a guest's own walk goes so many a second (read off the foot that stands), and his steps are taken by it. */
const PACE = { most: 2.7, stairs: 1.3, behind: 1.6, step: 1.3 } as const
/** Farther from his place than this he has not walked there: he stands there at once. Nearer than this to a seat he is in it. */
const LOST = 15, SEATED = 0.5, CLIMBS = 1.1
/** Metres from the player within which they go round things; and seconds without getting on after which one stops trying. */
const NEAR = 55, STUCK = 1.6
/** Metres to the player's rim as they go round him, beside their own; and to one of theirs as he does: less, so that a crowd lets him through. */
const HIM = 0.28, THEM = 0.14
/** Ticks one party is behind the one it follows, and how many of a party's places are kept. */
const BEHIND = 17, KEEPS = 130
/** Places at a rail and on its deck (people.ts `aim`). */
const PLACES = 32
/** The copies the crowd has (crowd.ts). */
const COPIES = 200

interface Figure { s: Stand; facing: number; way: { readonly x: number; readonly z: number; readonly y: number }[]; stuck: number; metres: number; moves: number }
interface Target extends Walker { readonly key: number }

export interface Beside {
  /** Once a frame while the island has had its night, he on his feet or not: where each party of the area in view is, for whoever comes along behind it. */
  notes(run: Run): void
  /**
   * Everybody round him, `seconds` on. `real`: those the park has, as people.ts has them for this frame; `him`: where he stands; `world`: what is drawn there, null while it is being read;
   * `ground`: metres the lawn is raised at a place.
   */
  frame(run: Run, frac: number, seconds: number, real: readonly Walker[], him: Stand, world: DrawnWorld | null, stairs: readonly Stairs[], ground: (x: number, z: number) => number): readonly Walker[]
  /** Where one of the park's own stands on his feet now, by his place among the `real`. */
  at(slot: number): Stand | null
  /** Whoever is so near him that he goes round them. */
  rounds(): readonly Round[]
  over(): void
}

export function createBeside(people: Pick<People, 'aims'>): Beside {
  const trails = new Map<number, { from: number; readonly states: Party[] }>(), places = new Map<number, { readonly pen: number; readonly slot: number }>()
  let noted = -1, of: Run | null = null, figures = new Map<number, Figure>(), slots = new Map<number, number>(), near: Round[] = [], clock = 0

  /** All who could come along behind: one behind every party, a second one behind each, and so on. */
  const behind = (run: Run, frac: number): Target[] => {
    const out: Target[] = [], taken = new Map<number, Set<number>>(), seen = new Set<number>()
    for (const p of run.parties) if (p.doing === 'look') taken.set(p.pen, (taken.get(p.pen) ?? new Set()).add(p.slot))
    for (let c = 1; c * BEHIND < KEEPS; c++) for (const [id, { from, states }] of trails) {
      const at = run.tick - c * BEHIND - ((id * 7 + c * 5) % 9) - from, p = states[at]
      if (!p) continue
      const key = 1000 + id * 8 + c
      // A cabin has its seats, a swing its children, a bench its two: nobody is on them twice.
      if (p.doing === 'ride' || p.doing === 'wait' || (p.doing === 'rest' && (p.play !== undefined || !p.stroll))) continue
      let slot = p.slot
      if (p.doing === 'look') {
        const mine = places.get(key), used = taken.get(p.pen) ?? new Set<number>()
        slot = mine && mine.pen === p.pen && !used.has(mine.slot) ? mine.slot : Array.from({ length: PLACES }, (_, i) => (id * 5 + c * 11 + i) % PLACES).find((s) => !used.has(s)) ?? -1
        if (slot < 0) continue
        places.set(key, { pen: p.pen, slot })
        taken.set(p.pen, used.add(slot))
        seen.add(key)
      }
      const like: Party = { ...p, id: id + c * 3, slot }
      const size = Math.min(3, p.size)
      for (let k = 0; k < size; k++) {
        const to = people.aims(run, like, k, size, frac)
        out.push({ key: key * 4 + k, x: to.x, y: to.y, z: to.z, facing: to.facing ?? 0, variant: 0, ...(p.doing === 'walk' ? {} : { clip: 'idle' as const }), ...(size === 3 && k === 2 ? { size: CHILD } : {}) })
      }
    }
    for (const key of places.keys()) if (!seen.has(key)) places.delete(key)
    return out
  }

  /** One of them after his place. */
  const goesOn = (f: Figure, to: Target, seconds: number, him: Stand, world: DrawnWorld | null, stairs: readonly Stairs[], ground: (x: number, z: number) => number): void => {
    const { s } = f, up = to.y ?? 0, lawn = (up < CLIMBS ? ground(to.x, to.z) : 0) + up, dx0 = to.x - s.x, dz0 = to.z - s.z, far = Math.hypot(dx0, dz0)
    f.moves = 0
    if (to.sits) {
      // To his seat, and with it.
      const d = Math.hypot(far, up - s.feet), k = d < SEATED || d > 9 ? 1 : Math.min(1, (4 * seconds) / d)
      f.s = { x: s.x + dx0 * k, z: s.z + dz0 * k, feet: s.feet + (up - s.feet) * k, falls: 0 }
      f.facing = to.facing
      f.way = []
      return
    }
    if (far > LOST || Math.abs(lawn - s.feet) > 9) { f.s = { x: to.x, z: to.z, feet: lawn, falls: 0 }; f.facing = to.facing; f.way = []; return }
    const close = Math.hypot(him.x - s.x, him.z - s.z), sees = world !== null && close < NEAR
    // Up to a deck and down from it by the stairs that are nearest; far off he is there at once.
    if (!f.way.length && Math.abs(lawn - s.feet) > CLIMBS && s.falls === 0) {
      const high = Math.max(lawn, s.feet), by = sees ? stairs.filter((q) => Math.abs(q.high - high) < 0.7).map((q) => ({ q, d: Math.hypot(q.foot.x - s.x, q.foot.z - s.z) + Math.hypot(q.on.x - to.x, q.on.z - to.z) })).sort((a, b) => a.d - b.d)[0] : undefined
      if (!by || by.d > 40) { f.s = { x: to.x, z: to.z, feet: lawn, falls: 0 }; return }
      const { foot, top, on } = by.q, way = [{ ...foot, y: ground(foot.x, foot.z) }, { ...top, y: by.q.high }, { ...on, y: by.q.high }]
      f.way = lawn > s.feet ? way : way.reverse()
    }
    const next = f.way[0], gx = (next ?? to).x, gz = (next ?? to).z
    let dx = gx - s.x, dz = gz - s.z, d = Math.hypot(dx, dz)
    if (next && d < 0.35) { f.way = f.way.slice(1); return }
    // Whoever would walk through him goes by him on his own right.
    if (!next && d > 0.3) {
      const hx = him.x - s.x, hz = him.z - s.z, along = (hx * dx + hz * dz) / d, off = (hx * dz - hz * dx) / d
      if (along > 0 && along < 2.6 && Math.abs(off) < 0.95 && Math.abs(him.feet - s.feet) < 1.5) { const side = off > 0.25 ? 1 : -1, lean = 1.1 * (1 - along / 3); dx += (-dz / d) * side * lean * d; dz += ((gx - s.x) / d) * side * lean * d; d = Math.hypot(dx, dz) }
    }
    const pace = next ? PACE.stairs : Math.min(PACE.most, d * PACE.behind), step = Math.min(d, pace * seconds)
    if (d < 0.04 || step <= 0) return
    const mx = (dx / d) * step, mz = (dz / d) * step
    if (sees && f.stuck < STUCK) {
      f.s = goes(world, s, mx, mz, seconds, close < 3 ? [{ x: him.x, z: him.z, r: HIM }] : [])
      const gone = Math.hypot(f.s.x - s.x, f.s.z - s.z)
      f.stuck = gone < step * 0.3 && d > 0.8 ? f.stuck + seconds : Math.max(0, f.stuck - seconds * 0.5)
      f.moves = gone / Math.max(1e-6, seconds)
    } else {
      // Far off, or where he can not get by: straight there, his feet where the ground is.
      f.s = { x: s.x + mx, z: s.z + mz, feet: next ? s.feet + (next.y - s.feet) * Math.min(1, step / d) : up > CLIMBS ? lawn : ground(s.x + mx, s.z + mz), falls: 0 }
      f.stuck = Math.max(0, f.stuck - seconds * 0.7)
      f.moves = pace
    }
    f.metres += f.moves * seconds
    if (f.moves > 0.25) { const want = Math.atan2(f.s.x - s.x, f.s.z - s.z), turn = Math.atan2(Math.sin(want - f.facing), Math.cos(want - f.facing)); f.facing += turn * Math.min(1, seconds * 9) } else { const turn = Math.atan2(Math.sin(to.facing - f.facing), Math.cos(to.facing - f.facing)); f.facing += turn * Math.min(1, seconds * 5) }
  }

  const forget = (): void => { figures = new Map(); slots = new Map(); near = []; places.clear() }
  return {
    notes(run) {
      if (of !== run) { trails.clear(); noted = -1; of = run; forget() }
      if (run.tick === noted) return
      if (run.tick < noted || run.tick > noted + 40) trails.clear()
      noted = run.tick
      const live = new Set<number>()
      for (const p of run.parties) {
        live.add(p.id)
        let t = trails.get(p.id)
        if (!t) trails.set(p.id, (t = { from: run.tick, states: [] }))
        // The clock may have gone on by more than one tick since the last frame.
        const now = { ...p }
        while (t.from + t.states.length <= run.tick) t.states.push(now)
      }
      for (const [id, t] of trails) {
        const cut = run.tick - KEEPS - t.from
        if (cut > 30) { t.states.splice(0, cut); t.from += cut }
        if (!live.has(id) && t.from + t.states.length < run.tick - KEEPS) trails.delete(id)
      }
    },
    frame(run, frac, seconds, real, him, world, stairs, ground) {
      clock += seconds
      // So many as his guests make; and of those who come along behind, and of all where the crowd has not so many copies, the ones nearest to him. Whoever is seen already stays a little longer.
      const nearest = (all: Target[], n: number): Target[] => (all.length <= n ? all : all.map((t) => ({ t, d: Math.hypot(t.x - him.x, t.z - him.z) * (figures.has(t.key) ? 0.85 : 1) })).sort((a, b) => a.d - b.d).slice(0, Math.max(0, n)).map(({ t }) => t))
      const theirs: Target[] = real.flatMap((w, i) => (w.hidden ? [] : [{ ...w, key: i }])), more = seenBeside(guestsHere(run)) - theirs.length
      const shown = nearest(more > 0 ? [...theirs, ...nearest(behind(run, frac), more)] : theirs, COPIES)
      const live = new Set(shown.map((t) => t.key)), out: Walker[] = Array.from({ length: COPIES }, (_, i) => ({ x: -500, z: -500, facing: 0, variant: i, hidden: true }))
      for (const key of figures.keys()) if (!live.has(key)) { figures.delete(key); slots.delete(key) }
      const used = new Set(slots.values())
      let free = COPIES - 1
      near = []
      for (const t of shown) {
        let f = figures.get(t.key), slot = slots.get(t.key)
        if (!f) figures.set(t.key, (f = { s: { x: t.x, z: t.z, feet: (t.y ?? 0) < CLIMBS ? ground(t.x, t.z) + (t.y ?? 0) : t.y!, falls: 0 }, facing: t.facing, way: [], stuck: 0, metres: (t.key % 7) * 0.31, moves: 0 }))
        else goesOn(f, t, seconds, him, world, stairs, ground)
        if (slot === undefined) {
          // One of the park's keeps the clothes he has from above.
          if (t.key < COPIES && !used.has(t.key)) slot = t.key
          else { while (free >= 0 && used.has(free)) free--; slot = Math.max(0, free) }
          used.add(slot)
          slots.set(t.key, slot)
        }
        const walks = !t.sits && f.moves > 0.25, { key: _key, hidden: _hidden, clip, clipTime, ...rest } = t
        out[slot] = { ...rest, x: f.s.x, y: f.s.feet, z: f.s.z, facing: f.facing, variant: slot, ...(walks ? { clipTime: f.metres / PACE.step } : { clip: clip ?? 'idle', ...(clipTime === undefined ? {} : { clipTime }) }) }
        if (!t.sits && Math.hypot(f.s.x - him.x, f.s.z - him.z) < 2.5 && Math.abs(f.s.feet - him.feet) < 1.4) near.push({ x: f.s.x, z: f.s.z, r: THEM })
      }
      return out
    },
    at: (slot) => figures.get(slot)?.s ?? null,
    rounds: () => near,
    over: forget,
  }
}
