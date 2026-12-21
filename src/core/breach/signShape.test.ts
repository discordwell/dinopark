/**
 * The coordinating session's rulings O and P (2026-12-21, R208, R209). The cold check of round three: boards that crossed
 * each other garbled the word from moderate angles (AIRFIELD read "AI", a narrow "AIF", "FIELD" at 23 degrees off a face;
 * a lit sensor board at 15 m read "SE.", a sliver, "SOR"); from either end of the town's gate, 26 m out and inside its
 * ring, there was a grey slab and no name, and the gate was found only from its front. What a player meets now: each
 * board sign is one closed box with the whole word on every side, readable from every direction; the town's name on each
 * end of the gate as on the lintel's two faces, nothing of the gate's own dressing before it; and the gate found, as every
 * place is, by its name read from whichever side.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { boardHalf, MAP_LIE, PLACE_SIGNS } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { signedDistance } from '../geom/shapes.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { blockerKindOf } from '../../level/geometry.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { wrapAngle } from './player.ts'
import { signFaces, signRead } from './ringSight.ts'
import { beforeTheGatesName, gateClearOutlines, gateNameFaces, gateNameInView, onThing } from './wayBodies.ts'

const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function armed(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

const standing = (act: BreachAct, at: Vec2, yaw: number): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw, inside: null, underground: null } } })

function stand(act: BreachAct, ticks: number): { act: BreachAct; events: GameEvent[] } {
  let s = act
  const events: GameEvent[] = []
  for (let i = 0; i < ticks; i++) {
    const next = advanceBreach(s, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    events.push(...next.events)
    s = next.state
  }
  return { act: s, events }
}

const hold = Math.ceil(MAP_LIE.seen!.holdSeconds * TICK_HZ)
const player = (at: Vec2, yaw: number) => ({ at, yaw, inside: null, underground: null })
/** A level with nothing in it that stops sight: the sign's shape alone decides what is read. */
const bare = (act: BreachAct): BreachAct => ({ ...act, level: { ...act.level, geometry: { ...act.level.geometry, colliders: [] } } })

