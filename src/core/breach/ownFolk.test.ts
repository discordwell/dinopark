/** R452, by night: what he built for the ten stands where he put it, he gets up on it, it still goes on there and answers his hand, and it is by none of the roads. */
import { describe, expect, it, test } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { STILL_KINDS, type RoadSpec, type StillKind } from '../../contract/journey.ts'
import type { NightPiece } from '../../contract/ownPark.ts'
import { advanceBreach } from '../acts/breach.ts'
import { FOLK_THINGS, type FolkThing } from '../data/folk.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { groundAt } from '../ground/world.ts'
import { isReached } from '../ground/ways.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { startJourney } from '../journey/areas.ts'
import { stillsFor } from '../journey/atLights.ts'
import { layLeg, onToLeg } from '../journey/legs.ts'
import { playRunning } from '../running/play.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { withFolkThings } from '../testing/ownZoo.ts'
import { builtLamps, findEntities, findMoments, goesOn } from '../view/findsView.ts'
import { withOneNight } from './oneNight.ts'
import { atRest, onPiece } from './ownFolk.ts'
import { atScope } from './scope.ts'
import { usableOf } from './usable.ts'
import { walksOf } from './wayThrough.ts'

const night = withOneNight(nightOf(withFolkThings(playRunning(8, 'careful', { days: 9, leaves: true }).run.park), 8 as Seed).act), { level } = night
const the = (kind: FolkThing): NightPiece => level.own!.pieces.find((p) => p.kind === kind)!
const numberOf = (kind: StillKind): number => level.finds!.findIndex((f) => f.kind === kind && f.on)
/** He stands so many metres from the middle of it, in its own frame, his face to what goes on there; everything that hunts is dead. */
function at(kind: FolkThing, x: number, z: number, up: number): BreachAct {
  const p = the(kind), b = night.breach, { fell: _fell, jeep: _jeep, up: _up, ...you } = b.player, spot = onPiece(p, [x, z]), before = level.finds!.find((f) => f.on?.piece === p.id)!.at
  const yaw = Math.atan2(spot.x - before.x, spot.z - before.z)
  return { ...night, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, underground: null, at: spot, yaw, feet: groundAt(level, p) + up } } }
}
function goes(from: BreachAct, seconds: number, use: (t: number) => boolean = () => false): { readonly act: BreachAct; readonly heard: readonly string[] } {
  let now = from
  const heard: string[] = []
  for (let k = 0; k < seconds * TICK_HZ; k++) {
    const next = advanceBreach(now, { ...IDLE_INPUT, use: use(k / TICK_HZ) })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    now = next.state
    heard.push(...findMoments(now.level, now.breach, now.breach.tick / TICK_HZ).map((m) => m.cue.sound))
  }
  return { act: now, heard }
}

test('each stands where he put it, whole, and the night still gets everywhere', () => {
  for (const kind of FOLK_THINGS) expect(the(kind), kind).toBeDefined()
  expect(level.own!.pieces.filter((p) => p.broken && (FOLK_THINGS as readonly string[]).includes(p.kind)).length).toBeLessThan(2)
  const reach = reachOf(level)
  expect(unreached(level, reach)).toEqual([])
  expect(reach.held).toEqual([])
})

test.each([['easel', -1.4, 0.4, 0.54], ['telescope', -1.2, 0.5, 1.1], ['bandstand', 1.6, 1.4, 0.83]] as const)('he walks up on the %s from the ground', (kind, x, z, up) => {
  const p = the(kind), spot = onPiece(p, [x, z])
  expect(isReached(level, walksOf(level).seen, { ...spot, y: p.y + up }, 0.6)).toBe(true)
  // And stands there: he does not fall through it.
  expect(goes(at(kind, x, z, up), 1).act.breach.player.feet).toBeCloseTo(p.y + up, 1)
})

