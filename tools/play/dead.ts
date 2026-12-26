/**
 * R389, point 4 (playtests far-8 348, 349, 339, day-4 336): what looks as if it did something and answers to nothing. Every drawn thing of an area's night that shows a handle, a lid, a door, a stair or a light of its
 * own (SHOWS), asked by the rules' own reach: he stands beside it on every side he can stand on, looks at it, and either something is in his hand's reach there (usable.ts: it opens, or rattles, or knocks), or, for a
 * stair, his feet go up it.
 *
 *   node tools/play/dead.ts <seed>... [--all] [--which]     --which: each that is dead, and where
 *
 * --all: every drawn thing one can stand beside, and not those of SHOWS alone. ISLES: a folder with islands ways.ts has kept (SEED-16.v8).
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'

/** What each shows: a stair from `foot`, up along `up`, in the thing's own frame; or something for a hand. */
const SHOWS: Readonly<Record<string, 'hand' | { readonly foot: readonly [number, number]; readonly up: readonly [number, number]; readonly high: number }>> = {
  'platform.deck': { foot: [6.6, -1.56], up: [-1, 0], high: 2.5 },
  'prop.bin': 'hand', 'prop.crate': 'hand', 'prop.ices': 'hand', 'prop.jeep': 'hand', 'gate.pen': 'hand', 'garden.stall': 'hand', 'building.yard': 'hand',
}
const args = process.argv.slice(2), all = args.includes('--all'), seeds = args.filter((a) => !a.startsWith('--'))
const SKIP = /^(plant|fence|ground|animal|fx|person|platform\.viewing)\b|^prop\.(flags|flowerbed|print|spoor|carcass)/

const table = new Map<string, { n: number; answers: number; reached: number }>()
function asked(act: BreachAct, e: EntityView): boolean | null {
  const { level } = act, w = worldOf(level), turn = (x: number, z: number): { x: number; z: number } => ({ x: e.at.x + x * Math.cos(e.facing) + z * Math.sin(e.facing), z: e.at.z - x * Math.sin(e.facing) + z * Math.cos(e.facing) })
  const stands = (p: { x: number; z: number }): boolean => fitsAt(w, p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand)
  const him = (p: { x: number; z: number }, yaw: number): BreachState => ({ ...act.breach, opening: null, phase: 'crossing', armed: true, tick: tickOf(900), hurt: undefined, player: { ...act.breach.player, at: p, yaw, feet: groundAt(level, p), underground: null, inside: null, stance: 'walk' } }) as BreachState
  const shows = SHOWS[e.asset]
  if (typeof shows === 'object') {
    const foot = turn(...shows.foot), ahead = { x: shows.up[0] * Math.cos(e.facing) + shows.up[1] * Math.sin(e.facing), z: -shows.up[0] * Math.sin(e.facing) + shows.up[1] * Math.cos(e.facing) }
    let p = him(foot, Math.atan2(-ahead.x, -ahead.z)).player, top = 0
    const from = groundAt(level, e.at)
    if (!stands(foot)) return null
    for (let t = 0; t < 5 / TICK_SECONDS; t++) { p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player; top = Math.max(top, (p.feet ?? 0) - from) }
    return top >= shows.high - 0.4
  }
  const [wide, , deep] = assetSpec(e.asset).size, k = e.scale ?? 1
  let reached = false
  for (let i = 0; i < 24; i++) for (const off of [0.45, 0.8]) {
    // Round its box, so far off it, his eye on the nearest of it.
    const a = (i * Math.PI) / 12, hx = (wide * k) / 2, hz = (deep * k) / 2, r = Math.min(hx / Math.max(1e-6, Math.abs(Math.cos(a))), hz / Math.max(1e-6, Math.abs(Math.sin(a)))), edge = turn(Math.cos(a) * r, Math.sin(a) * r), p = turn(Math.cos(a) * (r + off), Math.sin(a) * (r + off))
    if (!stands(p)) continue
    reached = true
    for (const to of [edge, e.at]) if (usableOf(level, him(p, Math.atan2(-(to.x - p.x), -(to.z - p.z)))) !== null) return true
  }
  return reached ? false : null
}

for (const seed of seeds) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j
    for (const act of [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))]) {
      const s = breachScenery(act.level, act.park), seen = new Set<string>()
      for (const e of [...s.entities, ...(s.life?.laid ?? [])]) {
        if (seen.has(e.key) || (all ? SKIP.test(e.asset) : SHOWS[e.asset] === undefined)) continue
        seen.add(e.key)
        const name = `${act.level.road === undefined ? 'area' : 'road'} ${e.asset}${all && (e.variant ?? 0) !== 0 ? `#${e.variant}` : ''}`, row = table.get(name) ?? { n: 0, answers: 0, reached: 0 }, a = asked(act, e)
        if (a === false && args.includes('--which')) console.log(`dead: island ${seed}, ${act.level.road === undefined ? area : `the road out of ${area}`}, ${e.asset} ${e.key} at ${e.at.x.toFixed(1)}, ${e.at.z.toFixed(1)}`)
        table.set(name, { n: row.n + 1, answers: row.answers + (a === true ? 1 : 0), reached: row.reached + (a === null ? 0 : 1) })
      }
    }
  })
}
for (const [k, r] of [...table].sort((a, b) => b[1].reached - b[1].answers - (a[1].reached - a[1].answers))) console.log(`${k}: ${r.n} drawn, ${r.reached} one can come to, ${r.answers} answer, ${r.reached - r.answers} dead`)
