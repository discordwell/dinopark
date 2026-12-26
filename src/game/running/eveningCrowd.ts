/**
 * The people of a night by lamplight (core/running/evening.ts) as the plan shows them: three deep along the star's fence, on the walk to
 * it, and before the ride that runs late. The rules have some two thousand inside at dusk, of whom the plan draws two hundred, whoever came
 * in first; and by ten the last of them are home. So under "They are three deep at Bramble's rail" a player saw a handful, at one at night
 * nobody, on the night he had waited two months for (day-2, 2026-12-24). They are drawn beside the rules' own and are none of them: nobody
 * pays twice, and nothing of the day's count is theirs.
 */
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { KIND, cellOf, isPath, penById, penEnds, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { rideById } from '../../core/frontback/rides.ts'
import { nextCell } from '../../core/frontback/ways.ts'
import { OPEN_TICKS, ofDay, tickAt } from '../../core/running/clock.ts'
import { eveningNow } from '../../core/running/evening.ts'
import { gateOf, stepsTo, wayTo } from '../../core/running/sights.ts'
import type { Evening, Run } from '../../core/running/state.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { cellCentre } from '../builder/fbScene.ts'
import type { Walker } from '../builder/crowd.ts'

const M = CELL_WORLD_METRES
/** How many of them stand at the fence, wait for the ride, and are on the walk. */
const SHARE = { rail: 0.52, ride: 0.18, walk: 0.3 } as const
/** Metres off the fence of each row, and between two people in one. */
const ROWS = [2.2, 4.9, 7.6] as const, APART = 3.1
/** Round the platform the rules' own people stand: so many metres to either side of its middle. */
const PLATFORM = 10.5
/** Squares of walk that are enough to fill. */
const LONG = 7
/** Metres a second on the walk. */
const STROLLS = 1.7
/** They come from the first hour to the second, and go from the third to the fourth: the lamps burn as long. */
const night = (hour: number): number => OPEN_TICKS + ((hour - RUN_CLOCK.night) / (24 - RUN_CLOCK.night + RUN_CLOCK.dawn)) * RUN_CLOCK.nightTicks
const COME = [tickAt(17.4), tickAt(18.5)] as const, GO = [night(25.5), night(29)] as const

/** Their share that is there at a tick of the day. */
export const eveningShare = (tick: number): number => Math.max(0, Math.min(1, (tick - COME[0]) / (COME[1] - COME[0]), (GO[1] - tick) / (GO[1] - GO[0])))

interface Stands { readonly x: number; readonly z: number; readonly facing: number }
interface Places { readonly stands: readonly Stands[]; readonly walk: readonly { readonly x: number; readonly z: number }[]; readonly long: number; readonly walkers: number }

/** Whether somebody can stand there: on grass or a walk, and on nothing that was planted. */
export function standsOpen(park: FbPark, x: number, z: number): boolean {
  const cell = cellOf(Math.floor(x / M), Math.floor(z / M)), k = cell < 0 ? -1 : park.kind[cell]!
  if (cell < 0 || !(k === KIND.free || (isPath(k) && k !== KIND.under)) || park.terrain[cell] === 'water' || park.terrain[cell] === 'ridge') return false
  return !(park.decor ?? []).some((p) => { if (SCENERY[p.kind].place !== 'open') return false; const m = middleOf(p); return Math.abs(m.x - x) < 3.4 && Math.abs(m.z - z) < 3.4 })
}

function placesOf(park: FbPark, e: Evening): Places {
  const most = PLAN_LOOK.eveningGuests, pen = penById(park, e.pen), stands: Stands[] = [], walk: { x: number; z: number }[] = []
  if (!pen) return { stands, walk, long: 0, walkers: 0 }
  const { front } = penEnds(pen), f = cellCentre(front), half = (sideOf(pen) * M) / 2, mid = { x: xOf(pen.corner) * M + half, z: yOf(pen.corner) * M + half }
  // Three deep along the fences, the nearest to the platform first: round the corner where the front of it is short of room, as it is for a pen by the gate.
  const rail: (Stands & { readonly off: number })[] = []
  for (const to of [{ x: 0, z: -1 }, { x: 0, z: 1 }, { x: 1, z: 0 }, { x: -1, z: 0 }]) ROWS.forEach((out, row) => {
    for (let u = 1.6 - half + (row % 2) * (APART / 2); u < half - 1.4; u += APART) {
      const x = mid.x - to.x * (half + out) - to.z * u, z = mid.z - to.z * (half + out) + to.x * u, off = Math.sqrt((x - f.x) * (x - f.x) + (z - f.z) * (z - f.z))
      if (off > PLATFORM && standsOpen(park, x, z)) rail.push({ x, z, facing: Math.atan2(to.x, to.z), off: off + row * 3 })
    }
  })
  rail.sort((a, b) => a.off - b.off)
  stands.push(...rail.slice(0, Math.round(most * SHARE.rail)))
  // Before the ride's stairs, two by two, back along the way they came.
  const home = stepsTo(park, gateOf(park), true), door = e.ride === null ? undefined : rideById(park, e.ride)?.stops[0]?.door
  if (door !== undefined) for (let n = 0, cell = door, metres = 5; n < most * SHARE.ride; n++) {
    if (n && n % 3 === 0) metres += 2.7
    while (metres > M) { const next = nextCell(home, cell, 0); if (next < 0) break; cell = next; metres -= M }
    const c = cellCentre(cell), on = nextCell(home, cell, 0), b = on < 0 ? null : cellCentre(on)
    if (!b) break
    const ux = (b.x - c.x) / M, uz = (b.z - c.z) / M, side = ((n % 3) - 1) * 2.3
    stands.push({ x: c.x + ux * metres - uz * side, z: c.z + uz * metres + ux * side, facing: Math.atan2(-ux, -uz) })
  }
  // The walk to it; where that is a few steps, the one that goes on past it, or the longest there is: they have come from all over the zoo.
  const own = wayTo(park, e.pen), others = park.pens.map((p) => wayTo(park, p.id)).sort((a, b) => Number(b.includes(front)) - Number(a.includes(front)) || b.length - a.length)
  walk.push(...(own.length >= LONG ? own : others[0] ?? own).map(cellCentre))
  const long = Math.max(0, walk.length - 1) * M
  // No fuller than one can walk in.
  return { stands, walk, long, walkers: Math.min(most - stands.length, Math.floor(long / 2.6)) }
}

export interface EveningCrowd {
  /** Them all from the hour the first come to the hour the last are gone, unseen while they are not there, so that the crowd is made once; none at any other time. `first`: the outfit the next is to wear. */
  frame(run: Run, seconds: number, first: number, called: boolean): readonly Walker[]
}
export function createEveningCrowd(): EveningCrowd {
  let kept: { readonly park: FbPark; readonly on: number; readonly places: Places } | null = null, time = 0
  return {
    frame(run, seconds, first, called) {
      const e = eveningNow(run)
      if (!e) { kept = null; return [] }
      time += seconds
      if (kept?.park !== run.park || kept.on !== e.on) kept = { park: run.park, on: e.on, places: placesOf(run.park, e) }
      const { stands, walk, long, walkers } = kept.places, tick = ofDay(run.tick), out: Walker[] = []
      // Posed people cost the frame while unseen as while seen: before the evening and after it there are none.
      if (tick < COME[0] || tick > GO[1]) return out
      const share = run.escape ? 0 : eveningShare(tick)
      const gone = (i: number): Walker => ({ x: -500, z: -500, facing: 0, variant: first + i, hidden: true })
      // Somebody who stands farther off comes later and goes sooner.
      stands.forEach((s, i) => out.push(i >= stands.length * share ? gone(i) : { ...s, variant: first + i, clip: called || (i * 7 + Math.floor(time / 1.6)) % 9 === 0 ? 'wave' : 'idle' }))
      for (let n = 0; n < walkers; n++) {
        const i = stands.length + n
        if (n >= walkers * share || long <= 0) { out.push(gone(i)); continue }
        // Two in three to it, on the right of the way, the third back from it.
        const back = n % 3 === 2, s = (n * (long / walkers) + time * STROLLS * (1 + (n % 5) * 0.06)) % long, at = back ? long - s : s
        const k = Math.min(walk.length - 2, Math.floor(at / M)), a = walk[k]!, b = walk[k + 1]!, t = at / M - k, ux = ((b.x - a.x) / M) * (back ? -1 : 1), uz = ((b.z - a.z) / M) * (back ? -1 : 1), side = 1.8 + (n % 4) * 1.5
        out.push({ x: a.x + (b.x - a.x) * t - uz * side, z: a.z + (b.z - a.z) * t + ux * side, facing: Math.atan2(ux, uz), variant: first + i })
      }
      return out
    },
  }
}
