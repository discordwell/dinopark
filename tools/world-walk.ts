/**
 * A night on a world's ground played by the rules alone, without the screen (home/world-enclosure, 2026-12-22):
 *
 *   node tools/world-walk.ts [--way straight|public|staff] [--world enclosure] [--say]
 *
 * A scripted hand walks a list of places from the guard post to the town's gate, working the gates, the wheel and the
 * lever on its way, and tells what noticed it, what bit it and how long it took. `straight` walks upright down the public
 * walk and never looks up; `public` and `staff` crouch where they are told to and wait at a corner until its watchers
 * are far or turned away. It knows where the pairs are, as a player who watched knows; it says whether the ground can be
 * crossed and what a careless walk costs, never whether it is good.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../src/contract/breach.ts'
import type { BreachAct, GameState } from '../src/contract/game.ts'
import type { WorldKind } from '../src/contract/world.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { withRoom } from '../src/core/breach/room.ts'
import { withWorld } from '../src/core/breach/world.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { advanceGame } from '../src/core/game.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { nextOpeningInput } from '../src/core/scripted/breachBot.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'

/** One thing the hand does. `to`: walk there. `c`: crouched. `clear`: first wait until no hunter on its round is within so many metres of `of` (or of you), or all of them face away. */
export type Leg =
  | { readonly to: readonly [number, number]; readonly c?: true; readonly run?: true; readonly clear?: { readonly of?: readonly [number, number]; readonly metres: number; readonly most?: number } }
  | { readonly press: 'use'; readonly seconds: number; readonly until?: 'down' | 'up' | 'thrown' | 'through' }

export interface Told {
  readonly out: boolean
  readonly seconds: number
  readonly hits: number
  readonly lost: number
  /** Bites you took yourself. */
  readonly bitten: number
  readonly nights: number
  /** Each time a pair warned or came for you: the second, the pair, where you stood. */
  readonly noticed: readonly { readonly at: number; readonly pack: number; readonly state: string; readonly by: string | null; readonly you: Vec2; readonly metres: number }[]
  readonly crouchedShare: number
  /** Where it stopped, if it did not get out. */
  readonly stuck?: string
}

