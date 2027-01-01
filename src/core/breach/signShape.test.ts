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
import { PLAYER } from '../data/breach.ts'
import { boardHalf, boardY, MAP_LIE, PLACE_SIGNS } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { signedDistance } from '../geom/shapes.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { builtWayPark, wayParks } from '../testing/wayParks.ts'
import { blockerKindOf } from '../../level/geometry.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { firstWith } from '../testing/isleWith.ts'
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

/**
 * Regression (map night round five; the cold check of round four, frames 288 to 291 at compact's airfield 12 m out: the
 * first sensor's box, set low under the airfield's, filled the view at eye level, its edge-on letters crossed AIRFIELD's
 * second face, and from three sides it hid the airfield's word whole). Two signs within PLACE_SIGNS.board.besideMetres of
 * each other share what they stand on: the airfield's box goes onto the sensor's mast, over the sensor's box, the
 * narrower under the wider; a sensor's sign by the town's gate stands its box over the sight to the gate's name.
 */
describe.each(REFERENCE_PARK_NAMES)('two signs within reach on %s', (name) => {
  it('the airfield\'s box stands on the mast of a sensor within PLACE_SIGNS.board.besideMetres, over its box (compact\'s first), and nowhere else', () => {
    const found = referencePark(name)
    const act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
    const way = act.level.way!
    const airfield = way.signs!.find((s) => s.place === 'airfield')!
    const mast = way.signs!.find((s) => s.place === 'sensor' && distance(s.at, airfield.at) < 1e-9)
    expect(airfield.beside === true).toBe(name === 'compact')
    expect(mast !== undefined).toBe(name === 'compact')
    if (mast === undefined) return
    expect(airfield.yaw).toBe(mast.yaw)
    // Its own posts gone: it stands on the sensor's, and the place it names is there.
    expect(act.level.geometry.colliders.some((c) => c.id.startsWith('way:sign:airfield:'))).toBe(false)
    expect(act.level.geometry.colliders.filter((c) => c.id.startsWith(`way:sign:sensor:${mast.job}:`))).toHaveLength(2)
    expect(way.named.find((n) => n.kind === 'airfield')!.at).toEqual(mast.at)
    // Its box's foot over the sensor's top, and the narrower under the wider.
    expect(PLACE_SIGNS.board.y.beside - 1.1).toBeGreaterThan(PLACE_SIGNS.board.y.sensor + 1.1)
    expect(boardHalf(PLACE_SIGNS.names!.airfield)).toBeGreaterThan(boardHalf(PLACE_SIGNS.names!.sensor!))
  })
})

/** Whether the segment from `a` to `b` (x, y up, z) passes through a board sign's box: square, `half` a side, from `y0` to `y1`, turned `yaw` about its middle `c`. */
function throughBox(a: readonly number[], b: readonly number[], c: Vec2, yaw: number, half: number, y0: number, y1: number): boolean {
  const local = (p: readonly number[]) => {
    const [dx, dz] = [p[0]! - c.x, p[2]! - c.z]
    return [dx * Math.cos(yaw) - dz * Math.sin(yaw), p[1]!, dx * Math.sin(yaw) + dz * Math.cos(yaw)]
  }
  const [A, B] = [local(a), local(b)]
  const [lo, hi] = [[-half, y0, -half], [half, y1, half]]
  let [t0, t1] = [0, 1]
  for (let k = 0; k < 3; k++) {
    const d = B[k]! - A[k]!
    if (Math.abs(d) < 1e-12) {
      if (A[k]! < lo[k]! || A[k]! > hi[k]!) return false
      continue
    }
    const [u, v] = [(lo[k]! - A[k]!) / d, (hi[k]! - A[k]!) / d].sort((p, q) => p - q) as [number, number]
    ;[t0, t1] = [Math.max(t0, u), Math.min(t1, v)]
    if (t0 > t1) return false
  }
  return t1 > 1e-6 && t0 < 1 - 1e-6
}

describe('no sign\'s box hides another sign\'s word, over the way parks (map night round five)', () => {
  it('from 16 sides 12 and 26 m round each sign, a face no more than 60 degrees off reads its whole word past every other box', () => {
    const hidden: string[] = []
    const cap = PLACE_SIGNS.board.capMetres
    for (const { name, act } of wayParks()) {
      const way = act.level.way!
      const signs = way.signs ?? []
      for (const a of signs)
        for (const b of signs) {
          if (a === b || b.place === 'town' || distance(a.at, b.at) > 2 * PLACE_SIGNS.board.besideMetres) continue
          const y = boardY({ place: b.place, ...(b.beside === true ? { beside: true } : {}) })
          const half = boardHalf(PLACE_SIGNS.names![b.place]!)
          const middle = a.place === 'town' ? way.town.gate.at : a.at
          for (const metres of [12, 26])
            for (let k = 0; k < 16; k++) {
              const eye = [middle.x + Math.sin((k * Math.PI) / 8) * metres, PLAYER.eyeHeight, middle.z + Math.cos((k * Math.PI) / 8) * metres]
              const facing = signFaces(way, a).filter((f) => {
                const out = forward(f.yaw)
                const [dx, dz] = [eye[0]! - f.middle.x, eye[2]! - f.middle.z]
                return (dx * out.x + dz * out.z) / Math.hypot(dx, dz) >= Math.cos((PLACE_SIGNS.gateName.offSquareDegrees * Math.PI) / 180)
              })
              const reads = facing.some((f) => [f.middle, ...f.ends].every((p) => [f.foot, f.foot + cap].every((h) => !throughBox(eye, [p.x, h, p.z], b.at, b.yaw, half, y - 1.1, y + 1.1))))
              if (facing.length > 0 && !reads) hidden.push(`${name}: ${a.place}${a.job ?? ''} behind ${b.place}${b.job ?? ''} from ${metres} m at ${k * 22.5} degrees`)
            }
        }
    }
    expect(hidden).toEqual([])
  }, 600_000)
})

describe('R208 (O): the airfield\'s box stands clear of every building', () => {
  it('on careful 68, where it stood half in the visitor center, and on the reference parks', () => {
    for (const act of [firstWith(68, (n) => builtWayPark(n)?.act ?? null, 24, 'a careful zoo that comes to its night'), ...REFERENCE_PARK_NAMES.map((n) => withWay(atTheDoor(nightOf(referencePark(n).park, referencePark(n).seed as Seed).act), 'map'))]) {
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
