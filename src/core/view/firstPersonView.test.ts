/**
 * Unit `fp-view`: the first-person view models (the breach and the pen walk), pure and in Node,
 * on the hand-built corridor level. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { BreachAct, PenWalk } from '../../contract/game.ts'
import { assetSpec, isAssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { AMMO, HOLDS, PLAYER } from '../data/breach.ts'
import { FLARE } from '../data/animals.ts'
import { FENCES } from '../data/parts.ts'
import { DEMO_WALK_WARNING, PEN_WALK, RISK } from '../data/risk.ts'
import { SPECIES } from '../data/species.ts'
import { actorId, flareId, memberId, packId, relayId, seedOf, tickOf } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { pending } from '../../testing/pending.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { breachScenery, breachView, penWalkScenery, penWalkView } from './firstPersonView.ts'

const LIVE = true
const test = pending('fp-view', LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }

describe('the breach view', () => {
  test('the scenery is built once per level, with unique keys and listed assets', () => {
    const s = breachScenery(level, park)
    const keys = s.entities.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const e of s.entities) expect(isAssetName(e.asset)).toBe(true)
    expect(breachScenery(level, park)).toEqual(s)
  })

  test('the camera is at the player\'s eye; the HUD counts rounds, flares and relays; it is night', () => {
    const v = breachView(act, [])
    expect(v.mode).toBe('breach')
    expect(v.camera.at).toEqual({ x: act.breach.player.at.x, y: PLAYER.eyeHeight, z: act.breach.player.at.z })
    expect(v.hud).toMatchObject({ rounds: 12, flares: 1, relaysOn: 0, relaysTotal: 1, headlineNear: false })
    expect(v.lighting).toBe('breachNight')
    for (const e of v.entities) expect(isAssetName(e.asset)).toBe(true)
  })
})

// ---------------------------------------------------------------- the rules the view shows

const withBreach = (patch: Partial<BreachAct['breach']>, lvl: BreachAct['level'] = level): BreachAct => ({ ...act, level: lvl, breach: { ...act.breach, ...patch } })
const at = (x: number, y: number) => corridorPoint(x, y)
const keyed = (v: { entities: readonly EntityView[] }, key: string) => v.entities.find((e) => e.key === key)

describe('the breach HUD', () => {
  test('r67, r83: rounds count against the station refill of 24', () => {
    const hud = breachView(withBreach({ rounds: 7, flares: 0 }), []).hud
    expect(hud).toMatchObject({ rounds: 7, roundsMax: AMMO.stationRounds, flares: 0 })
  })

  test('R13: the headline is near while its call has sounded and its strike has not ended', () => {
    const phase = (p: BreachAct['breach']['headline']['phase']) => breachView(withBreach({ headline: { ...act.breach.headline, phase: p } }), []).hud.headlineNear
    expect([phase('away'), phase('called'), phase('striking'), phase('contain')]).toEqual([false, true, true, false])
  })

  test('r62 to r65: the detail lists every member as with you, waiting, injured or culled, then dead', () => {
    const rows = (a: BreachAct) => breachView(a, []).hud.detail.map((d) => `${d.name}:${d.state}`)
    expect(rows(act)).toEqual(['Okafor:withYou', 'Reyes:injured', 'Dana:waiting', 'Marsh:culled', 'Abara:culled', 'Lindqvist:culled'])
    expect(rows(withBreach({ withYou: [], dead: [memberId(0)] }))[0]).toBe('Okafor:dead')
  })

  test('R5, r66: the roll call is on screen at the bunker door and gone across the park', () => {
    const door = at(6, 10)
    const player = (p: { x: number; z: number }) => ({ ...act.breach.player, at: p })
    expect(breachView(withBreach({ phase: 'crossing', player: player(door) }), []).hud.rollCall).toEqual(level.rollCall)
    expect(breachView(withBreach({ phase: 'crossing', player: player(at(12, 10)) }), []).hud.rollCall).toBeNull()
  })

  test('r77: at a dead relay the prompt asks to hold use, and counts the hold to 10 seconds', () => {
    const relay = at(12, 10)
    const near = withBreach({ phase: 'crossing', player: { ...act.breach.player, at: relay } })
    expect(breachView(near, []).hud.prompt).toMatchObject({ key: 'interact', text: 'Hold use to restore the relay' })
    const holding = withBreach({ ...near.breach, holding: { target: { relay: relayId(0) }, seconds: 4.5 } })
    expect(breachView(holding, []).hud.prompt?.text).toBe(`Restoring the relay: 4 of ${HOLDS.relaySeconds} s`)
  })

  test('r92: at the strongpoint the choice offers contain only past the contain line', () => {
    const offered = breachView(withBreach({ phase: 'atStrongpoint' }), []).hud.prompt
    expect(offered).toMatchObject({ key: 'choose', options: ['contain', 'escape'] })
    const sold = { ...level, ending: { ...level.ending, containOffered: false } }
    expect(breachView(withBreach({ phase: 'atStrongpoint' }, sold), []).hud.prompt?.options).toEqual(['escape'])
  })

  test('the map marks relays by number, stations with who waits there and their flare, packs, the strongpoint and you', () => {
    const map = breachView(act, []).hud.map
    expect(map).not.toBeNull()
    const markers = map?.markers ?? []
    expect(markers.find((m) => m.kind === 'station')).toMatchObject({ label: 'Dana', flare: true })
    expect(markers.filter((m) => m.kind === 'relay').map((m) => m.label)).toEqual(['1'])
    expect(markers.some((m) => m.kind === 'pack') && markers.some((m) => m.kind === 'strongpoint') && markers.some((m) => m.kind === 'player')).toBe(true)
    const station = level.stations[0]!.cell
    expect(breachView(withBreach({ flaredStations: [station] }), []).hud.map?.markers.find((m) => m.kind === 'station')?.flare).toBe(false)
  })

  test('R19: the map shows the progress held so far on a relay; the walk is drawn as a way and pens are named', () => {
    const map = breachView(withBreach({ relayProgress: [HOLDS.relaySeconds / 2] }), []).hud.map
    expect(map?.markers.find((m) => m.kind === 'relay')?.progress).toBe(0.5)
    expect(map?.ground.filter((g) => g === 'walk').length).toBeGreaterThan(5)
    expect(map?.pens.map((p) => p.name).sort()).toEqual(park.pens.map((p) => SPECIES[p.species].name).sort())
  })
})

describe('the breach world', () => {
  test('r75: relays light when on, and the strongpoint door opens when every relay is', () => {
    const dark = breachView(act, [])
    expect(keyed(dark, 'relay:0')?.clip).toBe('dead')
    expect(keyed(dark, 'building:strongpoint')?.clip).toBe('closed')
    const lit = breachView(withBreach({ relaysOn: [true] }), [])
    expect(keyed(lit, 'relay:0')?.clip).toBe('on')
    expect(keyed(lit, 'beacon:0')?.clip).toBe('on')
    expect(keyed(lit, 'building:strongpoint')?.clip).toBe('open')
    // The park's lamps are posts; the opening's set carries its own lights inside it.
    for (const view of [dark, lit]) for (const lamp of view.lamps.filter((l) => !l.key.startsWith('lamp:opening:'))) {
      expect(keyed(view, lamp.key)).toMatchObject({ asset: 'prop.lamp', clip: lamp.on ? 'on' : 'dead' })
    }
    expect(lit.lamps.filter((l) => l.on).length).toBeGreaterThan(dark.lamps.filter((l) => l.on).length)
  })

  test('actors draw with the clip of their mode; a dead one plays its death from the mode timer', () => {
    const compy = (id: number, mode: 'feeding' | 'dead' | 'stalk', timer: number) => ({ id: actorId(id), kind: 'compy' as const, at: at(12, 10), facing: 0, mode, timer, rounds: 1, pack: packId(0), pen: null, cause: null })
    const v = breachView(withBreach({ actors: [compy(1, 'feeding', 2), compy(2, 'dead', 0.5), compy(3, 'stalk', 1)] }), [])
    expect([keyed(v, 'actor:1')?.clip, keyed(v, 'actor:2')?.clip, keyed(v, 'actor:3')?.clip]).toEqual(['eat', 'death', 'walk'])
    expect(keyed(v, 'actor:2')?.clipTime).toBe(0.5)
    expect(keyed(v, 'actor:1')?.asset).toBe('animal.compy')
  })

  test('r84: the member who takes a lethal hit appears ahead of you and the camera shakes', () => {
    const tick = tickOf(90)
    const hit = { tick: tickOf(75), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true }
    const v = breachView(withBreach({ tick, hits: [hit] }), [])
    expect(v.camera.hitSecondsAgo).toBeCloseTo(0.5)
    expect(keyed(v, 'member:0')).toMatchObject({ asset: 'person.detail', clip: 'death' })
    const later = breachView(withBreach({ tick: tickOf(900), hits: [hit] }), [])
    expect(later.camera.hitSecondsAgo).toBeNull()
    expect(keyed(later, 'member:0')).toBeUndefined()
  })

  test('r83, R5: members waiting at a station stand there until collected', () => {
    // Each member is drawn as their own person: the variant is the MemberId (docs/art/people/crew.png).
    expect(keyed(breachView(act, []), 'member:2')).toMatchObject({ asset: 'person.detail', clip: 'wait', variant: 2 })
    expect(keyed(breachView(withBreach({ waiting: [] }), []), 'member:2')).toBeUndefined()
  })

  test('r82: a burning flare draws with its glow and a red light', () => {
    const v = breachView(withBreach({ activeFlares: [{ id: flareId(4), at: at(9, 10), secondsLeft: 3 }] }), [])
    expect(keyed(v, 'flare:4')).toMatchObject({ asset: 'prop.flare', clip: 'burn' })
    expect(keyed(v, 'flare:4:glow')?.asset).toBe('fx.flare-glow')
    expect(v.lamps.find((l) => l.key === 'flare:4')?.on).toBe(true)
  })

  test('the hands and the rifle are eye assets, drawn with the camera; a carried flare rides in the left hand', () => {
    const held = (b: BreachAct) => breachView(b, []).entities.filter((e) => assetSpec(e.asset).pivot === 'eye').map((e) => e.asset).sort()
    expect(held(withBreach({ flares: 0 }))).toEqual(['fp.hands', 'fp.rifle'])
    expect(held(withBreach({ flares: 1 }))).toEqual(['fp.flare', 'fp.hands', 'fp.rifle'])
  })

  test('a flare just thrown plays the throw on the hands and the flare, then the hands go back to the walk', () => {
    const thrown = (burnt: number) => breachView(withBreach({ flares: 0, activeFlares: [{ id: flareId(4), at: at(9, 10), secondsLeft: FLARE.burnSeconds - burnt }] }), [])
    expect(keyed(thrown(0.25), 'held:hands')).toMatchObject({ clip: 'throw', clipTime: 0.25 })
    expect(keyed(thrown(0.25), 'held:flare')).toMatchObject({ clip: 'throw', clipTime: 0.25 })
    expect(keyed(thrown(5), 'held:hands')?.clip).toBe('walk')
    expect(keyed(thrown(5), 'held:flare')).toBeUndefined()
  })

  test('r69: held pens stand fenced by tier with a closed gate; loose pens leave broken bays and an open gate', () => {
    const [loose, held] = park.pens
    if (!loose || !held) throw new Error('the fixture park has two pens or more')
    const animals = park.pens.map((p) => ({ pen: p.id, species: p.species, state: p.id === loose.id ? ('loose' as const) : ('held' as const), cause: { kind: 'fence' as const, pen: p.id }, cells: penCells(p) }))
    const s = breachScenery({ ...level, animals }, park)
    const of = (pen: number) => s.entities.filter((e) => e.key.startsWith(`pen:${pen}:`))
    const fences = [...of(held.id), ...breachView({ ...act, level: { ...level, animals } }, []).entities.filter((e) => e.key.startsWith(`pen:${held.id}:`))]
    expect(fences.some((e) => e.asset === FENCES[held.tier].asset)).toBe(true)
    expect(of(held.id).find((e) => e.asset === 'gate.pen')?.clip).toBe('closed')
    expect(of(loose.id).some((e) => e.asset === FENCES[loose.tier].asset)).toBe(false)
    expect(of(loose.id).some((e) => e.asset === 'fence.broken')).toBe(true)
    expect(of(loose.id).find((e) => e.asset === 'gate.pen')?.clip).toBe('open')
  })

  test('r75: an electric pen fence is dead in the breach until a relay of its pen is on', () => {
    const electric = park.pens.find((p) => FENCES[p.tier].asset === 'fence.electric')
    if (!electric) throw new Error('the fixture park has an electric pen')
    const animals = park.pens.map((p) => ({ pen: p.id, species: p.species, state: 'held' as const, cause: { kind: 'fence' as const, pen: p.id }, cells: penCells(p) }))
    const lvl = { ...level, animals, relays: [{ ...level.relays[0]!, pen: electric.id }] }
    const bays = (v: { entities: readonly EntityView[] }) => v.entities.filter((e) => e.key.startsWith(`pen:${electric.id}:fence:`))
    expect(bays(breachScenery(lvl, park))).toEqual([])
    const dark = bays(breachView(withBreach({ relaysOn: [false] }, lvl), []))
    const lit = bays(breachView(withBreach({ relaysOn: [true] }, lvl), []))
    expect(dark.length).toBeGreaterThan(0)
    expect(dark.every((e) => e.asset === 'fence.electric' && e.clip === 'dead')).toBe(true)
    expect(lit.map((e) => [e.key, e.clip])).toEqual(dark.map((e) => [e.key, 'on']))
  })

  test('the scenery puts a station and its regulation sign at every station', () => {
    const s = breachScenery(level, park)
    const assets = new Set(s.entities.map((e) => e.asset))
    // R51: the command center is the opening's set, the tunnel and the console (the dome is in each frame).
    for (const a of ['station.security', 'prop.sign.regulation', 'opening.tunnel', 'bunker.console', 'ground.path'] as const) expect(assets.has(a), a).toBe(true)
  })
})

describe('the pen walk', () => {
  const pen = park.pens[0]!
  const walk = (purpose: PenWalk['purpose'], tick = 0): PenWalk => ({
    pen: pen.id,
    purpose,
    tick: tickOf(tick),
    player: { ...act.breach.player, at: at(3, 3) },
    animal: { at: at(4, 4), facing: 0, moving: true },
    gate: at(3, 2),
    sweetSpot: { at: at(4, 3), found: false },
    defect: null,
  })

  test('r5: the demo walk warns that entering an active pen is dangerous, in daylight at eye height', () => {
    const v = penWalkView(park, walk('demo'), [])
    expect(v.hud.caption).toBe(DEMO_WALK_WARNING)
    expect(v).toMatchObject({ mode: 'penWalk', lighting: 'builderDay', rain: false })
    expect(v.camera.at.y).toBe(PEN_WALK.eyeHeight)
    expect(keyed(v, `animal:${pen.id}`)).toMatchObject({ asset: SPECIES[pen.species].asset, clip: 'walk' })
  })

  test('r44, R2: an inspection carries its warning', () => {
    expect(penWalkView(park, walk('inspect'), []).hud.caption).toBe(RISK.inspect.warning)
  })

  test('the pen walk scenery is deterministic, with unique keys and listed assets, and the pen fenced', () => {
    const s = penWalkScenery(park, walk('inspect'))
    expect(penWalkScenery(park, walk('inspect'))).toEqual(s)
    const keys = s.entities.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const e of s.entities) expect(isAssetName(e.asset)).toBe(true)
    expect(s.entities.some((e) => e.asset === 'gate.pen')).toBe(true)
  })
})