export function nightOn(world: WorldKind | undefined): BreachAct {
  const found = referencePark('compact')
  let state: GameState = withWorld(withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map')), world)
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error('the opening did not end')
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  if (state.act !== 'breach') throw new Error('the night ended at the door')
  return state
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

export function walkNight(act: BreachAct, legs: readonly Leg[], say: (line: string) => void = () => {}, watch: (b: BreachAct['breach']) => void = () => {}): Told {
  let state: GameState = act
  let crouched = 0
  let ticks = 0
  const noticed: { at: number; pack: number; state: string; by: string | null; you: Vec2; metres: number }[] = []
  let nights = 0
  let bitten = 0
  const step = (input: Partial<FirstPersonInput>): boolean => {
    if (state.act !== 'breach') return false
    const before = state
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
    ticks++
    if (state.act === 'breach') watch(state.breach)
    if (state.act === 'breach' && state.breach.player.stance === 'crouch') crouched++
    for (const e of next.events) {
      if (e.kind === 'attention' && e.state !== 'ignoring') {
        const a = before.breach.actors[e.actor]!
        const last = noticed.at(-1)
        if (last === undefined || last.pack !== a.pack || last.state !== e.state) {
          const n = { at: (before.breach.tick as number) / TICK_HZ, pack: (a.pack ?? -1) as number, state: e.state, by: e.by, you: before.breach.player.at, metres: distance(a.at, before.breach.player.at) }
          noticed.push(n)
          say(`  ${n.at.toFixed(0)} s: pack ${n.pack} ${n.state} by ${n.by}, ${n.metres.toFixed(0)} m off, you at ${n.you.x.toFixed(0)},${n.you.z.toFixed(0)}`)
        }
      }
      if (e.kind === 'hit') say(`  ${((before.breach.tick as number) / TICK_HZ).toFixed(0)} s: HIT, taken by ${e.hit.takenBy}${e.hit.died ? ', who died' : ''}`)
      if (e.kind === 'hurt') { bitten++; say(`  ${((before.breach.tick as number) / TICK_HZ).toFixed(0)} s: BITTEN, you at ${before.breach.player.at.x.toFixed(0)},${before.breach.player.at.z.toFixed(0)}`) }
      if (e.kind === 'reloaded') { nights++; say('  the night is lost, and begins again at the door') }
      if (e.kind === 'leverThrown') say(`  ${((before.breach.tick as number) / TICK_HZ).toFixed(0)} s: the lever`)
    }
    return state.act === 'breach'
  }
  const now = (): BreachAct => state as BreachAct
  let stuck: string | undefined
  const nightsAt = nights
  for (const leg of legs) {
    if (state.act !== 'breach' || nights > nightsAt) break
    if ('press' in leg) {
      const from = now().breach.player
      for (let i = 0; i < leg.seconds * TICK_HZ; i++) {
        if (!step({ use: true })) break
        const p = now().breach.player
        if (leg.until === 'down' && p.underground !== null) break
        if (leg.until === 'up' && p.underground === null) break
        if (leg.until === 'thrown' && now().breach.room?.thrownAt !== undefined) break
        if (leg.until === 'through' && distance(p.at, from.at) > 1) break
      }
      step({})
      const p = now().breach?.player
      if (leg.until === 'down' && p?.underground === null) stuck = 'the hatch did not open'
      continue
    }
    const to = { x: leg.to[0], z: leg.to[1] }
    if (leg.clear !== undefined) {
      const { metres, most = 90 } = leg.clear
      const of = leg.clear.of === undefined ? null : { x: leg.clear.of[0], z: leg.clear.of[1] }
      let waited = 0
      const watchers = (): boolean => now().breach.actors.some((a) => a.onRound !== undefined && a.mode !== 'dead' && distance(a.at, of ?? now().breach.player.at) < metres)
      while (watchers() && waited < most * TICK_HZ) { if (!step({ crouch: true })) break; waited++ }
      if (waited > 0) say(`  waited ${(waited / TICK_HZ).toFixed(0)} s before ${leg.to.join(',')}`)
    }
    let still = 0
    let last = now().breach.player.at
    for (let i = 0; i < 90 * TICK_HZ; i++) {
      if (state.act !== 'breach' || nights > nightsAt) break
      const p = now().breach.player
      if (distance(p.at, to) < 0.5) break
      const want = Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z))
      const turn = Math.max(-0.25, Math.min(0.25, wrap(want - p.yaw)))
      if (!step({ yawDelta: turn, moveZ: Math.abs(wrap(want - p.yaw)) < 0.6 ? 1 : 0, crouch: leg.c === true, sprint: leg.run === true })) break
      const q = now().breach?.player.at
      if (q === undefined) break
      still = distance(q, last) < 0.005 ? still + 1 : 0
      last = q
      if (still > 3 * TICK_HZ) { stuck = `stopped at ${q.x.toFixed(1)},${q.z.toFixed(1)} on the way to ${leg.to.join(',')}`; break }
    }
    if (stuck !== undefined) break
  }
  // The town's gate takes its seconds to open.
  for (let i = 0; i < 20 * TICK_HZ && state.act === 'breach' && nights === nightsAt; i++) if (!step({})) break
  const end = state as GameState
  const hits = end.act === 'breach' ? end.breach.hits.length : end.act === 'ending' ? end.card.hits.length : 0
  const lost = end.act === 'breach' ? end.breach.dead.length : end.act === 'ending' ? end.card.fates.filter((f) => f.fate !== 'survived').length - act.level.detail.culled.length : 0
  return { out: end.act === 'ending', seconds: ticks / TICK_HZ, hits, lost, bitten, nights, noticed, crouchedShare: crouched / Math.max(1, ticks), ...(stuck === undefined ? {} : { stuck }) }
}

const c = true
const near = (x: number, z: number, metres: number, most = 100): { readonly of: readonly [number, number]; readonly metres: number; readonly most: number } => ({ of: [x, z], metres, most })
const DOWN: Leg = { press: 'use', seconds: 6, until: 'down' }
const UP: Leg = { press: 'use', seconds: 3, until: 'up' }
const LEVER: Leg = { press: 'use', seconds: 4, until: 'thrown' }
const TO_THE_BRIDGE_FOOT: readonly Leg[] = [{ to: [207, 115.6] }, { to: [212.4, 118] }, { to: [212.6, 128] }, { to: [211.2, 136] }, { to: [212, 148] }, { to: [212, 155.4] }]
/** From below pen 2's hatch to the lever. */
const LEVER_FROM_2: readonly Leg[] = [{ to: [132, 340] }, { to: [132, 355.2] }, LEVER]
/** From pen 2's gate round zoo control, through the yard and out by its south gate to the town's. */
const HOME_FROM_2: readonly Leg[] = [
  { to: [132, 334.4], c, clear: near(131, 341, 24) }, { press: 'use', seconds: 1, until: 'through' }, { to: [124.8, 340.6], c }, { to: [123.6, 347], c }, { to: [118, 356], c }, { to: [116, 372], c, clear: near(116, 364, 16) }, { to: [117, 381], c },
  { to: [127.6, 383.4], c }, { to: [128, 388] }, { to: [125, 396] }, { to: [123.4, 404], c, clear: near(124, 415, 20) }, { to: [119.6, 414.4] }, { to: [108, 415] }, { to: [108, 420] },
]