describe('what goes on there', () => {
  it('is the thing itself: nothing else is drawn of it, and no lamp by it', () => {
    for (const kind of ['telephone', 'tap', 'gramophone', 'telescope', 'easel', 'kite', 'bicycle', 'kettle'] as const) expect(numberOf(kind), kind).toBeGreaterThanOrEqual(0)
    const own = new Set(level.finds!.flatMap((f, i) => (f.on ? [`find:${i}`] : [])))
    expect(findEntities(level, night.breach).filter((e) => own.has(e.key.split(':').slice(0, 2).join(':')))).toEqual([])
    expect(builtLamps(level).map((l) => l.key).sort()).toEqual((['fireplace', 'shelter', 'bandstand', 'phone'] as const).map((k) => `lamp:own:${the(k).id}`).sort())
  })
  it.each([['phone', 'telephone', 0, 0.3, 0.1], ['tap', 'tap', 0, 1, 0]] as const)('the %s goes on till he sees to it, and is quiet from then on', (kind, what, x, z, up) => {
    const waits = goes(at(kind, x, z, up), 4), { id } = the(kind)
    expect(new Set(waits.heard)).toContain(`still.${what}`)
    expect(goesOn(level, waits.act.breach)).toContain(id)
    expect(usableOf(level, waits.act.breach)).toMatchObject({ kind: 'left', what })
    const done = goes(waits.act, 8, (t) => t < 0.1)
    expect(done.heard).not.toContain(`still.${what}`)
    expect(goesOn(level, done.act.breach)).not.toContain(id)
  })
  it('the record runs out as he comes, and plays once more when he winds it', () => {
    const { id } = the('bandstand'), waits = goes(at('bandstand', 0, 1.65, 0.83), 4)
    expect(goesOn(level, night.breach)).toContain(id)
    expect(goesOn(level, waits.act.breach)).not.toContain(id)
    expect(usableOf(level, waits.act.breach)).toMatchObject({ kind: 'left', what: 'gramophone' })
    const wound = goes(waits.act, 6, () => true)
    expect(goesOn(level, wound.act.breach)).toContain(id)
    expect(goesOn(level, goes(wound.act, 34).act.breach)).not.toContain(id)
  })
  it('his eye goes to the telescope from its deck, and not from the grass below it', () => {
    expect(usableOf(level, at('telescope', -1.9, -0.4, 1.1).breach)).toMatchObject({ kind: 'scope' })
    expect(usableOf(level, at('telescope', -2.8, -0.4, 0).breach)).toBeNull()
    expect(atScope(goes(at('telescope', -1.7, 0.2, 1.1), 0.5, (t) => t < 0.1).act.breach)).toBe(true)
  })
  it('the telephone is out of reach through the back of its box', () => {
    expect(usableOf(level, at('phone', 0, -1.3, 0).breach)).toBeNull()
  })
  it('there is nothing of it on a night on which he only walks round his park', () => {
    expect((atRest(level).finds ?? []).filter((f) => f.on)).toEqual([])
    expect(goesOn(atRest(level), night.breach)).toEqual([])
  })
})

it('on an island what he built is by none of the night’s roads, and on another of his land it goes on', () => {
  const { isle } = playIsle(5, landingZoo(5), 'sensible', 14, { keepers: 'back' }), own = { ...isle, areas: isle.areas.map((a) => (a.id === 'landing' ? { ...a, site: withFolkThings(a.site) } : a)) }
  const legs = (i: Isle): BreachAct[] => { const first = layLeg(i, startJourney(i)) as BreachAct; return [first, onToLeg(i, first, 1)] }
  const kinds = (a: BreachAct): string[] => (a.level.finds ?? []).filter((f) => (STILL_KINDS as readonly string[]).includes(f.kind)).map((f) => f.kind).sort()
  const [, had] = legs(isle), [landing, road] = legs(own)
  expect(kinds(had!).length).toBeGreaterThan(4)
  expect(kinds(landing!)).toEqual(['bicycle', 'easel', 'gramophone', 'kettle', 'kite', 'tap', 'telephone', 'telescope'])
  expect(kinds(road!).filter((k) => k !== 'swing')).toEqual([])
}, 240_000)

it('a road keeps what he has not built', () => {
  const spec = (seed: number, built?: readonly StillKind[]): Pick<RoadSpec, 'seed' | 'camps' | 'built'> => ({ seed, camps: [], ...(built ? { built } : {}) })
  for (let seed = 1; seed < 200; seed += 7) {
    const had = stillsFor(spec(seed)), left = stillsFor(spec(seed, ['tap', 'telephone']))
    expect(left).toEqual(had.filter((k) => k !== 'tap' && k !== 'telephone'))
  }
})