describe.each(REFERENCE_PARK_NAMES)('R208 (O) and R209 (P) on %s', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const { gate } = way.town

  it('a board sign is one closed box: each side carries the whole word, no side crosses another, and from every direction one side reads it', () => {
    for (const sign of (way.signs ?? []).filter((s) => s.place !== 'town')) {
      const word = PLACE_SIGNS.names![sign.place]!
      const half = boardHalf(word)
      const faces = signFaces(way, sign)
      expect(faces.length).toBe(4)
      for (const f of faces) {
        // The face's words: as wide as the word, on the box's side, square to the way the side looks.
        expect(f.ends.length).toBe(2)
        expect(distance(f.ends[0]!, f.ends[1]!)).toBeCloseTo(word.length * PLACE_SIGNS.board.letterMetres, 6)
        expect(distance(f.middle, sign.at)).toBeCloseTo(half, 6)
        for (const e of f.ends) expect(Math.abs((e.x - f.middle.x) * forward(f.yaw).x + (e.z - f.middle.z) * forward(f.yaw).z)).toBeLessThan(1e-9)
      }
      // From 16 directions, 20 m out, with nothing in the way, the whole word is read on some side.
      const open = bare(start)
      for (let k = 0; k < 16; k++) {
        const from = onThing(sign.at, sign.yaw + (k * Math.PI) / 8, [0, 20])
        expect(signRead(open.level, way, sign, from)).toBe(true)
      }
    }
  })

  it('the town\'s name is on each end of its gate, as on the lintel\'s two faces, and nothing of the gate\'s own dressing stands before it', () => {
    const faces = gateNameFaces(way)
    expect(faces.map((f) => wrapAngle(f.yaw - gate.yaw))).toEqual([0, wrapAngle(Math.PI), Math.PI / 2, -Math.PI / 2].map(wrapAngle))
    for (const f of faces.slice(2)) expect(distance(f.middle, gate.at)).toBeCloseTo(PLACE_SIGNS.gateEnd.out, 6)
    // No lamp post or banner's post in front of a name, nor of the walk's life laid there (SceneryView.life), nor a body
    // standing where none of these is drawn (R212).
    const scenery = breachScenery(start.level, start.park, start.risk)
    const posts = [...scenery.entities, ...breachView(start, []).entities].filter((e) => e.asset === 'prop.lamp')
    expect(posts.filter((e) => beforeTheGatesName(way, e.at)).map((e) => e.key)).toEqual([])
    expect(scenery.life!.laid.filter((e) => beforeTheGatesName(way, e.at)).map((e) => e.key)).toEqual([])
    expect(gateClearOutlines(way).length).toBe(2)
  })

  it('the gate is found from its end, its name read there, and from its back; not with it out of the frame or past reading distance', () => {
    for (const face of gateNameFaces(way).slice(1)) {
      const from = onThing(face.middle, face.yaw, [0, 18])
      const open = bare(start)
      expect(gateNameInView(open.level, way, player(from, yawTo(from, face.middle)))).toBe(true)
      const found = stand(standing(open, from, yawTo(from, face.middle)), hold + 2)
      expect(found.events.map((e) => e.kind)).toContain('gateShut')
      // Found as at its front: no radio, the airfield not crossed.
      expect(found.events.map((e) => e.kind)).not.toContain('radio')
      expect(found.act.breach.mapNight!.rings.find((r) => r.kind === 'airfield')?.crossed).toBe(false)
      expect(stand(standing(open, from, yawTo(from, face.middle) + Math.PI), 2 * hold).act.breach.mapNight!.gateFound).toBeUndefined()
      const far = onThing(face.middle, face.yaw, [0, PLACE_SIGNS.readMetres + 4])
      expect(gateNameInView(open.level, way, player(far, yawTo(far, face.middle)))).toBe(false)
    }
  })
})

describe.each(REFERENCE_PARK_NAMES)('R208 (O) on %s: a sensor\'s box beside the airfield\'s stands low under it', (name) => {
  it('is low within PLACE_SIGNS.board.besideMetres of the airfield\'s sign (compact\'s first, 8.5 m from it), and nowhere else', () => {
    const found = referencePark(name)
    const way = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map').level.way!
    const airfield = way.signs!.find((s) => s.place === 'airfield')!
    for (const s of way.signs!.filter((x) => x.place === 'sensor')) expect(s.beside === true).toBe(distance(s.at, airfield.at) <= PLACE_SIGNS.board.besideMetres)
    expect(way.signs!.some((s) => s.beside === true)).toBe(name === 'compact')
    // Its box's top under the airfield's box's foot.
    expect(PLACE_SIGNS.board.y.beside + 1.1).toBeLessThan(PLACE_SIGNS.board.y.airfield - 1.1)
  })
})

describe('R208 (O): the airfield\'s box stands clear of every building', () => {
  it('on careful 68, where it stood half in the visitor center, and on the reference parks', () => {
    for (const act of [builtWayPark(68)!.act, ...REFERENCE_PARK_NAMES.map((n) => withWay(atTheDoor(nightOf(referencePark(n).park, referencePark(n).seed as Seed).act), 'map'))]) {
      const way = act.level.way!
      const sign = way.signs!.find((s) => s.place === 'airfield')!
      const half = boardHalf(PLACE_SIGNS.names!.airfield)
      const buildings = act.level.geometry.colliders.filter((c) => blockerKindOf(c)?.kind === 'building')
      for (let i = 0; i <= 8; i++)
        for (let j = 0; j <= 8; j++) {
          const q = onThing(sign.at, sign.yaw, [-half + (half * i) / 4, -half + (half * j) / 4])
          for (const c of buildings) expect(signedDistance(c.shape, q).distance).toBeGreaterThan(0)
        }
    }
  })
})