export const WAYS: Readonly<Record<string, readonly Leg[]>> = {
  // Upright down the middle of the public walk, in by the broken front and out by that pen's own gate, never looking.
  straight: [
    ...TO_THE_BRIDGE_FOOT, { to: [199, 159] }, { to: [186, 160] }, { to: [180, 172] }, { to: [178, 190] }, { to: [176, 206] }, { to: [176, 222] }, { to: [168, 232] }, { to: [167, 244] },
    { to: [168, 252] }, { to: [177, 256] }, { to: [178, 264] }, { to: [184.6, 272] }, { to: [183.6, 284] }, { to: [184, 300] }, { to: [193, 305] }, { to: [198, 301] }, { to: [207, 300.4] }, { to: [212, 303] }, { to: [218, 307] }, { to: [219.6, 314] }, { to: [212, 334] }, { to: [200.4, 346.6] },
    DOWN, { to: [145, 348] }, { to: [140, 351] }, { to: [132, 355.2] }, LEVER, { to: [142, 350] }, { to: [146, 348] }, { to: [198.4, 348] }, UP,
    { to: [197, 348] }, { to: [189, 348] }, { to: [187, 345.6] }, { to: [181, 345.6] }, { to: [178, 349] }, { to: [178, 356] }, { to: [176, 366] }, { to: [176, 376] }, { to: [178, 390] }, { to: [183, 399] }, { to: [178, 406.4] }, { to: [168, 405] }, { to: [150, 405.6] }, { to: [145, 414] }, { to: [130, 415] }, { to: [120, 415.4] }, { to: [108, 415] }, { to: [108, 420] },
  ],
  // In at the keepers' slip, down their alley and lane, under the flap of the feed chute into the flock's pen; out by its gate behind zoo control.
  staff: [
    ...TO_THE_BRIDGE_FOOT, { to: [199, 159], c }, { to: [186, 160], c, clear: near(178, 180, 14) }, { to: [172, 163.4] }, { to: [165.8, 163] }, { to: [165.6, 156] }, { to: [153, 155.4] }, { to: [141, 155.4] }, { to: [136, 157] }, { to: [134.8, 163] }, { to: [129, 171] }, { to: [131.2, 189.4] }, { to: [128, 199] }, { to: [128, 216] }, { to: [131.2, 219.6] }, { to: [128, 226] }, { to: [126.8, 238] }, { to: [128, 244] },
    { to: [124, 253] }, { to: [104, 252] }, { to: [97, 251.4] }, { to: [90, 256] }, { to: [88, 263] }, { to: [84, 272] }, { to: [80.6, 284] }, { to: [84, 290] }, { to: [85.4, 299.6] }, { to: [93, 300], c }, { to: [100, 300], c }, { to: [120, 306] }, { to: [130, 316] }, { to: [131, 327.4] },
    DOWN, ...LEVER_FROM_2, { to: [132, 340] }, { to: [132, 329.6] }, UP, ...HOME_FROM_2,
  ],
  // By the public side, from leaf to leaf while the pairs' backs are turned; over the broken glass when they have gone round.
  public: [
    ...TO_THE_BRIDGE_FOOT, { to: [199, 159], c }, { to: [186, 160], c }, { to: [182.6, 172], c, clear: near(178, 188, 30) }, { to: [183, 178], c }, { to: [183.4, 185.8], c }, { to: [187.4, 185.9], c }, { to: [188.6, 190], c }, { to: [188, 201.6], c }, { to: [184, 201.7], c, clear: near(178, 200, 15) }, { to: [180.4, 201], c }, { to: [180.6, 204.6], c }, { to: [187, 209], c }, { to: [187.6, 223], c, clear: near(178, 222, 14) }, { to: [183, 231.6], c }, { to: [173.4, 235], c }, { to: [169, 243], c, clear: near(168, 234, 14) },
    { to: [168.4, 252], c }, { to: [177, 256], c }, { to: [178, 264], c }, { to: [184.6, 272], c }, { to: [184, 284], c }, { to: [184, 300], c, clear: near(196, 302, 24) }, { to: [193, 305], c }, { to: [198, 301], c }, { to: [207, 300.4], c }, { to: [212, 303], c }, { to: [218, 307], c }, { to: [219.6, 314], c }, { to: [212, 334] }, { to: [200.4, 346.6] },
    DOWN, { to: [145, 348] }, { to: [140, 351] }, { to: [132, 355.2] }, LEVER, { to: [132, 340] }, { to: [132, 329.6] }, UP, ...HOME_FROM_2,
  ],
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
  const act = nightOn((opt('--world') ?? 'enclosure') as WorldKind)
  for (const way of opt('--way') === undefined ? Object.keys(WAYS) : [opt('--way')!]) {
    console.log(way)
    const t = walkNight(act, WAYS[way]!, console.log)
    console.log(`  ${t.out ? 'out by the town’s gate' : `not out${t.stuck === undefined ? '' : `: ${t.stuck}`}`} after ${t.seconds.toFixed(0)} s, ${t.bitten} bites, ${t.hits} men's hits, ${t.lost} of the detail lost, ${t.nights} nights lost, ${Math.round(100 * t.crouchedShare)}% crouched; noticed ${t.noticed.filter((n) => n.state === 'warning').length} times, hunted ${t.noticed.filter((n) => n.state === 'hostile').length}`)
  }
}
