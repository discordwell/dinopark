/**
 * Unit `fp-view`: the first-person view model of the breach, pure and in Node,
 * on the hand-built corridor level. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import { GUARD_SCENE_LONGEST, guardDown, guardSceneOf } from '../guardScene.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { assetSpec, isAssetName } from '../../contract/asset-names.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import type { ActorId, SiteCell } from '../../contract/ids.ts'
import type { Actor, ActorAttention } from '../../contract/breach.ts'
import type { CellKind } from '../../contract/level.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { SITE } from '../data/scale.ts'
import { AMMO, COMPANION, HOLDS, PLAYER, QUIET_SENDS } from '../data/breach.ts'
import { HELD_05 } from '../data/held.ts'
import { HUNTER_SIGHT, LARGE, STRIKE_WARNING, TRUCE } from '../data/animals.ts'
import { BRASS, BREACH_HUD, GROWL_BODY, GUARD_SCENE, EYES, HURT_HELD, SHOT_READ, FOOTFALLS, HANDS, KEYCAP_AT, LEVER, MAP_FACE, MEND_SIGN, NIGHT_PLANTS, NIGHT_RAIL, PEN_GATE, SPARE_CENTER, STAMP, STATION_ROOM, STRONGPOINT_DOOR, WARNING, WITNESS, RUN_EYES } from '../data/look.ts'
import { FENCES } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { actorId, cellAt, cellCentreWorld, cellX, cellY, memberId, packId, relayId, seedOf, tickOf } from '../ids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { forward } from '../geom/vec2.ts'
import { penCells } from '../park/footprint.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { leadOf } from '../breach/lead.ts'
import { startOpening } from '../breach/opening.ts'
import { pending } from '../../testing/pending.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { penNumber, v3 } from './parkPlan.ts'
import { breachScenery, breachView, manRoute, routeLeg, routeWay, shotLine, strongpointDoor, tornRails } from './firstPersonView.ts'
import { jobsOf, shelterVariant } from './jobs.ts'
import { helpLine } from './help.ts'
import { keycapLine } from './keycaps.ts'
import { IDLE_UI } from './screen.ts'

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

  // Regression (the fourth night, frame 28): two upright red-topped shapes beside a kiosk were heliconia; the stranger walked 20 m toward them.
  test('art/doors: at night a heliconia off the forest is the lowered bed, and the forest keeps its crowns', () => {
    const plants = breachScenery(level, park).entities.filter((e) => e.asset === 'plant.heliconia')
    const low = plants.filter((e) => !e.key.startsWith('tree:'))
    expect(low.length).toBeGreaterThan(0)
    for (const e of low) expect(e.variant).toBeGreaterThanOrEqual(NIGHT_PLANTS.heliconiaLow)
    for (const e of plants.filter((e) => e.key.startsWith('tree:'))) expect(e.variant ?? 0).toBeLessThan(NIGHT_PLANTS.heliconiaLow)
  })

  test('art/doors: where a loose animal got out, one guest rail by its gate is torn through', () => {
    const loose = park.pens.find((p) => level.animals.some((a) => a.pen === p.id && a.state !== 'held'))!
    const m = level.cellWorldMetres
    const rail = (key: string, cell: SiteCell, dx = 0): EntityView => ({ key, asset: 'fence.light', at: { x: (cellX(cell) + 0.5) * m + dx, y: 0, z: (cellY(cell) + 0.5) * m }, facing: 0, clip: null, clipTime: 0, scale: 1, length: 6, tint: 'none' }) as EntityView
    // A rail on every cell of the loose pen, and one far off.
    const near = penCells(loose).map((c, i) => rail(`rail:${i}`, c))
    const far = rail('rail:far', penCells(loose)[0]!, 10 * m)
    const out = tornRails([...near, far], level, park)
    expect(out.filter((e) => e.variant === NIGHT_RAIL.torn)).toHaveLength(1)
    expect(out.find((e) => e.key === 'rail:far')?.variant).toBeUndefined()
    // With no rail near any gate, none is torn.
    expect(tornRails([far], level, park).some((e) => e.variant === NIGHT_RAIL.torn)).toBe(false)
  })

  test('the camera is at the player\'s eye; the HUD counts rounds and the door\'s jobs; it is night', () => {
    const v = breachView(act, [])
    expect(v.camera.at).toEqual({ x: act.breach.player.at.x, y: PLAYER.eyeHeight, z: act.breach.player.at.z })
    expect(v.hud).toMatchObject({ rounds: 12, headlineNear: false })
    // Round ten (gameplay's 09:10Z): the jobs are the errands the way out needs (doorRelays), the lead not among them;
    // round fifteen: counted on the shelter door's sockets, not in words.
    const two = { ...level, relays: [level.relays[0]!, { ...level.relays[0]!, id: 1 as typeof level.relays[0]['id'] }], doorRelays: [1 as typeof level.relays[0]['id']] }
    const counted = breachView(withBreach({ relaysOn: [true, false] }, two), []).hud
    expect(counted.jobs).toMatchObject({ sockets: 1, jobs: [{ done: false }] })
    expect(v.lighting).toBe('breachNight')
    for (const e of v.entities) expect(isAssetName(e.asset)).toBe(true)
  })
})

// ---------------------------------------------------------------- the rules the view shows

const withBreach = (patch: Partial<BreachAct['breach']>, lvl: BreachAct['level'] = level): BreachAct => ({ ...act, level: lvl, breach: { ...act.breach, ...patch } })
const at = (x: number, y: number) => corridorPoint(x, y)
const keyed = (v: { entities: readonly EntityView[] }, key: string) => v.entities.find((e) => e.key === key)
const at3 = corridorPoint(3, 10)

describe('the breach HUD', () => {
  // Look round nineteen (05 rule 3, staged on lane/gameplay 424d5efe's BreachState.hurt): hurt shows from the hit's tick
  // until the rules mend you, with the seconds since the hit; well, nothing.
  test('05 rule 3: hurt is carried from the rules\' hurt, with the seconds since the hit, and gone once mended', () => {
    const tick = act.breach.tick
    const hurt = { hurt: { at: tick - 3 * TICK_HZ, by: 0 } } as unknown as Partial<BreachAct['breach']>
    expect(breachView(withBreach(hurt), []).hurt?.seconds).toBeCloseTo(3)
    expect(breachView(withBreach({}), []).hurt).toBeUndefined()
    // art/stun: hurt, the hands and the rifle wear the kit's blood; well, their own.
    const held = (v: ReturnType<typeof breachView>) => v.entities.filter((e) => e.key === 'held:hands' || e.key === 'held:rifle')
    expect(held(breachView(withBreach({ ...hurt, armed: true }), [])).map((e) => e.variant)).toEqual([HURT_HELD.variant, HURT_HELD.variant])
    expect(held(breachView(withBreach({ armed: true }), [])).every((e) => e.variant !== HURT_HELD.variant)).toBe(true)
  })

  // Look round twenty-four (stranger S: "Mending takes 60 to 140 s, silently"; a lit station mends you at once): hurt, a
  // lit station shows the first-aid sign over its doorway; well, none.
  test('05 rule 3: hurt, each lit station carries its first-aid sign over its doorway; well, none', () => {
    const tick = act.breach.tick
    const hurt = { hurt: { at: tick - 3 * TICK_HZ, by: 0 } } as unknown as Partial<BreachAct['breach']>
    const on = { relaysOn: level.relays.map(() => true) }
    const [w, tall, l] = assetSpec('station.security').size
    const station = cellCentreWorld(level.stations[0]!.cell, level.cellWorldMetres)
    expect(breachView(withBreach({ ...hurt, ...on }), []).mends).toEqual([{ x: station.x - w / 4, y: tall + MEND_SIGN.above, z: station.z + l / 2 }])
    expect(breachView(withBreach(on), []).mends).toBeUndefined()
  })
  // Look round twenty-seven (stranger W: "six green first-aid crosses popped up hanging in the air all over the field (no
  // idea why)"; three or four over the watchers' heads in look's frames): hurt, one cross, the nearest lit station's, and
  // none while an animal minds you.
  test('hurt: one first-aid sign, the nearest lit station\'s, and none while an animal minds you (stranger W)', () => {
    const tick = act.breach.tick
    const hurt = { hurt: { at: tick - 3 * TICK_HZ, by: 0 } } as unknown as Partial<BreachAct['breach']>
    const on = { relaysOn: level.relays.map(() => true) }
    const [w, , l] = assetSpec('station.security').size
    const far = cellCentreWorld(level.stations[level.stations.length - 1]!.cell, level.cellWorldMetres)
    const by = { x: far.x, z: far.z + l / 2 + 6 }
    const player = { ...act.breach.player, at: by, inside: null }
    const quiet = breachView(withBreach({ ...hurt, ...on, player, actors: [] }), []).mends ?? []
    expect(quiet).toHaveLength(1)
    expect(quiet[0]!.x).toBeCloseTo(far.x - w / 4)
    expect(quiet[0]!.z).toBeCloseTo(far.z + l / 2)
    const minding = [{ id: actorId(0), kind: 'velociraptor' as const, at: { x: by.x + 8, z: by.z }, facing: 0, mode: 'stalk' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }]
    expect(breachView(withBreach({ ...hurt, ...on, player, actors: minding }), []).mends).toBeUndefined()
  })
  test('05 rule 3: a man the cut cut off waits in the row while he waits at his station, and is with you once he joins', () => {
    const station = act.level.stations[0]!.cell
    const state = (b: Partial<BreachAct['breach']>) => breachView(withBreach(b), []).hud.detail.find((d) => d.member === memberId(2))?.state
    expect(state({ waiting: [{ station, members: [memberId(2)] }], dead: [], opening: null })).toBe('waiting')
    expect(state({ waiting: [], dead: [] })).toBe('withYou')
  })

  test('r67, r83: rounds count against what the rifle holds, 12 (one row)', () => {
    const hud = breachView(withBreach({ rounds: 7 }), []).hud
    expect(hud).toMatchObject({ rounds: 7, roundsMax: AMMO.doorRifle.holds })
    expect(hud.roundsMax).toBeLessThanOrEqual(BRASS.perRow)
  })

  test('R13: the headline is near while its call has sounded and its strike has not ended', () => {
    const phase = (p: BreachAct['breach']['headline']['phase']) => breachView(withBreach({ headline: { ...act.breach.headline, phase: p } }), []).hud.headlineNear
    expect([phase('away'), phase('called'), phase('striking'), phase('contain')]).toEqual([false, true, true, false])
  })

  // R116: every living member is with you from the door; nobody is listed as waiting anywhere, even in a save from before.
  test('r62 to r65, R116, R160: the detail lists every member the cull left as with you or injured, then dead', () => {
    const rows = (a: BreachAct) => breachView(a, []).hud.detail.map((d) => `${d.name}:${d.state}`)
    // R160: the cut's cull is fewer men, not crossed ones: after the opening, with the claw's man taken in your frame, he
    // alone is crossed; taken unseen (or on a save from before), he is not in the row either.
    expect(rows(withBreach({ withYou: [memberId(0), memberId(2)], grabSeen: true }))).toEqual(['Okafor:withYou', 'Reyes:injured', 'Dana:withYou', 'Marsh:culled'])
    expect(rows(withBreach({ withYou: [memberId(0), memberId(2)] }))).toEqual(['Okafor:withYou', 'Reyes:injured', 'Dana:withYou'])
    // 05 rule 3 over R116 (look round seventeen): a man the cut cut off waits at his station (the corridor's Dana) and
    // waits in the row; nobody else does.
    expect(rows(act).filter((r) => r.endsWith(':waiting'))).toEqual(['Dana:waiting'])
    // Round ten, found in the frames of the tunnel: in the opening the members not yet with you (the rules' waiting,
    // emptied at the door) drew as dead, YOUR DETAIL 0/6 ALIVE at the claw.
    expect(rows(withBreach({ withYou: [], waiting: [{ station: level.stations[0]!.cell, members: [memberId(0), memberId(2)] }], opening: startOpening(level) }))).toEqual(['Okafor:withYou', 'Reyes:injured', 'Dana:withYou', 'Marsh:withYou'])
    expect(rows(withBreach({ withYou: [], dead: [memberId(0)] }))[0]).toBe('Okafor:dead')
  })


  test('r77: at a dead relay the prompt asks to hold use, and counts the hold to 10 seconds', () => {
    const relay = at(12, 10)
    const near = withBreach({ phase: 'crossing', player: { ...act.breach.player, at: relay } })
    expect(breachView(near, []).hud.prompt).toMatchObject({ key: 'interact', text: 'Hold use to restore the relay' })
    // Edited by the gameplay lane, 2026-12-18 (R115: a relay keeps every second held): the count is the relay's progress.
    const holding = withBreach({ ...near.breach, holding: { target: { relay: relayId(0) }, seconds: 1 }, relayProgress: near.breach.relayProgress.map((_, i) => (i === 0 ? 4.5 : 0)) })
    expect(breachView(holding, []).hud.prompt?.text).toBe(`Restoring the relay: 4 of ${HOLDS.relaySeconds} s`)
  })

  // Round sixteen (stranger local-3: "in the red light my own hands on the relay looked like a raptor's claws"): the hands
  // and rifle played the one-shot 'interact' at the hold's seconds, its reach over at 1.35 s and the rifle at the ready
  // beside it. Through a hold both play the kit's 'hold' at the pull's share: the rifle lowered, the hand on the lever.
  test('through a hold the hands and the rifle play the pull at its share, however long it has been held', () => {
    const near = withBreach({ phase: 'crossing', armed: true, player: { ...act.breach.player, at: at(12, 10) } })
    const share = 0.25
    const holding = withBreach({ ...near.breach, holding: { target: { relay: relayId(0) }, seconds: 40 }, relayProgress: near.breach.relayProgress.map((_, i) => (i === 0 ? HOLDS.relaySeconds * share : 0)) })
    const held = breachView(holding, []).entities.filter((e) => e.key === 'held:hands' || e.key === 'held:rifle')
    expect(held.map((e) => [e.key, e.clip, e.clipTime])).toEqual([['held:hands', 'hold', share], ['held:rifle', 'hold', share]])
  })

  // Look round thirty (stranger A, notes/play/nights-a n3-029: "Holding E from 1.5 m did nothing"; local-8: "the E only showed
  // from one side"): the kit's key on the lever's face was edge-on from the side. The lever's E is the screen's keycap over
  // the lever, held, the same from every side within reach, and no key is drawn on the lever itself.
  test('the lever\'s E stands over the lever from every side within reach, as a held key, and none is drawn on the lever', () => {
    const near = withBreach({ phase: 'crossing', player: { ...act.breach.player, at: at(12, 10), walkedMetres: 40 } })
    const box = keyed(breachView(near, []), 'relay:0')!
    const round = [0, 1, 2, 3].map((q) => {
      const a = box.facing + (q * Math.PI) / 2
      const reach = PLAYER.relayReachMetres - 0.3
      return withBreach({ phase: 'crossing', player: { ...act.breach.player, at: { x: box.at.x + Math.sin(a) * reach, z: box.at.z + Math.cos(a) * reach }, walkedMetres: 40 } })
    })
    for (const side of round) {
      const caps = breachView(side, []).keycaps ?? []
      expect(caps).toEqual([{ keys: ['E'], at: { x: box.at.x, y: KEYCAP_AT.lever, z: box.at.z }, hold: true }])
      expect(breachView(side, []).entities.filter((e) => e.asset === 'prop.keycap')).toEqual([])
    }
  })

  // R87: the hold is read from a step back with the park in view, on the box, not as a thin bar at the frame's centre.
  test('R35, R87: the hold at a relay is a share that fills on its box and on the bar, and the one instruction is two words until the hold starts', () => {
    const near = withBreach({ phase: 'crossing', player: { ...act.breach.player, at: at(12, 10), walkedMetres: 40 } })
    expect(breachView(near, []).hud.hold).toBeNull()
    // Round fifteen (05 section 6): with keys, an E keycap on the lever and no words.
    expect(keycapLine(near)).toBe('Hold E')
    expect(helpLine(near, IDLE_UI)).toBe('')
    expect(helpLine(near, IDLE_UI, 'touch')).toBe('Hold Use')
    // Edited by the gameplay lane, 2026-12-18 (look's ask of 07:48Z): while held, the relay's share is also the bar.
    const holding = withBreach({ ...near.breach, holding: { target: { relay: relayId(0) }, seconds: HOLDS.relaySeconds / 4 }, relayProgress: near.breach.relayProgress.map((_, i) => (i === 0 ? HOLDS.relaySeconds / 4 : 0)) })
    expect(breachView(holding, []).hud.hold).toBeCloseTo(0.25)
    const kept = withBreach({ ...near.breach, relayProgress: near.breach.relayProgress.map((_, i) => (i === 0 ? HOLDS.relaySeconds / 4 : 0)) })
    expect(breachView(kept, []).holds).toEqual([expect.objectContaining({ key: `relay:${relayId(0)}`, share: 0.25 })])
    expect(helpLine(holding, IDLE_UI)).toBe('')
    const away = withBreach({ ...near.breach, player: { ...near.breach.player, at: at(3, 10) } })
    expect(helpLine(away, IDLE_UI)).toBe('')
  })

  // R153 (2026-12-19, 05 decision 9): the flares are gone. Stranger P (sprawling 247) met "a red tube with a drawn face
  // in my left hand after the first rack"; stranger Q's flare "lit itself at the first crate and F did nothing". Nothing of it is left.
  test('R153: no flare in the hands, on the HUD, on the map or in the keys, with an animal near or not', () => {
    const crossing = withBreach({ phase: 'crossing', attention: [], relaysOn: act.breach.relaysOn.map(() => false), player: { ...act.breach.player, at: at(2, 2), walkedMetres: 40 } })
    const near = withBreach({ ...crossing.breach, attention: [{ state: 'warning', seconds: 2, by: 'sight' }] as unknown as BreachAct['breach']['attention'] })
    for (const a of [crossing, near]) {
      const v = breachView(a, [])
      expect(v.entities.filter((e) => e.asset.includes('flare'))).toEqual([])
      expect(v.hud).not.toHaveProperty('flares')
      expect(v.hud.map?.markers.some((m) => 'flare' in m) ?? false).toBe(false)
      expect((v.keycaps ?? []).flatMap((k) => k.keys as readonly string[])).not.toContain('F')
    }
  })

  // Regression (2026-12-17, the first stranger's night): HOLD M FOR THE MAP was the only line on screen all night.
  // And (round four's replay) it came back mid-night while timed: now it reads the rules' heldOnce. Look round thirty
  // (local-8: "Tab opened a paper map, which I found by guessing"): no M in the middle at two minutes; the folded map with
  // its key stands in the corner from the first moment the map is in hand until it is first raised, and never after.
  test('the folded map shows its key from the opening\'s end to a player who has never raised the map, and never once it has been', () => {
    const tick = (s: number) => tickOf(Math.round(s * 30))
    const map = { raisedSeconds: 0, circle: null, notes: [] }
    const at = (s: number, heldOnce: boolean) => withBreach({ phase: 'crossing', opening: null, tick: tick(s), map: heldOnce ? { ...map, heldOnce: true } : map, relaysOn: act.breach.relaysOn.map(() => false), player: { ...act.breach.player, at: at3, walkedMetres: 40 } })
    for (const s of [30, BREACH_HUD.mapHintSeconds * 5]) {
      expect(breachView(at(s, false), []).foldedMap).toBe(true)
      expect(breachView(at(s, true), []).foldedMap).toBeUndefined()
      expect(keycapLine(at(s, false))).toBe('')
    }
  })

  test('r92: at the strongpoint the choice offers contain only past the contain line', () => {
    const offered = breachView(withBreach({ phase: 'atStrongpoint' }), []).hud.prompt
    expect(offered).toMatchObject({ key: 'choose', options: ['contain', 'escape'] })
    const sold = { ...level, ending: { ...level.ending, containOffered: false } }
    expect(breachView(withBreach({ phase: 'atStrongpoint' }, sold), []).hud.prompt?.options).toEqual(['escape'])
  })

  test('the map marks relays by number, stations (with no names, R116), packs, the strongpoint and you', () => {
    const map = breachView(act, []).hud.map
    expect(map).not.toBeNull()
    const markers = map?.markers ?? []
    expect(markers.find((m) => m.kind === 'station')).toMatchObject({ label: '' })
    expect(markers.filter((m) => m.kind === 'relay').map((m) => m.label)).toEqual(['1'])
    expect(markers.some((m) => m.kind === 'pack') && markers.some((m) => m.kind === 'strongpoint') && markers.some((m) => m.kind === 'player')).toBe(true)
  })

  test('R19: the map shows the progress held so far on a relay; the walk is drawn as a way', () => {
    const map = breachView(withBreach({ relayProgress: [HOLDS.relaySeconds / 2] }), []).hud.map
    expect(map?.markers.find((m) => m.kind === 'relay')?.progress).toBe(0.5)
    expect(map?.ground.filter((g) => g === 'walk').length).toBeGreaterThan(5)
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

  // Round thirteen: a stunned large animal was drawn in the old 'stunned' sag for its whole stun wherever no man's scene posed
  // it (a page opened during it), not Astra's fall, breathing hold and rise that the scene plays (art/stun).
  test('a stunned large animal falls, lies breathing and rises on the rules\' clock', () => {
    const total = GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds
    const tri = (timer: number): Actor => ({ id: actorId(4), kind: 'triceratops', at: at(12, 10), facing: 0, mode: 'stunned', timer, rounds: -1, pack: null, pen: null, cause: null, damaged: true })
    const drawn = (timer: number) => keyed(breachView(withBreach({ actors: [tri(timer)] }), []), 'actor:4')
    expect(drawn(total - 1)).toMatchObject({ clip: 'stunFall', clipTime: expect.closeTo(1, 6) })
    expect(drawn(total - 10)).toMatchObject({ clip: 'stunHold' })
    expect(drawn(1)).toMatchObject({ clip: 'stunRise', clipTime: expect.closeTo(GUARD_SCENE.riseSeconds - 1, 6) })
  })

  // Lane/actors round sixteen (the second fight, lane/pack's Actor.turned): the screen is told who has turned and how, so it
  // can draw the wounded one leaving, the followers watching and the mate crying over its dead (src/game/fp/actors.ts).
  test('the view names each living turned pack hunter, its phase and seconds, the hurt one, and the mate a crier mourns', () => {
    const p = act.breach.player
    const raptor = (id: number, mode: Actor['mode'], more: Partial<Actor> = {}): Actor => ({ id: actorId(id), kind: 'velociraptor', at: { x: p.at.x + 6, z: p.at.z + id }, facing: 0, mode, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null, ...more })
    expect(breachView(withBreach({ tick: tickOf(100), actors: [raptor(1, 'stalk')] }), []).turned).toBeUndefined()
    const v = breachView(withBreach({ tick: tickOf(100), actors: [
      raptor(1, 'wander', { damaged: true, turned: { phase: 'keep', since: tickOf(100 - 2 * TICK_HZ) } }),
      raptor(2, 'flee', { turned: { phase: 'run', since: tickOf(100) } }),
      raptor(3, 'dead', { turned: { phase: 'keep', since: tickOf(50) } }),
    ] }), [])
    expect(v.turned).toEqual({ 'actor:1': { phase: 'keep', seconds: 2, hurt: true }, 'actor:2': { phase: 'run', seconds: 0, hurt: false } })
    const crier = { ...raptor(4, 'stalk'), turned: { phase: 'rise', since: tickOf(100), avenges: actorId(5) } } as unknown as Actor
    expect(breachView(withBreach({ tick: tickOf(100), actors: [crier] }), []).turned).toEqual({ 'actor:4': { phase: 'rise', seconds: 0, hurt: false, mourns: 'actor:5' } })
  })

  // Look round twenty-eight (pack's 16:39Z, a wound at 60 m read as "two specks", nothing telling it ran): a pair that turns and
  // runs keeps its eyes on the screen for the first of its run, facing away, then they go out.
  test('a pack hunter that turns to run keeps its eyes for the first of its run, then they go out', () => {
    const p = act.breach.player
    // Facing straight away from you (+x away: facing pi/2 turns its front to +x).
    const runner = (since: number): Actor => ({ id: actorId(1), kind: 'velociraptor', at: { x: p.at.x + 40, z: p.at.z }, facing: Math.PI / 2, mode: 'flee', timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null, turned: { phase: 'run', since: tickOf(since) } })
    const eyes = (since: number) => breachView(withBreach({ tick: tickOf(100), actors: [runner(since)] }), []).glints.map((g) => g.key)
    expect(eyes(100)).toEqual(['actor:1'])
    expect(eyes(100 - Math.ceil(RUN_EYES.holdSeconds * TICK_HZ))).toEqual([])
  })

  // Lane/actors round nineteen (R167 (1); lane/pack's 18:32Z "its attention at rest ... today's 'look' glints show"): one that has
  // given you up stands with its eyes on you pale, not red as one coming in; turned to go, it has none even facing you.
  test('gives a pair that has given you up pale eyes standing and none once it goes', () => {
    const p = act.breach.player
    // The rules' yaw toward you from 6 m east (as pack.ts yawTo).
    const facingYou = Math.atan2(6, 0)
    const raptor = (id: number, phase: 'quit' | 'gone'): Actor => ({ id: actorId(id), kind: 'velociraptor', at: { x: p.at.x + 6, z: p.at.z }, facing: facingYou, mode: 'wander', timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null, turned: { phase, since: tickOf(100) } })
    const glints = (phase: 'quit' | 'gone') => breachView(withBreach({ tick: tickOf(100), actors: [raptor(1, phase)] }), []).glints
    expect(glints('quit')).toEqual([{ key: 'actor:1', kind: 'look' }])
    expect(glints('gone')).toEqual([])
  })

  // Look round twenty-eight (R167 (1), lane/pack round four): a pair that gives you up stands facing you with its eyes on
  // you, pale, for it is not coming ('quit'; it was drawn red, as a pair rising), then turns and goes with its eyes out
  // ('gone': at rest, noticed 0); run eyes are not lent to either.
  test('r167: a pair that gives you up keeps its eyes while it stands, and they go out as it goes', () => {
    const p = act.breach.player
    const pair = (phase: 'quit' | 'gone'): Actor => ({ id: actorId(0), kind: 'velociraptor', at: { x: p.at.x + 12, z: p.at.z }, facing: phase === 'quit' ? Math.PI / 2 : -Math.PI / 2, mode: 'wander', timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null, turned: { phase, since: tickOf(100) } })
    const rest = (noticed: number) => ({ state: 'ignoring' as const, seconds: 0, by: null, noticed })
    const eyes = (phase: 'quit' | 'gone', noticed: number) => breachView(withBreach({ tick: tickOf(101), actors: [pair(phase)], attention: [rest(noticed)] }), []).glints.map((g) => `${g.key} ${g.kind}`)
    expect(eyes('quit', 1)).toEqual(['actor:0 look'])
    expect(eyes('gone', 0)).toEqual([])
    // Gone, its eyes are out even where its head is still on you.
    const turned = (facing: number): Actor => ({ ...pair('gone'), facing })
    expect(breachView(withBreach({ tick: tickOf(101), actors: [turned(Math.PI / 2)], attention: [rest(0)] }), []).glints).toEqual([])
  })

  // Look round twenty (R139, gameplay's `tell`): a striker that has told is in the HUD's strike tells, where it stands, with
  // the seconds its hit must still wait; one that has not told, or is dead, is not.
  test('r139: the view carries each striker that has told until its hit, where it stands now', () => {
    const p = act.breach.player
    const raptor = (id: number, mode: Actor['mode'], toldAt?: number): Actor => ({ id: actorId(id), kind: 'velociraptor', at: { x: p.at.x + 6, z: p.at.z + id }, facing: 0, mode, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null, ...(toldAt === undefined ? {} : { toldAt: tickOf(toldAt) }) })
    const v = breachView(withBreach({ tick: tickOf(100), actors: [raptor(1, 'crouch', 85), raptor(2, 'stalk'), raptor(3, 'dead', 90)] }), [])
    expect(v.hud.strikeTells).toEqual([{ at: { x: p.at.x + 6, z: p.at.z + 1 }, inSeconds: expect.closeTo(STRIKE_WARNING.tellSeconds - 15 / TICK_HZ, 6) }])
    expect(breachView(withBreach({ tick: tickOf(400), actors: [raptor(1, 'crouch', 85)] }), []).hud.strikeTells![0]!.inSeconds).toBe(0)
    // One on you (its leap ends where you stand) has no edge to be marked at; nor has any while a man's scene plays.
    expect(breachView(withBreach({ tick: tickOf(100), actors: [{ ...raptor(1, 'leap', 85), at: { x: p.at.x + 0.5, z: p.at.z } }] }), []).hud.strikeTells).toEqual([])
    const save = { tick: tickOf(95), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true, by: actorId(9) }
    expect(breachView(withBreach({ tick: tickOf(100), actors: [raptor(1, 'crouch', 85)], hits: [save] }), []).hud.strikeTells).toEqual([])
  })

  // Actors round twenty (R160, gameplay's Hit.seenAt; night-local-9: "I never saw it happen. I only saw the red X"): a man
  // whose body has not stood in your frame since he went down is held where the animal meets him, and goes down from there
  // once seen; one seen as he went down plays as it came.
  test('r160: a man\'s fall not yet seen is held at the meeting, and plays on from there once seen', () => {
    const scene = { clip: 'saveSide' as const, mirror: false, hunter: 'animal.velociraptor' as const }
    const pack = { kind: 'pack' as const, fits: true, ...scene }
    const down = 100 + Math.round(guardDown(pack) * TICK_HZ)
    const hit = (seenAt?: number) => ({ tick: tickOf(100), cause: { kind: 'scatter' as const }, takenBy: memberId(0), died: true, by: actorId(0), fell: { at: act.breach.player.at, yaw: 0 }, downAt: tickOf(down), scene, ...(seenAt === undefined ? {} : { seenAt: tickOf(seenAt) }) })
    const falls = (tick: number, seenAt?: number) => breachView(withBreach({ tick: tickOf(tick), hits: [hit(seenAt)] }), []).falls
    // Before he is down the scene plays on its own clock.
    expect(falls(down - 1)).toBeUndefined()
    // Down and not seen: held where the animal meets him, however long.
    expect(falls(down + 5 * TICK_HZ)).toEqual({ 'member:0': GUARD_SCENE.windUp + GUARD_SCENE.beats.saveSide.meet })
    // Seen a second after he went down, half a second ago: going down from the meeting.
    expect(falls(down + 45, down + 30)!['member:0']).toBeCloseTo(GUARD_SCENE.windUp + GUARD_SCENE.beats.saveSide.meet + 0.5, 6)
    // Seen as he went down, and long after it has played: as it came.
    expect(falls(down + 10, down)).toBeUndefined()
    expect(falls(down + 30 * TICK_HZ, down + 30)).toBeUndefined()
  })

  // Actors round twenty (R182 (1): it turns to you and growls from where it is, then bites): crouched on its growl, a
  // hunter is drawn calling (its warning) until its last GROWL_BODY.coilSeconds, which play the tell's whole coil.
  test('r182: a hunter crouched on its growl turns to you and calls until its coil, and the coil ends the tell', () => {
    const p = act.breach.player
    const crouched = (left: number): EntityView => {
      const a: Actor = { id: actorId(1), kind: 'velociraptor', at: { x: p.at.x + 6, z: p.at.z }, facing: 0, mode: 'crouch', timer: left, rounds: 1, pack: packId(0), pen: null, cause: null, toldAt: tickOf(85) }
      return keyed(breachView(withBreach({ tick: tickOf(100), actors: [a] }), []), 'actor:1')!
    }
    expect(crouched(1.5)).toMatchObject({ clip: 'turnCall', clipTime: expect.closeTo(15 / TICK_HZ, 6) })
    // Its rules' facing (0, away along +z) gives way to you, 6 m along -x from it.
    expect(Math.sin(crouched(1.5).facing)).toBeCloseTo(-1)
    expect(crouched(GROWL_BODY.coilSeconds + 0.05).clip).toBe('turnCall')
    expect(crouched(GROWL_BODY.coilSeconds)).toMatchObject({ clip: 'attack', clipTime: expect.closeTo(GROWL_BODY.coilSeconds, 6) })
    expect(crouched(0)).toMatchObject({ clip: 'attack', clipTime: 0 })
  })

  // Round sixteen (R132 (2): "a man's death is never taken for your own"; strangers local-1 to -4 took each man's fall for
  // their own): the camera shook for every hit, a man's included, the one shake a player ever felt saying "I was hit".
  test('r84: the member who takes a lethal hit appears ahead of you; the camera shakes only for a hit you take', () => {
    const tick = tickOf(90)
    const hit = { tick: tickOf(75), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true }
    const v = breachView(withBreach({ tick, hits: [hit] }), [])
    expect(v.camera.hitSecondsAgo).toBeNull()
    expect(breachView(withBreach({ tick, hits: [{ ...hit, takenBy: 'player' as const }] }), []).camera.hitSecondsAgo).toBeCloseTo(0.5)
    expect(keyed(v, 'member:0')).toMatchObject({ asset: 'person.detail', clip: 'death' })
    // art/night-life: one who dies for you steps in 3.5 m in front of you, facing you, and the view names the leaper they took.
    const p = act.breach.player
    const ahead = forward(p.yaw)
    const member = keyed(v, 'member:0')!
    expect(member.at.x - p.at.x).toBeCloseTo(ahead.x * COMPANION.stepInMetres)
    expect(member.at.z - p.at.z).toBeCloseTo(ahead.z * COMPANION.stepInMetres)
    expect(Math.sin(member.facing) * ahead.x + Math.cos(member.facing) * ahead.z).toBeCloseTo(-1)
    // A save from before the hit kept its `by` names no leaper; the hit's `by` is the one staged with the guard.
    expect(v.intercept).toEqual({ member: 'member:0', by: null, seconds: 0.5 })
    expect(breachView(withBreach({ tick, hits: [{ ...hit, by: actorId(0) }] }), []).intercept).toEqual({ member: 'member:0', by: 'actor:0', seconds: 0.5 })
    expect(breachView(withBreach({ tick, hits: [{ ...hit, by: 'headline' as const }] }), []).intercept).toEqual({ member: 'member:0', by: 'headline', seconds: 0.5 })
    expect(breachView(withBreach({ tick, hits: [{ ...hit, died: false, by: actorId(0) }] }), []).intercept).toBeUndefined()
    // A save from before `Hit.fell`: once the hit has shown, he is gone.
    const later = breachView(withBreach({ tick: tickOf(900), hits: [hit], withYou: [], party: [], dead: [memberId(0)] }), [])
    expect(later.camera.hitSecondsAgo).toBeNull()
    expect(keyed(later, 'member:0')).toBeUndefined()
  })

  // Strangers C and D (2026-12-18 09:11Z): "six guard deaths came in bursts of 2 to 3 within one second ... the
  // only sign was a one-frame face". The rules land hits 0.03 to 0.27 s apart (sprawling first-timer 223.4 s: a
  // member lives, one dies 0.13 s later, another 0.27 s later), and each later hit restarted the eye's turn, or
  // ended it when he lived: each man was on screen for a frame. R123: the first scene plays out whole.
  // Lane/actors round eleven (05 rule 3, R140; sound's ask, asks/actors.md 03:40Z): the man's scene begins with the rules'
  // event and plays the side it says; a hit of your own (`hurt`) spends no man and begins no scene.
  test('R140: the man\'s scene begins in the frame of the rules\' guardSaves, from the side it gives; a hurt begins none', () => {
    const raptor: Actor = { id: actorId(0), kind: 'velociraptor', at: at(12, 10), facing: 0, mode: 'dead', timer: 0, rounds: 0, pack: packId(0), pen: null, cause: null }
    const tick = tickOf(90)
    const hit = { tick, cause: { kind: 'scatter' as const }, takenBy: memberId(1), died: true, by: actorId(0) }
    const state = withBreach({ tick, hits: [hit], actors: [raptor] })
    const save = { kind: 'guardSaves' as const, member: memberId(1), by: actorId(0), at: at(12, 10), from: 'right' as const, shotFrom: at(16, 10), clear: { left: 20, right: 20, ahead: 20, behind: 20 }, downInSeconds: 2.2, sceneSeconds: 3.25, striker: { at: at(11, 9), bearingDegrees: -10 } }
    const v = breachView(state, [save])
    // Round fifteen: where the rules say the striker stood, for a scene whose animal was not drawn the frame before.
    expect(v.guardSave?.striker).toEqual({ x: save.striker.at.x, y: 0, z: save.striker.at.z })
    // Round fifteen: a pack hunter's from your left where it is open (guardScene.ts PACK_SIDES), whatever the rules heard.
    expect(v.guardSave).toMatchObject({ member: 'member:1', by: 'actor:0', scene: { kind: 'pack', hunter: 'animal.velociraptor', mirror: false } })
    // Only in that frame: the screen keeps the scene from it.
    expect(breachView(state, []).guardSave).toBeUndefined()
    const hurt = breachView(withBreach({ tick, actors: [raptor], hurt: { at: tick, by: actorId(0) } }), [{ kind: 'hurt', by: actorId(0), at: at(12, 10) }])
    expect(hurt.guardSave).toBeUndefined()
    expect(hurt.intercept).toBeUndefined()
  })

  // Sound's ask (asks/actors.md 08:15Z): the ear chose a man's scene as for a raptor, whatever struck, so a dilophosaurus's
  // save, whose swept ground differs, could have him die on another clock than the screen's.
  test('the ear hears a man go down when the eye shows it, whatever struck', () => {
    const dilo: Actor = { id: actorId(0), kind: 'dilophosaurus', at: at(12, 10), facing: 0, mode: 'dead', timer: 0, rounds: 0, pack: packId(0), pen: null, cause: null }
    const tick = tickOf(90)
    const hit = { tick, cause: { kind: 'scatter' as const }, takenBy: memberId(0), died: true, by: actorId(0) }
    const state = withBreach({ tick, hits: [hit], actors: [dilo] })
    // Room enough on your left for the raptor's saveSide from your right, not the dilophosaurus's (its sail sweeps 5.9 m there).
    const save = { kind: 'guardSaves' as const, member: memberId(0), by: actorId(0), at: at(12, 10), from: 'right' as const, shotFrom: at(16, 10), clear: { left: 5.6, right: 20, ahead: 20, behind: 20 }, downInSeconds: 2.2, sceneSeconds: 3.25 }
    const struck: GameEvent = { kind: 'hit', hit, by: actorId(0), at: at(12, 10), you: { at: at(10, 10), yaw: 0 } }
    const v = breachView(state, [struck, save])
    const down = v.sounds.find((c) => c.sound === 'member.die')?.after
    expect(guardDown(guardSceneOf(save, 'animal.dilophosaurus')!)).not.toBeCloseTo(guardDown(guardSceneOf(save, 'animal.velociraptor')!), 2)
    expect(down).toBeCloseTo(guardDown(v.guardSave!.scene), 6)
  })

  // Look round twenty (05 rule 3: nothing of your own hit while his scene plays): the hit he takes for you draws no blood
  // burst before your eye; his scene, seen from the side, is what shows it. A man with no scene drawn keeps the burst.
  test('a man\'s scene draws no blood before the eye in the frame of the hit', () => {
    const raptor: Actor = { id: actorId(0), kind: 'velociraptor', at: at(12, 10), facing: 0, mode: 'dead', timer: 0, rounds: 0, pack: packId(0), pen: null, cause: null }
    const tick = tickOf(90)
    const hit = { tick, cause: { kind: 'scatter' as const }, takenBy: memberId(1), died: true, by: actorId(0) }
    const state = withBreach({ tick, hits: [hit], actors: [raptor] })
    const save = { kind: 'guardSaves' as const, member: memberId(1), by: actorId(0), at: at(12, 10), from: 'right' as const, shotFrom: at(16, 10), clear: { left: 20, right: 20, ahead: 20, behind: 20 }, downInSeconds: 2.2, sceneSeconds: 3.25 }
    const blood = (events: GameEvent[]) => breachView(state, events).entities.filter((e) => e.asset === 'fx.blood')
    const struck: GameEvent = { kind: 'hit', hit, by: actorId(0), at: at(12, 10), you: { at: at(10, 10), yaw: 0 } }
    expect(blood([struck, save])).toEqual([])
    expect(blood([struck])).toHaveLength(1)
  })

  // Addendum 15 (the owner, 2026-12-19: "Larger threats are stunned and damaged but not killed"): risen, it goes on hurt.
  test('a large animal a man\'s shot stunned walks and runs in Astra\'s hurt gaits after; a whole one in its own', () => {
    const tri = (mode: 'wander' | 'charge', damaged: boolean): Actor => ({ id: actorId(0), kind: 'triceratops', at: at(12, 10), facing: 0, mode, timer: 0, rounds: 0, pack: null, pen: null, cause: null, ...(damaged ? { damaged: true as const } : {}) })
    const clip = (a: Actor) => keyed(breachView(withBreach({ actors: [a] }), []), 'actor:0')?.clip
    expect([clip(tri('wander', false)), clip(tri('charge', false))]).toEqual(['walk', 'charge'])
    // Round fourteen, step 3: Astra's limp (art/answers) where it walks; a large animal has no limping run, so its hurt run stays.
    expect([clip(tri('wander', true)), clip(tri('charge', true))]).toEqual(['limp', 'hurtRun'])
  })

  test('R123: a later hit inside a life\'s scene never restarts or ends it; the next scene is the next lethal hit after it', () => {
    const p = act.breach.player
    const hit = (s: number, member: number, died: boolean) => ({ tick: tickOf(s * 30), cause: { kind: 'headline' as const }, takenBy: memberId(member), died, by: actorId(member), ...(died ? { fell: { at: { x: p.at.x + member, z: p.at.z - 3 }, yaw: 0 } } : {}) })
    const hits = [hit(10, 1, true), hit(10.1, 2, true), hit(10.3, 3, false)]
    const at = (s: number) => breachView(withBreach({ tick: tickOf(Math.round(s * 30)), hits, withYou: [], party: [], dead: [memberId(1), memberId(2)] }), []).intercept
    for (const s of [10.1, 10.3, 11, 10 + GUARD_SCENE_LONGEST - 0.1]) expect(at(s)).toMatchObject({ member: 'member:1', by: 'actor:1', seconds: expect.closeTo(s - 10, 5) })
    // Member 1's scene ends with the longest scene's clock (round twelve: the rules' too); member 2's, whose hit came inside it, is not played late.
    expect(at(10 + GUARD_SCENE_LONGEST + 0.1)).toBeUndefined()
  })

  // Found on the built page (sprawling, screen player, 732 s): the headline's strike ends the tick a member
  // stops it and the rules send it away where it stands, so the man fell to nothing. R123: what took him is seen.
  test('R123: the headline a member stopped stands over him for his scene, where the rules left it', () => {
    const p = act.breach.player
    const hl = { ...act.breach.headline, phase: 'away' as const, at: { x: p.at.x, z: p.at.z + 2.5 } }
    const hit = { tick: tickOf(300), cause: { kind: 'headline' as const }, takenBy: memberId(1), died: true, by: 'headline' as const, fell: { at: { x: p.at.x, z: p.at.z + 3.5 }, yaw: 0 } }
    const at = (s: number) => breachView(withBreach({ tick: tickOf(Math.round(s * 30)), hits: [hit], headline: hl, withYou: [], party: [], dead: [memberId(1)] }), [])
    const drawn = keyed(at(11), 'headline')
    expect(drawn).toMatchObject({ at: { x: expect.closeTo(p.at.x), z: expect.closeTo(p.at.z + 2.5) }, clip: 'attack' })
    // Facing him (+Z from it).
    expect(Math.cos(drawn!.facing)).toBeCloseTo(1)
    expect(keyed(at(10 + GUARD_SCENE_LONGEST + 0.1), 'headline')).toBeUndefined()
  })

  // lane/actors round one, found playing: the guard who died for you vanished 1.6 s after, at the end of the
  // hit's window. R108 (the coordinator's reading): he lies where he fell for the rest of the night.
  test('R108: a member who died taking a hit lies where he fell, facing where you stood, for the rest of the night', () => {
    const p = act.breach.player
    const fell = { at: { x: p.at.x + 2, z: p.at.z - 3 }, yaw: 0.7 }
    const hit = { tick: tickOf(75), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true, by: 'headline' as const, fell }
    for (const ticks of [76, 900]) {
      // Walked on: he stays where he fell, whoever stands where.
      const v = breachView(withBreach({ tick: tickOf(ticks), hits: [hit], player: { ...p, at: { x: p.at.x + 40, z: p.at.z } }, withYou: [], party: [], dead: [memberId(0)] }), [])
      const member = keyed(v, 'member:0')!
      expect(member).toMatchObject({ asset: 'person.detail', clip: 'death', variant: 0 })
      expect(member.at.x).toBeCloseTo(fell.at.x)
      expect(member.at.z).toBeCloseTo(fell.at.z)
      const toward = forward(fell.yaw)
      expect(Math.sin(member.facing) * toward.x + Math.cos(member.facing) * toward.z).toBeCloseTo(1)
      expect(member.clipTime).toBeCloseTo((ticks - 75) / TICK_HZ)
    }
    // Two who fell lie in their two places.
    const second = { ...hit, tick: tickOf(300), takenBy: memberId(1), fell: { at: { x: p.at.x - 5, z: p.at.z }, yaw: 0 } }
    const both = breachView(withBreach({ tick: tickOf(400), hits: [hit, second], withYou: [], party: [], dead: [memberId(0), memberId(1)] }), [])
    expect(keyed(both, 'member:0')?.at.x).toBeCloseTo(fell.at.x)
    expect(keyed(both, 'member:1')?.at.x).toBeCloseTo(p.at.x - 5)
  })

  // Stranger J (2026-12-18, compact 11:50 and sprawling 16:00): "after the restart ... dead raptors from before the
  // restart lay by relay 4" (the bodies of two members, whole again in the row); and a member who died again after
  // it was staged on his old body, which stood up where he had fallen the night before and fell again there, while
  // where he fell now nothing lay (a figure "gone 2.5 s later"). R129 (2): a night lost begins again whole; the hit
  // log runs on for the card, but what lay on the ground lay in the night that was lost.
  test('R129 (2): a night begun again draws nobody who fell in the night lost; one who falls again falls where he is', () => {
    const p = act.breach.player
    const before = { tick: tickOf(75), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true, by: 'headline' as const, fell: { at: { x: p.at.x + 2, z: p.at.z - 3 }, yaw: 0 } }
    const lost = tickOf(600)
    const whole = { withYou: [memberId(0), memberId(1)], party: [], dead: [], lostNights: [lost] }
    const after = breachView(withBreach({ tick: tickOf(700), hits: [before], ...whole }), [])
    expect(after.entities.filter((e) => e.key.startsWith('member:'))).toEqual([])
    // He dies again, elsewhere: his scene and his body are this night's, where he fell now.
    const again = { ...before, tick: tickOf(900), fell: { at: { x: p.at.x - 4, z: p.at.z + 1 }, yaw: 0 } }
    const scene = breachView(withBreach({ tick: tickOf(915), hits: [before, again], ...whole, withYou: [memberId(1)], dead: [memberId(0)] }), [])
    expect(scene.intercept).toMatchObject({ member: 'member:0', seconds: 0.5 })
    const bodies = scene.entities.filter((e) => e.key === 'member:0')
    expect(bodies).toHaveLength(1)
    expect(bodies[0]!.at.x).toBeCloseTo(again.fell.at.x)
    expect(bodies[0]!.clipTime).toBeCloseTo(0.5)
  })

  // Stranger J (2026-12-18, compact relay 2, c16): "a standing figure with a flat red square for a head beside relay 2's
  // box as I died": a member who lived a hit hung 1.4 m in front of the eye wherever it turned, facing you, with the
  // hit's spray at his face. Round six: he steps in toward what struck him and faces it, not you.
  test('r84, R123: one who lives a hit stands between you and what struck, facing it, wherever you look', () => {
    const p = act.breach.player
    const raptor = { id: actorId(0), kind: 'velociraptor' as const, at: { x: p.at.x + 6, z: p.at.z }, facing: 0, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const hit = { tick: tickOf(75), cause: { kind: 'scatter' as const }, takenBy: memberId(1), died: false, by: actorId(0) }
    for (const yaw of [0, 2]) {
      const v = breachView(withBreach({ tick: tickOf(90), hits: [hit], actors: [raptor], player: { ...p, yaw } }), [])
      const member = keyed(v, 'member:1')!
      expect(member).toMatchObject({ asset: 'person.detail', clip: 'fire' })
      expect(member.at.x).toBeCloseTo(p.at.x + 1.4)
      expect(member.at.z).toBeCloseTo(p.at.z)
      // Facing +X, the raptor.
      expect(Math.sin(member.facing)).toBeCloseTo(1)
    }
  })

  // R108, R116: nobody of the detail is drawn waiting at a station, lit or dark.
  test('R116: no member stands at or in a station; a lit one shows its rack and nobody on watch', () => {
    const st = act.breach.waiting.find((w) => w.members.includes(memberId(2)))!.station
    const lit = breachView(act, [])
    expect(keyed(lit, `station:${st}`)?.clip).toBe('staffed')
    const dark = { ...level, stations: level.stations.map((s) => ({ ...s, dark: true })) }
    for (const v of [lit, breachView(withBreach({}, dark), [])]) expect(v.entities.some((e) => e.key.startsWith('member:'))).toBe(false)
  })

  // Look round seventeen (05 rule 10, gameplay's 22:02Z (6)): every station is lit all night; round fourteen's dead
  // station, shut from the path and skipped by the lead and the save sound, is gone with the power chain.

  // R121 (gameplay's round nine): "a rack once taken is empty for the rest of the night and looks it". Round ten drew
  // every lit station stocked whatever was left in its rack. Round sixteen (the kit's night core): the rack's rounds are
  // brass on it through the glass, one for each round up to the kit's sixteen, none once taken.
  test('R121: a lit station shows its rack\'s rounds as brass through its glass, none once the rack is drawn to nothing', () => {
    const st = act.breach.waiting.find((w) => w.members.includes(memberId(2)))!.station
    const rounds = level.stations.find((s) => s.cell === st)!.rounds
    // What lies on its bench, a page of the watch's log, is told in the thousands.
    const variant = (patch: Partial<BreachAct['breach']>) => (keyed(breachView(withBreach(patch), []), `station:${st}`)?.variant ?? 0) % STATION_ROOM.log
    expect(rounds).toBeGreaterThan(0)
    // On a night before R333 every station mends you, and its first-aid sign is lit.
    const lit = STATION_ROOM.brass + STATION_ROOM.aid
    expect(variant({})).toBe(lit + Math.min(STATION_ROOM.brassMost, rounds))
    expect(variant({ racksLeft: [{ station: st, rounds: 3 }] })).toBe(lit + 3)
    expect(variant({ racksLeft: [{ station: st, rounds: 40 }] })).toBe(lit + STATION_ROOM.brassMost)
    expect(variant({ racksTaken: [st] })).toBe(lit)
    const none = { ...level, stations: level.stations.map((s) => (s.cell === st ? { ...s, rounds: 0 } : s)) }
    expect((keyed(breachView(withBreach({}, none), []), `station:${st}`)?.variant ?? 0) % STATION_ROOM.log).toBe(lit)
  })

  // Round eleven (R121, R122): three strangers did not notice they were armed; the rounds from a rack are heard going into the rifle.
  // Sound round four: one click a round and the bolt worked after them, as one sound (rack.take).
  test('a refill is heard at the station and in the rifle', () => {
    const sounds = breachView(withBreach({ armed: true, rounds: 8 }), [{ kind: 'refilled', rounds: 8 }]).sounds.map((c) => c.sound)
    expect(sounds).toEqual(expect.arrayContaining(['rack.take']))
  })

  // Round eleven (gameplay's round nine, 04 section 7: "When something has changed he'll note it on the map in blue ink"):
  // what the night supplied is on the map.
  test('the map carries what the night supplied, at its cell centre', () => {
    const map = (lvl: typeof level) => breachView(withBreach({ map: { raisedSeconds: 2, circle: null, notes: [] } }, lvl), []).hud.map
    expect(map(level)?.supplied).toEqual([])
    const cell = level.stations[0]!.cell
    expect(map({ ...level, supplied: [{ kind: 'refuge', cell }] })?.supplied).toEqual([{ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 }])
  })


  test('the hands and the rifle are eye assets, drawn with the camera', () => {
    const held = (b: BreachAct) => breachView(b, []).entities.filter((e) => assetSpec(e.asset).pivot === 'eye').map((e) => e.asset).sort()
    expect(held(withBreach({}))).toEqual(['fp.hands', 'fp.rifle'])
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

  test('the scenery puts a regulation sign at every station; the station itself is in each frame, staffed or empty (R79)', () => {
    const s = breachScenery(level, park)
    const assets = new Set(s.entities.map((e) => e.asset))
    // R51: the command center is the opening's set, the tunnel and the console (the dome is in each frame).
    for (const a of ['prop.sign.regulation', 'opening.tunnel', 'bunker.console', 'ground.path'] as const) expect(assets.has(a), a).toBe(true)
    expect(assets.has('station.security')).toBe(false)
    const v = breachView(act, [])
    expect(level.stations.every((st) => keyed(v, `station:${st.cell}`)?.asset === 'station.security')).toBe(true)
  })
})

// ---------------------------------------------------------------- the truce on screen (R53 to R57)

describe('the truce on screen', () => {
  test('R53: unarmed, no rifle in the hands, no rounds counted and no aiming dot; armed, all three', () => {
    const bare = breachView(withBreach({ armed: false, rounds: 0 }), [])
    expect(keyed(bare, 'held:rifle')).toBeUndefined()
    expect(keyed(bare, 'held:hands')).toBeDefined()
    expect(bare.hud).toMatchObject({ roundsMax: 0, crosshair: false })
    const armed = breachView(withBreach({ armed: true }), [])
    expect(keyed(armed, 'held:rifle')).toBeDefined()
    expect(armed.hud).toMatchObject({ roundsMax: AMMO.doorRifle.holds, crosshair: true })
  })

  // Round eight, found playing both seed-2 parks in round seven: the rifle and flare filled the lower
  // third of the frame on the long walk, and the map was the only guide.
  test('round eight: the hands hang low while nothing is near, and come up for an animal near, a warning or a shot', () => {
    const y = (v: ReturnType<typeof breachView>) => keyed(v, 'held:rifle')?.at.y
    const p = act.breach.player.at
    const hunter: Actor = { id: 0 as ActorId, kind: 'velociraptor', at: { x: p.x + HANDS.nearMetres * 3, z: p.z }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: null, pen: null, cause: null }
    const ignoring: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
    const calm = { armed: true, actors: [hunter], attention: [ignoring] }
    expect(y(breachView(withBreach(calm), []))).toBeCloseTo(-HANDS.drop)
    expect(y(breachView(withBreach({ ...calm, actors: [{ ...hunter, at: { x: p.x + HANDS.nearMetres / 2, z: p.z } }] }), []))).toBe(0)
    expect(y(breachView(withBreach({ ...calm, attention: [{ ...ignoring, state: 'warning', by: 'sight' }] }), []))).toBe(0)
    expect(y(breachView(withBreach({ ...calm, player: { ...act.breach.player, cooldown: 2 } }), []))).toBe(0)
    // The owner, 2026-12-19 (Addendum 14, the guard who saves you): a member taking a hit for you plays with your hands in
    // the frame at the ready, the animal near; they no longer hang low for his scene (lane/actors round eight, R132 (2)).
    const hit = { tick: tickOf(75), cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true }
    const near = { ...calm, actors: [{ ...hunter, at: { x: p.x + HANDS.nearMetres / 2, z: p.z } }], hits: [hit] }
    expect(y(breachView(withBreach({ ...near, tick: tickOf(90) }), []))).toBe(0)
    expect(y(breachView(withBreach({ ...near, tick: tickOf(90), player: { ...act.breach.player, cooldown: 2 } }), []))).toBe(0)
    expect(y(breachView(withBreach({ ...near, tick: tickOf(900) }), []))).toBe(0)
  })

  // Found reading the view in round eight: the screen's event filter dropped doorBarred, so a barred
  // door never pulsed its dead relays on the map (only its sound played); stationDead is R95(d)'s other refusal.
  test('R95(d): a refused use press says what it waits for: the barred door its dead relays, a dead station its relay and its blinking lamp', () => {
    const barred = breachView(withBreach({ relaysOn: act.breach.relaysOn.map(() => false) }), [{ kind: 'doorBarred' }])
    expect(barred.refused?.waitingFor.length).toBeGreaterThan(0)
    const r = level.relays[0]!
    const station = level.stations[0]!.cell
    const dead = breachView(act, [{ kind: 'stationDead', station, relay: r.id }])
    expect(dead.refused).toEqual({ waitingFor: [{ x: r.box.x / level.cellWorldMetres, y: r.box.z / level.cellWorldMetres }], lamp: `lamp:station:${station}`, station: { x: cellX(station) + 0.5, y: cellY(station) + 0.5 } })
    expect(breachView(act, []).refused).toBeUndefined()
  })

  // R108 (the owner, 2026-12-18: "you don't see the security team unless they're taking a hit for you"),
  // overturning R55's party drawn on your trail; rule 139 keeps the party empty, and the view draws none.
  test('R108: nobody of the detail is drawn following you, wherever the rules would stand them', () => {
    const member = memberId(0)
    const trail = [{ seq: 5, at: at(10, 10) }]
    for (const spot of [at(8, 10), at(10, 10)]) {
      const v = breachView(withBreach({ withYou: [member], party: [{ member, at: spot, facing: 0, next: 5 }], trail }), [])
      expect(keyed(v, `member:${member}`)).toBeUndefined()
    }
  })

  test('R54, R59: an animal that has noticed you (warning) faces you; one that ignores you faces where the rules point it', () => {
    const b = act.breach
    const animal = { id: actorId(0), kind: 'compy' as const, at: { x: b.player.at.x + 10, z: b.player.at.z }, facing: 0, mode: 'stalk' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const toYou = Math.atan2(b.player.at.x - animal.at.x, b.player.at.z - animal.at.z)
    const warned = breachView(withBreach({ actors: [animal], attention: [{ state: 'warning', seconds: 0, by: null, noticed: 2 }] }), [])
    expect(keyed(warned, `actor:${animal.id}`)?.facing).toBeCloseTo(toYou)
    const ignoring = breachView(withBreach({ actors: [animal], attention: [{ state: 'ignoring', seconds: 0, by: null, noticed: 0 }] }), [])
    expect(keyed(ignoring, `actor:${animal.id}`)?.facing).not.toBeCloseTo(toYou)
  })

  test('R55, R59, R61: a warned animal shows its warning (warn) from the moment it warns, standing or shadowing; a feeder keeps its heading', () => {
    const b = act.breach
    const near = { x: b.player.at.x + 12, z: b.player.at.z }
    const raptor = { id: actorId(0), kind: 'velociraptor' as const, at: near, facing: 0.7, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    type Seen = { state: 'warning' | 'ignoring'; seconds: number; by: 'sight' | 'relay' | 'companion' | null; noticed: number }
    const viewOf = (actor: BreachAct['breach']['actors'][number], attention: Seen, patch: Partial<BreachAct['breach']> = {}) =>
      keyed(breachView(withBreach({ actors: [{ ...actor, id: actorId(0) }], attention: [attention], ...patch }), []), 'actor:0')
    const toYou = Math.atan2(b.player.at.x - near.x, b.player.at.z - near.z)
    // Feeding, its sight clock at rest, it keeps the heading it came to its food with wherever you stand (art/truce).
    const unnoticed: Seen = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
    const feeding = viewOf(raptor, unnoticed)
    expect(feeding?.clip).toBe('eat')
    const elsewhere = viewOf(raptor, unnoticed, { player: { ...b.player, at: { x: b.player.at.x, z: b.player.at.z + 9 } } })
    expect(elsewhere?.facing).toBeCloseTo(feeding!.facing)
    // R59: its sight clock running, it has looked up from its food and watches you before it warns.
    expect(viewOf(raptor, { state: 'ignoring', seconds: 0, by: null, noticed: 0.5 })).toMatchObject({ clip: 'idle', facing: expect.closeTo(toYou) })
    // Round twelve, step 4 (R150): with your rifle on it a standing one stands quiet instead (src/core/view/wary.test.ts); here you are unarmed.
    const unarmed = { armed: false }
    expect(viewOf(raptor, { state: 'warning', seconds: 0, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + 0.2 }, unarmed)).toMatchObject({ clip: 'warn', clipTime: expect.closeTo(0.2), facing: expect.closeTo(toYou) })
    const apex = { ...raptor, kind: 'tyrannosaurus' as const, pack: null, mode: 'rest' as const }
    expect(viewOf(apex, { state: 'warning', seconds: TRUCE.wakeWarnSeconds - 0.5, by: 'relay', noticed: 0 }, unarmed)).toMatchObject({ clip: 'warn', clipTime: expect.closeTo(0.5) })
    // The companion's warning runs on its clock, so a pack shows it rising together, standing or shadowing; an attack keeps its own clip.
    const compy = { ...raptor, kind: 'compy' as const, mode: 'stalk' as const }
    const companion = { companion: { ...b.companion, seconds: COMPANION.warnSeconds + 0.3, stage: 'warning' as const } }
    const byCompanion: Seen = { state: 'warning', seconds: 0, by: 'companion', noticed: 0 }
    for (const c of [compy, { ...compy, mode: 'rest' as const }]) expect(viewOf(c, byCompanion, { ...companion, ...unarmed })).toMatchObject({ clip: 'warn', clipTime: expect.closeTo(0.3) })
    const pack = breachView(withBreach({ actors: [compy, { ...compy, id: actorId(1) }], attention: [byCompanion, byCompanion], ...companion }), [])
    expect(keyed(pack, 'actor:1')?.clipTime).toBeCloseTo(keyed(pack, 'actor:0')!.clipTime)
    expect(viewOf({ ...compy, mode: 'leap', timer: 0.1 }, byCompanion, companion)?.clip).toBe('leap')
  })

  test('R54, R59: the eyes of an animal on you: none while it feeds, pale while its sight clock runs, red once it warns, none turned away', () => {
    const b = act.breach
    const raptor = { id: actorId(0), kind: 'velociraptor' as const, at: { x: b.player.at.x + 12, z: b.player.at.z }, facing: 0, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const glints = (attention: { state: 'warning' | 'ignoring' | 'hostile'; by: 'sight' | null; noticed: number }, mode: 'feeding' | 'stalk' | 'dead' = 'feeding', facing = 0) =>
      breachView(withBreach({ actors: [{ ...raptor, mode, facing }], attention: [{ seconds: 0, ...attention }] }), []).glints
    expect(glints({ state: 'ignoring', by: null, noticed: 0 })).toEqual([])
    expect(glints({ state: 'ignoring', by: null, noticed: 0.5 })).toEqual([{ key: 'actor:0', kind: 'look' }])
    // One pair per animal, named by its key: the renderer reads it from that animal's own head.
    expect(glints({ state: 'warning', by: 'sight', noticed: HUNTER_SIGHT.warnSeconds })).toEqual([{ key: 'actor:0', kind: 'marked' }])
    // Hostile and coming for you, its eyes stay on you; walking away from you (yaw 0 faces -z, you are at -x), none.
    expect(glints({ state: 'hostile', by: 'sight', noticed: 5 }, 'stalk', Math.PI / 2)).toEqual([{ key: 'actor:0', kind: 'marked' }])
    expect(glints({ state: 'hostile', by: 'sight', noticed: 5 }, 'stalk', -Math.PI / 2)).toEqual([])
    expect(glints({ state: 'hostile', by: 'sight', noticed: 5 }, 'dead')).toEqual([])
    // The diplodocus lowering its head into place as it warns keeps its eyes: the pins follow the skull down.
    const diplo = { ...raptor, kind: 'diplodocus' as const, pack: null, mode: 'wander' as const, facing: -Math.PI / 2, at: { x: b.player.at.x + 20, z: b.player.at.z } }
    const warned = breachView(withBreach({ actors: [diplo], attention: [{ state: 'warning', seconds: 0, by: 'companion', noticed: 0 }], companion: { ...b.companion, seconds: COMPANION.warnSeconds + 0.2, stage: 'warning' } }), []).glints
    expect(warned).toEqual([{ key: 'actor:0', kind: 'marked' }])
  })

  test('R162 (2): a turned pair keeping you in view watches you: pale eyes while it keeps, red once it rises, none running or turned away', () => {
    const b = act.breach
    // You are to its -x; facing 0 walks abreast of you, -pi/2 walks straight away (as the test above reads them).
    const raptor = { id: actorId(0), kind: 'velociraptor' as const, at: { x: b.player.at.x + 20, z: b.player.at.z }, facing: 0, mode: 'wander' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    const glints = (phase: 'run' | 'keep' | 'rise' | 'in', facing = 0, ago = 0) =>
      breachView(withBreach({ actors: [{ ...raptor, facing, turned: { phase, since: tickOf((b.tick as number) - ago) } }], attention: [{ state: 'ignoring', seconds: 0, by: null, noticed: 0 }] }), []).glints
    expect(glints('keep')).toEqual([{ key: 'actor:0', kind: 'look' }])
    expect(glints('rise')).toEqual([{ key: 'actor:0', kind: 'marked' }])
    expect(glints('in')).toEqual([{ key: 'actor:0', kind: 'marked' }])
    // Look round twenty-eight (RUN_EYES): running, its eyes go out once the first of its run is over.
    expect(glints('run', 0, Math.ceil(RUN_EYES.holdSeconds * TICK_HZ))).toEqual([])
    expect(glints('keep', -Math.PI / 2)).toEqual([])
  })

  // The sound lane's finding (2026-12-17): a pack shadowing you hissed about four times a second, each animal on its own clock.
  test('R55, R59: a warned pack hisses again and again while it shadows you, as one, its animals in turn; a hiss is listed once per occurrence', () => {
    const b = act.breach
    const compys = [0, 1, 2].map((i) => ({ id: actorId(i), kind: 'compy' as const, at: { x: b.player.at.x + 10, z: b.player.at.z + i }, facing: 0, mode: 'stalk' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }))
    const warned = { state: 'warning' as const, seconds: 0, by: 'companion' as const, noticed: 0 }
    const heard = new Map<string, number>()
    const span = WARNING.hissEverySeconds * 3
    for (let tick = 0; tick < span * 30; tick++) {
      const v = breachView(withBreach({ tick: tickOf(1000 + tick), actors: compys, attention: [warned, warned, warned] }), [])
      for (const m of v.moments) if (!heard.has(m.key)) heard.set(m.key, tick)
    }
    const hisses = [...heard.keys()].filter((k) => k.startsWith('hiss:'))
    // The pack about once each packHissEverySeconds (its own share of it, WARNING.beatShare), each of the three in turn, never two in the same tick.
    const [low, high] = WARNING.beatShare
    expect(hisses.length).toBeGreaterThanOrEqual(Math.floor(span / (WARNING.packHissEverySeconds * high)) - 1)
    expect(hisses.length).toBeLessThanOrEqual(Math.ceil(span / (WARNING.packHissEverySeconds * low)) + 1)
    expect(new Set(hisses.map((k) => k.split(':')[1])).size).toBe(3)
    expect(new Set([...heard.values()]).size).toBe(heard.size)
    const ignoring = breachView(withBreach({ actors: compys, attention: compys.map(() => ({ state: 'ignoring' as const, seconds: 0, by: null, noticed: 0 })) }), [])
    expect(ignoring.moments).toEqual([])
  })

  // The sound lane, round ten: every pack hissed on the same clock.
  test('two packs warning you at once hiss each on its own beat, and a hiss lands a little late, not on the clock', () => {
    const b = act.breach
    const pack = (p: number, first: number) => [0, 1].map((i) => ({ id: actorId(first + i), kind: 'compy' as const, at: { x: b.player.at.x + 10, z: b.player.at.z + first + i }, facing: 0, mode: 'stalk' as const, timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))
    const warned = { state: 'warning' as const, seconds: 0, by: 'companion' as const, noticed: 0 }
    const times = new Map<string, number[]>()
    for (let tick = 0; tick < 30 * 12; tick++) {
      const v = breachView(withBreach({ tick: tickOf(1000 + tick), actors: [...pack(0, 0), ...pack(1, 2)], attention: [warned, warned, warned, warned] }), [])
      for (const m of v.moments) if (m.key.startsWith('hiss:') && !times.has(m.key)) times.set(m.key, [tick, Number(m.key.split(':')[1]) < 2 ? 0 : 1])
    }
    const gaps = (p: number) => {
      const at = [...times.values()].filter(([, q]) => q === p).map(([t]) => t!)
      return at.slice(1).map((t, i) => t - at[i]!)
    }
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length
    expect(Math.abs(mean(gaps(0)) - mean(gaps(1)))).toBeGreaterThan(2)
    expect(new Set(gaps(0)).size).toBeGreaterThan(1)
  })

  test('R55: the companion breaking is heard as the nearest animals calling one after another, the first a roar', () => {
    const b = act.breach
    const animals = [3, 9, 6].map((d, i) => ({ id: actorId(i), kind: 'compy' as const, at: { x: b.player.at.x + d, z: b.player.at.z }, facing: 0, mode: 'stalk' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }))
    const heard: string[] = []
    const cues: string[] = []
    for (let tick = 0; tick < 30; tick++) {
      const hostile = { state: 'hostile' as const, seconds: COMPANION.hostileSeconds - tick / 30, by: 'companion' as const, noticed: 0 }
      const v = breachView(withBreach({ tick: tickOf(500 + tick), actors: animals, attention: [hostile, hostile, hostile] }), [])
      for (const m of v.moments) if (m.key.startsWith('call:') && !heard.includes(m.key)) heard.push(m.key) && cues.push(m.cue.sound)
    }
    expect(heard.map((k) => k.split(':')[1])).toEqual(['0', '2', '1'])
    expect(cues).toEqual(['animal.roar', 'animal.call', 'animal.call'])
  })

  test('art/night-life: a tyrant charging you runs on a moving clock, though the rules hold its timer at 0', () => {
    const b = act.breach
    const rex = { id: actorId(0), kind: 'tyrannosaurus' as const, at: { x: b.player.at.x + 9, z: b.player.at.z }, facing: -Math.PI / 2, mode: 'charge' as const, timer: 0, rounds: 1, pack: null, pen: null, cause: null }
    const hostile = { state: 'hostile' as const, seconds: 5, by: 'sight' as const, noticed: 5 }
    const at = (tick: number) => keyed(breachView(withBreach({ tick: tickOf(tick), actors: [rex], attention: [hostile] }), []), 'actor:0')!
    expect(at(3000).clip).toBe('run')
    expect(at(3010).clipTime - at(3000).clipTime).toBeCloseTo(10 / TICK_HZ)
  })

  test('R215: one of a pair the quiet sent is heard on its feet to stepsHeardMetres, and not once it has seen you; one a shot woke is not', () => {
    const at = (metres: number) => ({ x: act.breach.player.at.x + metres, z: act.breach.player.at.z })
    const steps = (metres: number, sent: boolean, by: 'shot' | 'sight' = 'shot') => {
      const raptor = { id: actorId(0), kind: 'velociraptor' as const, at: at(metres), facing: 0, mode: 'search' as const, timer: 20, searchAt: at(metres), rounds: 1, pack: null, pen: null, cause: null, ...(sent ? { sent: at(0) } : {}) }
      const v = breachView(withBreach({ actors: [raptor], attention: [{ state: 'warning', seconds: 0, by, noticed: 0 }]}), [])
      return v.moments.filter((m) => m.cue.sound === 'animal.step').length
    }
    expect(steps(QUIET_SENDS.stepsHeardMetres - 1, true)).toBeGreaterThan(0)
    expect(steps(QUIET_SENDS.stepsHeardMetres + 1, true)).toBe(0)
    expect(steps(QUIET_SENDS.stepsHeardMetres - 1, true, 'sight')).toBe(0)
    expect(steps(QUIET_SENDS.stepsHeardMetres - 1, false)).toBe(0)
  })

  test('R50: the diplodocus stamps as its swing ends, and its footfalls are heard near it', () => {
    const b = act.breach
    const diplo = { id: actorId(0), kind: 'diplodocus' as const, at: { x: b.player.at.x + 5, z: b.player.at.z }, facing: 0, mode: 'swing' as const, timer: LARGE.stampSeconds / 2, rounds: 1, pack: null, pen: null, cause: null }
    const ignoring = { state: 'ignoring' as const, seconds: 0, by: null, noticed: 0 }
    expect(keyed(breachView(withBreach({ actors: [diplo], attention: [ignoring] }), []), 'actor:0')).toMatchObject({ clip: 'attack', clipTime: expect.closeTo(STAMP.clipSeconds / 2) })
    // art/night-life: the stamp (LARGE.stampSeconds, not a tail's swing) is played whole, from its first tick: it stood frozen for half of it.
    expect(keyed(breachView(withBreach({ actors: [{ ...diplo, timer: LARGE.stampSeconds }], attention: [ignoring] }), []), 'actor:0')?.clipTime).toBeCloseTo(0)
    // The rules' swing is played across the stamp, so its foot lands as the swing ends however long it is.
    expect(keyed(breachView(withBreach({ actors: [{ ...diplo, timer: 0 }], attention: [ignoring] }), []), 'actor:0')?.clipTime).toBeCloseTo(STAMP.clipSeconds)
    const steps = (metres: number) => {
      const keys = new Set<string>()
      for (let tick = 0; tick < 90; tick++) {
        const v = breachView(withBreach({ tick: tickOf(2000 + tick), actors: [{ ...diplo, mode: 'wander', at: { x: b.player.at.x + metres, z: b.player.at.z } }], attention: [ignoring] }), [])
        for (const m of v.moments) if (m.cue.sound === 'animal.step') keys.add(m.key)
      }
      return keys.size
    }
    expect(steps(20)).toBeGreaterThanOrEqual(4)
    expect(steps(FOOTFALLS['animal.diplodocus'].metres + 10)).toBe(0)
  })

  test('R77: the member who stepped in lies where they fell, the animals on them, their eyes off you; the body stays', () => {
    const b = act.breach
    const body = { x: b.player.at.x + 1, z: b.player.at.z }
    const compy = { id: actorId(0), kind: 'compy' as const, at: { x: body.x + 0.4, z: body.z }, facing: -Math.PI / 2, mode: 'feeding' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
    // The rules write where he fell on the hit (`Hit.fell`, the step-in's own place); the view draws him there.
    const hit = { tick: tickOf(600), cause: { kind: 'feeding' as const, site: 'lab' as const, view: null }, takenBy: memberId(0), died: true, fell: { at: body, yaw: b.player.yaw } }
    const hostile = { state: 'hostile' as const, seconds: COMPANION.hostileSeconds, by: 'companion' as const, noticed: 0 }
    const at = (tick: number, seconds: number) =>
      breachView(withBreach({ tick: tickOf(tick), hits: [hit], actors: [compy], attention: [hostile], withYou: [], party: [], dead: [memberId(0)], companion: { ...b.companion, breaks: 1, fallOn: { at: body, seconds, actors: [actorId(0)] } } }), [])
    const during = at(660, COMPANION.fallOnSeconds - 2)
    expect(keyed(during, 'member:0')).toMatchObject({ asset: 'person.detail', clip: 'death', at: { x: body.x, z: body.z }, variant: 0 })
    expect(keyed(during, 'actor:0')?.clip).toBe('eat')
    expect(during.glints).toEqual([])
    expect(keyed(at(9000, 0), 'member:0')).toMatchObject({ at: { x: body.x, z: body.z }, clip: 'death' })
    // The body 3.5 m ahead (gameplay, asked by look): the one who steps in falls there, not at arm's length,
    // so the body does not jump once the fall is over.
    const stepping = breachView(withBreach({ tick: tickOf(601), hits: [hit], actors: [compy], attention: [hostile], withYou: [], party: [], dead: [memberId(0)], companion: { ...b.companion, breaks: 1, fallOn: { at: body, seconds: COMPANION.fallOnSeconds, actors: [actorId(0)], member: memberId(0) } } }), [])
    expect(keyed(stepping, 'member:0')).toMatchObject({ at: { x: body.x, z: body.z }, clip: 'death', clipTime: 1 / 30 })
  })

  // Found by the proof lane's stranger (notes/play/first-night, 2026-12-17): reading the map, a warning went unseen.
  test('R81: a map the rules have knocked down hangs at the bottom of the frame until the key is let go', () => {
    const up = breachView(withBreach({ map: { raisedSeconds: 2, circle: null, notes: [] } }), [])
    const knocked = breachView(withBreach({ map: { raisedSeconds: 0, circle: null, notes: [], knocked: true } }), [])
    const away = breachView(withBreach({ map: { raisedSeconds: 0, circle: null, notes: [] } }), [])
    expect(keyed(up, 'held:map')?.at.y).toBeCloseTo(MAP_FACE.lift)
    expect(keyed(knocked, 'held:map')?.at.y).toBeCloseTo(MAP_FACE.lift - MAP_FACE.knockedDrop)
    expect(knocked.hud.map?.raisedSeconds).toBe(0)
    expect(keyed(away, 'held:map')).toBeUndefined()
  })

  // Look round twenty-four (R157 (2), "the park's own path lamps burn along the route to the next job and are dark
  // elsewhere"; it replaces R57's lamps lit by their relay): a path lamp burns, brighter, exactly when the lead's way
  // passes it, its relay on or not; the lamps a mark stands for are lit and on the way too.
  test("R157 (2): a path lamp burns when the lead's way passes it, whatever its relay, and is dark otherwise", () => {
    for (const on of [false, true]) {
      const state = withBreach({ relaysOn: [on] })
      const lead = leadOf(state.level, state.breach)!
      expect(lead.lamps).toBeDefined()
      const path = breachView(state, []).lamps.filter((l) => l.key.startsWith('lamp:') && !l.key.startsWith('lamp:station') && !l.key.startsWith('lamp:opening') && !l.key.startsWith('lamp:way:'))
      expect(path.length).toBeGreaterThan(0)
      const way = new Set(lead.lamps!.map((c) => `lamp:${c}`))
      for (const l of path) expect([l.key, l.on, l.way ?? false]).toEqual([l.key, way.has(l.key), way.has(l.key)])
    }
  })
})

describe('the command center after the opening', () => {
  test('from outside it is the torn command center with its door, and none of the old bunker room stands in the park', () => {
    const v = breachView(act, [])
    expect(keyed(v, 'opening:dome')).toMatchObject({ asset: 'building.bunker', clip: 'breached' })
    expect(keyed(v, 'opening:door')?.asset).toBe('opening.door')
    const assets = new Set(breachScenery(level, park).entities.map((e) => e.asset))
    expect(assets.has('bunker.interior')).toBe(false)
  })
})

describe("the pen's number", () => {
  test("the number the builder painted on a pen by day is its gate's and its ground's at night, not its broken bays'", () => {
    const s = breachScenery(level, park)
    for (const pen of park.pens) {
      expect(s.entities.find((e) => e.key === `pen:${pen.id}:ground`)?.variant).toBe(penNumber(pen.id))
      // art/doors: the night gate carries the same number on its posts.
      const gate = s.entities.find((e) => e.key === `pen:${pen.id}:gate`)
      if (gate) expect(gate.variant).toBe(PEN_GATE.nightVariant + penNumber(pen.id))
      // Look round twenty-one (stranger P, compact 139: the arrow and the eye drawn four times to a broken "18" post that
      // takes no E): a loose pen's broken bays carry no number; its open gate and its ground keep it.
      for (const bay of s.entities.filter((e) => e.key.startsWith(`pen:${pen.id}:broken:`))) expect(bay.variant ?? 0).toBeLessThan(PEN_GATE.nightVariant)
    }
  })
})

describe('the companion at a station (R62)', () => {
  test("at a station's door the prompt offers nothing: R108 leaves nobody there, R116 calls nobody out", () => {
    const st = level.stations[0]!
    const m = level.cellWorldMetres
    const door = { x: (st.cell % 30) * m - 1, z: (Math.floor(st.cell / 30) + 0.5) * m }
    const you = { ...act.breach.player, at: door, inside: null, underground: null }
    const member = memberId(0)
    const on = act.breach.relaysOn.map(() => true)
    // Edited by the gameplay lane, 2026-12-18 (R108, told look in asks/look.md): use at a station's door
    // no longer leaves the detail there, so with a member with you it offers nothing.
    const withHim = breachView(withBreach({ player: you, relaysOn: on, withYou: [member], party: [], waiting: [] }), [])
    expect(withHim.hud.prompt).toBeNull()
    // Edited by the gameplay lane, 2026-12-18 (R116, told look in asks/look.md): the detail is with you
    // from the door, so 'Come with me' is gone too.
    const left = breachView(withBreach({ player: you, relaysOn: on, withYou: [], party: [], waiting: [{ station: st.cell, members: [member] }] }), [])
    expect(left.hud.prompt).toBeNull()
    const away = { ...you, at: { x: door.x - 10, z: door.z } }
    expect(breachView(withBreach({ player: away, relaysOn: on, withYou: [], party: [], waiting: [{ station: st.cell, members: [member] }] }), []).hud.prompt).toBeNull()
  })
})

describe('dark stations', () => {
  // Regression (2026-12-17, the first stranger's night, finding 12): a lit SECURITY kiosk with nobody in it and nothing to give.
  test('R60, R79, 05 rule 10: a station is lit, its post on and its locker open beside you', () => {
    const st = level.stations.find((s) => act.breach.waiting.some((w) => w.station === s.cell && w.members.length > 0))!
    const beside = { ...act.breach.player, at: { x: (st.cell % 30 + 0.5) * level.cellWorldMetres, z: (Math.floor(st.cell / 30) + 0.5) * level.cellWorldMetres } }
    // Look round seventeen (05 rule 10): every station is lit, so no dark one is drawn (the rules never make one).
    const lit = breachView(withBreach({ player: beside }), [])
    expect(keyed(lit, `station:${st.cell}`)?.clip).toBe('staffed')
    expect(lit.lamps.some((l) => l.key === `lamp:station:${st.cell}`)).toBe(true)
    expect(keyed(lit, `station:${st.cell}:ammo`)?.clip).toBe('open')
    // Regression (round ten, R116 on main): with nobody waiting anywhere after the door, every station drew shut and
    // dark, its post and locker gone, while the rules still gave the rifle there. Power, not people, lights it.
    const after = breachView(withBreach({ player: beside, waiting: [] }), [])
    expect(keyed(after, `station:${st.cell}`)?.clip).toBe('staffed')
    expect(after.lamps.some((l) => l.key === `lamp:station:${st.cell}`)).toBe(true)
    expect(keyed(after, `station:${st.cell}:ammo`)?.clip).toBe('open')
  })

  // Regression (stranger Q, finding 8: "rack.empty sounded twice and showed nothing"): an emptied rack's
  // locker drew open beside you and shut from afar, the same as a full one.
  test('look round twenty-three: the locker stands open while its rack holds rounds, from any distance, and shut once emptied', () => {
    const st = level.stations.find((s) => s.cell !== level.strongpoint && s.rounds > 0)!
    const centre = { x: (st.cell % 30 + 0.5) * level.cellWorldMetres, z: (Math.floor(st.cell / 30) + 0.5) * level.cellWorldMetres }
    const at = (metres: number) => ({ ...act.breach.player, at: { x: centre.x, z: centre.z + metres } })
    for (const metres of [0, 30]) {
      expect(keyed(breachView(withBreach({ player: at(metres), racksTaken: [] }), []), `station:${st.cell}:ammo`)?.clip).toBe('open')
      expect(keyed(breachView(withBreach({ player: at(metres), racksTaken: [st.cell] }), []), `station:${st.cell}:ammo`)?.clip).toBe('closed')
    }
  })

  // Regression (2026-12-17, replaying the careful park): the man's plan ringed a station waiting for a dead
  // relay's power, so the map sent you to a dark, empty kiosk; R88: his plan is a route through that relay.
  test('R88: the man\'s route runs from the relay that powers the nearest staffed station, to it, to the strongpoint', () => {
    const st = level.stations.find((s) => s.waiting.length > 0 && !s.dark)!
    const relay = level.relays[level.relays.length - 1]!
    const powered = { ...level, stations: level.stations.map((s) => (s.cell === st.cell ? { ...s, poweredBy: relay.id } : { ...s, dark: true })) }
    const centre = (cell: number) => ({ x: (cell % 30) + 0.5, y: Math.floor(cell / 30) + 0.5 })
    const view = (relayOn: boolean) => breachView(withBreach({ map: { raisedSeconds: 2, circle: null, notes: [] }, relaysOn: act.breach.relaysOn.map(() => relayOn) }, powered), [])
    expect(view(false).hud.map?.route.map(({ kind, x, y }) => ({ kind, x, y }))).toEqual([{ kind: 'relay', ...centre(relay.cell) }, { kind: 'station', ...centre(st.cell) }, { kind: 'goal', ...centre(level.strongpoint) }])
    // The ink does not change as the night goes; the station's panes do.
    // The same line either way; round eight: the relay on and its station woken are noted on it as they happen.
    const line = (on: boolean) => view(on).hud.map?.route.map(({ done: _, ...stop }) => stop)
    expect(line(true)).toEqual(line(false))
    expect(view(false).hud.map?.route.map((s) => s.done)).toEqual([false, false, false])
    expect(view(true).hud.map?.route.map((s) => s.done)).toEqual([true, false, false])
    // Round ten (R80, R119): the station is ticked while it is where you will wake, and the map says where that is.
    const saved = breachView(withBreach({ map: { raisedSeconds: 2, circle: null, notes: [] }, relaysOn: act.breach.relaysOn.map(() => true), save: { ...act.breach.save, at: st.cell } }, powered), []).hud.map
    expect(saved?.route.map((s) => s.done)).toEqual([true, true, false])
    expect(saved?.wake).toEqual(centre(st.cell))
    expect(view(true).hud.map?.wake).toBeNull()
    // 05 rule 10 (look round seventeen): lit before its relay and after, with no hand-lamp behind shutters.
    for (const on of [false, true]) expect(keyed(view(on), `station:${st.cell}`)?.clip).toBe('staffed')
    expect(view(false).lamps.some((l) => l.key.startsWith('handlamp:'))).toBe(false)
    // art/doors: its feed runs on the ground from its slab to that relay.
    const cables = (lvl: typeof level) => breachScenery(lvl, act.park).cables ?? []
    expect(cables(powered).length).toBe(cables({ ...powered, stations: powered.stations.map((s) => ({ ...s, poweredBy: undefined })) }).length + 1)
    const feed = cables(powered).at(-1)!
    const sc = cellCentreWorld(st.cell, level.cellWorldMetres)
    expect(Math.hypot(feed[0]!.x - sc.x, feed[0]!.z - sc.z)).toBeLessThan(level.cellWorldMetres / 2)
    const rc = cellCentreWorld(relay.cell, level.cellWorldMetres)
    expect(Math.hypot(feed.at(-1)!.x - rc.x, feed.at(-1)!.z - rc.z)).toBeLessThan(level.cellWorldMetres / 2)
    // A station with power from the start needs no relay first; with nobody on shift anywhere, only the strongpoint.
    expect(manRoute({ ...powered, stations: powered.stations.map((s) => ({ ...s, poweredBy: undefined })) }).map((r) => r.kind)).toEqual(['station', 'goal'])
    expect(manRoute({ ...level, stations: level.stations.map((s) => ({ ...s, dark: true })) })).toEqual([{ kind: 'goal', cell: level.strongpoint }])

  })

  // Look round twenty-four (R157 (2); it replaces R95(c)'s wave along a relay's own lamps): the way's lamps come on in
  // the way's order, nearest you first (LampView.lead, which the screen's wave follows), and a relay that wakes a
  // station still lights the station's own lamp.
  test("R157 (2): the lit way's lamps are ordered from where you stand to the lead; a woken station's own lamp lights", () => {
    const st = level.stations.find((s) => s.waiting.length > 0 && !s.dark)!
    const relay = level.relays[0]!
    const powered = { ...level, stations: level.stations.map((s) => (s.cell === st.cell ? { ...s, poweredBy: relay.id } : s)) }
    const lamps = (on: boolean) => breachView(withBreach({ relaysOn: act.breach.relaysOn.map((_, i) => on && i === relay.id) }, powered), []).lamps
    expect(lamps(false).find((l) => l.key === `lamp:station:${st.cell}`)?.on ?? false).toBe(false)
    expect(lamps(true).find((l) => l.key === `lamp:station:${st.cell}`)?.on).toBe(true)
    const eye = act.breach.player.at
    const way = lamps(false).filter((l) => l.way && !l.key.startsWith('lamp:way:')).sort((a, b) => a.lead! - b.lead!)
    expect(way.length).toBeGreaterThan(1)
    expect(Math.hypot(way[0]!.at.x - eye.x, way[0]!.at.z - eye.z)).toBeLessThan(Math.hypot(way.at(-1)!.at.x - eye.x, way.at(-1)!.at.z - eye.z))
  })

  // Regression (round six, the second stranger's careful park): the man's straight line from the command
  // center to station 314 ran over a dilophosaurus pack feeding on the walk, and walking it was a death.
  test('step 4: the man\'s route keeps to the walk and bends round where a pack lies', () => {
    const width = SITE.width
    const cell = (x: number, y: number) => (y * width + x) as SiteCell
    const grid = level.grid.map((): CellKind => 'open')
    for (let x = 2; x <= 27; x++) grid[cell(x, 10)] = 'path'
    const park = { ...act.park, terrain: act.park.terrain.map(() => 'open' as const) }
    const from = cell(2, 10)
    const to = cell(27, 10)
    const open = { ...level, grid, packs: [] }
    // No pack: straight along the walk, no bend.
    expect(routeLeg(open, park, from, to)).toEqual([from, to])
    const pack = { ...level.packs[0]!, cell: cell(15, 10), species: 'dilophosaurus' as const, behaviour: 'feeding' as const }
    const way = routeLeg({ ...open, packs: [pack] }, park, from, to)
    // Every point of the drawn line keeps out of the pack's own cell and the ring round it.
    const points = way.map((c) => [(c % width) + 0.5, Math.floor(c / width) + 0.5] as const)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!]
      for (let k = 0; k <= 20; k++) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20]
        expect(Math.max(Math.abs(x - 15.5), Math.abs(y - 10.5))).toBeGreaterThan(1.5)
      }
    }
    // And back on the walk past it.
    expect(way.at(-1)).toBe(to)
    expect(way.length).toBeGreaterThan(2)
    // Round eight, found playing round seven's thrill park ("the line bends round the packs and nothing
    // says why"): the pack it bends round is named with the way, and a straight way names none.
    expect(routeWay({ ...open, packs: [pack] }, park, from, to).shuns).toEqual([pack.cell])
    expect(routeWay(open, park, from, to).shuns).toEqual([])
  })

  // Found playing the second stranger's careful park: inside a command center you did not sit in, the
  // eye saw the open night through its shut walls and walked into them.
  test('R39, art/doors: a spare command center is shut until you are at its door, and open while you are at it or inside', () => {
    const corner = cellAt(12, 2)!
    const door = cellAt(12, 3)!
    const lvl = { ...level, closedCenters: [{ corner, door, step: cellAt(12, 4)! }] }
    const m = lvl.cellWorldMetres
    const doorCentre = cellCentreWorld(door, m)
    const gap = { x: doorCentre.x, z: doorCentre.z + m / 2 }
    const clip = (at: { x: number; z: number }, inside: BreachAct['breach']['player']['inside'] = null) =>
      keyed(breachView(withBreach({ player: { ...act.breach.player, at, inside } }, lvl), []), `building:closed:${corner}`)?.clip
    expect(clip({ x: gap.x, z: gap.z + 30 })).toBe('closed')
    expect(clip({ x: gap.x, z: gap.z + SPARE_CENTER.openMetres - 0.5 })).toBe('open')
    expect(clip(cellCentreWorld(corner, m), corner)).toBe('open')
    expect(breachScenery(lvl, park).entities.some((e) => e.key === `building:closed:${corner}`)).toBe(false)
  })

  // R90 and art/doors: the strongpoint's door shows a lamp per relay it waits for, white once that relay is on.
  test('R90: the strongpoint\'s lamps are the relays the way out needs; every lamp white is the door open', () => {
    expect(strongpointDoor([false, false])).toBe(STRONGPOINT_DOOR.variantPerLamp * 2)
    expect(strongpointDoor([true, false])).toBe(STRONGPOINT_DOOR.variantPerLamp * 2 + 1)
    expect(strongpointDoor([false, true])).toBe(STRONGPOINT_DOOR.variantPerLamp * 2 + 2)
    // Round sixteen: a door whose jobs are all the kit's shapes shows the kit's sockets instead (shelter.test.ts).
    const v = breachView(withBreach({}), [])
    expect(keyed(v, 'building:strongpoint')?.variant).toBe(shelterVariant(jobsOf(withBreach({}))) ?? strongpointDoor(doorRelaysOf(act.level).map((id) => act.breach.relaysOn[id] ?? false)))
  })

  // Round fourteen (stranger J, compact 15:45: "ten rounds at three raptors walking at me and hit none; the muzzle flash
  // showed well to the right of the small centre dot, and nothing marked a hit or a miss"). The tracer ran from under
  // the eye at 1.4 m, a short upright stroke under the dot on the print, and a miss left no mark.
  test('a shot is drawn from the muzzle to where the dot is, and a round that ends on a wall or the ground strikes a spark', () => {
    const p = act.breach.player
    const range = AMMO.rangeCells * level.cellWorldMetres
    const dir = forward(p.yaw)
    const shot = (metres: number, hit: ActorId | null) => ({ kind: 'shot', from: p.at, to: { x: p.at.x + dir.x * metres, z: p.at.z + dir.z * metres }, hit }) as const
    const fx = (v: ReturnType<typeof breachView>, part: string) => v.entities.find((e) => e.key.startsWith('fx:') && e.key.endsWith(`:${part}`))
    // Level: the tracer's far end is on the line of sight at the round's distance, the centre of the frame.
    const level0 = breachView(withBreach({ player: { ...p, pitch: 0 } }), [shot(20, null)])
    const muzzle = fx(level0, 'muzzle')!
    const [near0, far] = tracerEnds(fx(level0, 'tracer')!)
    expect(Math.hypot(far.x - (p.at.x + dir.x * 20), far.z - (p.at.z + dir.z * 20))).toBeLessThan(1e-6)
    expect(far.y).toBeCloseTo(PLAYER.eyeHeight, 6)
    expect(Math.hypot(near0.x - muzzle.at.x, near0.y - muzzle.at.y, near0.z - muzzle.at.z)).toBeLessThan(1e-6)
    // A wall at 20 m: a spark where it struck; a hit: none (the animal's own mark); out to the range in the open: none.
    expect(fx(level0, 'spark')?.at).toMatchObject({ x: expect.closeTo(far.x, 6), z: expect.closeTo(far.z, 6) })
    expect(fx(breachView(withBreach({ player: { ...p, pitch: 0 } }), [shot(20, actorId(1))]), 'spark')).toBeUndefined()
    expect(fx(breachView(withBreach({ player: { ...p, pitch: 0 } }), [shot(range, null)]), 'spark')).toBeUndefined()
    // Looking down at 10 degrees, the line of sight meets the ground first: the round is drawn landing there.
    const down = breachView(withBreach({ player: { ...p, pitch: -0.1745 } }), [shot(range, null)])
    const hitsGround = (PLAYER.eyeHeight - 0.05) / Math.tan(0.1745)
    const spark = fx(down, 'spark')!
    expect(Math.hypot(spark.at.x - p.at.x, spark.at.z - p.at.z)).toBeCloseTo(hitsGround, 4)
    expect(spark.at.y).toBeCloseTo(0.05, 6)
    // The flash stays at the muzzle, under the line of sight, when you look down (it stood level ahead, over the rifle).
    const flash = fx(down, 'muzzle')!
    const ahead = (flash.at.x - p.at.x) * dir.x + (flash.at.z - p.at.z) * dir.z
    expect(Math.atan2(flash.at.y - PLAYER.eyeHeight, ahead)).toBeLessThan(-0.1745)
  })

  // Round sixteen (strangers local-3 and local-4 at a real frame rate: a miss's tracer "seems to start in the middle of the
  // screen and fly up into the sky", so both thought they aimed high). The tracer lay level at its far end's height: a
  // miss looking 3 degrees up to the range drew a bar metres over the eye from the muzzle out.
  test('a tracer runs from the muzzle to where the shot went, up or down, a hit or a miss, at 5, 20 and 40 m', () => {
    const p = act.breach.player
    const dir = forward(p.yaw)
    for (const [pitch, metres, hit] of [[0.05, 40, null], [-0.3, 5, null], [-0.08, 20, null], [0, 20, actorId(1)], [0.02, 5, actorId(1)]] as const) {
      const v = breachView(withBreach({ player: { ...p, pitch } }), [{ kind: 'shot', from: p.at, to: { x: p.at.x + dir.x * metres, z: p.at.z + dir.z * metres }, hit }])
      const muzzle = v.entities.find((e) => e.key.endsWith(':muzzle'))!
      const [near, far] = tracerEnds(v.entities.find((e) => e.key.endsWith(':tracer'))!)
      const line = shotLine(v3(p.at.x, PLAYER.eyeHeight, p.at.z), pitch, { from: p.at, to: { x: p.at.x + dir.x * metres, z: p.at.z + dir.z * metres }, hit }, AMMO.rangeCells * level.cellWorldMetres)
      expect(Math.hypot(near.x - muzzle.at.x, near.y - muzzle.at.y, near.z - muzzle.at.z)).toBeLessThan(1e-6)
      expect(Math.hypot(far.x - line.end.x, far.y - line.end.y, far.z - line.end.z)).toBeLessThan(1e-6)
    }
  })

  // Look round seventeen (feel, round sixteen: a hit's tracer ended on the eye's line, its blood at a fixed 1.4 m, so the
  // two parted on any animal not 1.4 m tall or any sight not level): a hit's tracer ends where its mark is drawn, on the animal.
  test('a hit\'s tracer ends at its mark, on the animal it hit, looking level, up over it or down at it', () => {
    const p = act.breach.player
    const dir = forward(p.yaw)
    for (const kind of ['velociraptor', 'compy'] as const) {
      for (const [pitch, metres] of [[0, 20], [0.1, 20], [-0.3, 5], [0.02, 5]] as const) {
        const to = { x: p.at.x + dir.x * metres, z: p.at.z + dir.z * metres }
        const struck = { id: actorId(0), kind, at: to, facing: 0, mode: 'alert' as const, timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
        const shown = withBreach({ player: { ...p, pitch }, actors: [struck] })
        const tall = assetSpec(keyed(breachView(shown, []), 'actor:0')!.asset).size[1]
        const v = breachView(shown, [{ kind: 'shot', from: p.at, to, hit: struck.id }])
        const [, far] = tracerEnds(v.entities.find((e) => e.key.endsWith(':tracer'))!)
        const blood = v.entities.find((e) => e.key.endsWith(':blood'))!
        expect(Math.hypot(far.x - blood.at.x, far.y - blood.at.y, far.z - blood.at.z)).toBeLessThan(1e-6)
        expect(Math.hypot(far.x - to.x, far.z - to.z)).toBeLessThan(1e-6)
        expect(far.y).toBeGreaterThanOrEqual(tall * SHOT_READ.bodyShare[0] - 1e-9)
        expect(far.y).toBeLessThanOrEqual(tall * SHOT_READ.bodyShare[1] + 1e-9)
      }
    }
  })
})

/** Round sixteen: a tracer's two ends from its middle, facing, tilt and length (fx.tracer is size[2] long at scale 1). */
function tracerEnds(e: EntityView): [Vec3, Vec3] {
  const half = (e.scale * assetSpec('fx.tracer').size[2]) / 2
  const t = e.tilt ?? 0
  const d = { x: Math.sin(e.facing) * Math.cos(t), y: Math.sin(t), z: Math.cos(e.facing) * Math.cos(t) }
  return [v3(e.at.x - d.x * half, e.at.y - d.y * half, e.at.z - d.z * half), v3(e.at.x + d.x * half, e.at.y + d.y * half, e.at.z + d.z * half)]
}
