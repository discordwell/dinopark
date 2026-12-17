/**
 * Unit `park`. The first-person interludes of the first half (r5, r42, r43): the demo walk, an
 * inspection and the test ride, at 30 Hz. Nothing can hurt the player (r6, design only).
 * World metres at CELL_WORLD_METRES per cell. The rough version walks flat ground inside the pen
 * and its gate cell; the animal stands at the pen's centre and never attacks.
 */
import type { FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BuilderEvent, PenWalk } from '../../contract/game.ts'
import type { MemberId, PenId, Seed, SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import { PLAYER } from '../data/breach.ts'
import { DEMO_WALK_WARNING, PEN_WALK, RISK } from '../data/risk.ts'
import { CELL_WORLD_METRES, TICK_SECONDS } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY, tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { add, distance, forward, right, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { penFacts } from './facts.ts'
import { penSide } from './footprint.ts'

const findPen = (park: ParkState, id: PenId): PenState => {
  const pen = park.pens.find((p) => p.id === id)
  if (!pen) throw new Error(`pen walk: no pen ${id}`)
  return pen
}

function penBounds(pen: PenState): Bounds {
  const side = penSide(pen) * CELL_WORLD_METRES
  const min = { x: cellX(pen.corner) * CELL_WORLD_METRES, z: cellY(pen.corner) * CELL_WORLD_METRES }
  return { min, max: { x: min.x + side, z: min.z + side } }
}

const cellBounds = (cell: SiteCell): Bounds => {
  const min = { x: cellX(cell) * CELL_WORLD_METRES, z: cellY(cell) * CELL_WORLD_METRES }
  return { min, max: { x: min.x + CELL_WORLD_METRES, z: min.z + CELL_WORLD_METRES } }
}

const union = (a: Bounds, b: Bounds): Bounds => ({
  min: { x: Math.min(a.min.x, b.min.x), z: Math.min(a.min.z, b.min.z) },
  max: { x: Math.max(a.max.x, b.max.x), z: Math.max(a.max.z, b.max.z) },
})

const centre = (b: Bounds): Vec2 => ({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 })

/** The yaw that faces from `from` towards `to` (yaw 0 faces -z). */
const yawTowards = (from: Vec2, to: Vec2): number => {
  const d = sub(to, from)
  return Math.atan2(-d.x, -d.z)
}

/** A point drawn inside the pen, PEN_WALK.markerInsetMetres clear of its fence. */
function drawSpot(seed: Seed, label: string, b: Bounds): Vec2 {
  const rng = createRng(seed).fork(label)
  const inset = PEN_WALK.markerInsetMetres
  return {
    x: b.min.x + inset + rng.next() * (b.max.x - b.min.x - 2 * inset),
    z: b.min.z + inset + rng.next() * (b.max.z - b.min.z - 2 * inset),
  }
}

function standing(at: Vec2, yaw: number): PlayerState {
  return { at, yaw, pitch: 0, stance: 'walk', sprintLeft: PLAYER.sprintSeconds, underground: null, inside: null, walkedMetres: 0, cooldown: 0 }
}

/** Starts at the pen's gate, facing in. The sweet spot is drawn from the seed; a defect marker only if the pen has one. */
export function startPenWalk(park: ParkState, risk: RiskRecord, pen: PenId, purpose: 'demo' | 'inspect', seed: Seed): PenWalk {
  const state = findPen(park, pen)
  const facts = penFacts(park, risk, state)
  const bounds = penBounds(state)
  const gate = cellCentreWorld(facts.gate, CELL_WORLD_METRES)
  const middle = centre(bounds)
  return {
    pen,
    purpose,
    tick: tickOf(0),
    player: standing(gate, yawTowards(gate, middle)),
    animal: { at: middle, facing: yawTowards(middle, gate), moving: false },
    gate,
    sweetSpot: { at: drawSpot(seed, `sweetSpot:${pen}`, bounds), found: false },
    // r42: only an inspection finds the defect; the demo walk shows none.
    defect: purpose === 'inspect' && facts.defect ? { at: drawSpot(seed, `defectSpot:${pen}`, bounds), found: false } : null,
  }
}

/** Stands the player on the deck, facing its pen, for the day of the test ride. */
export function startTestRide(park: ParkState, deck: ViewId, seed: Seed): PenWalk {
  const view = park.views.find((v) => v.id === deck)
  const cell = view?.cells[0]
  if (!view || cell === undefined) throw new Error(`test ride: no view ${deck}`)
  const pen = findPen(park, view.pen)
  const facts = penFacts(park, { acts: [] }, pen)
  const bounds = penBounds(pen)
  const at = cellCentreWorld(cell, CELL_WORLD_METRES)
  const middle = centre(bounds)
  return {
    pen: pen.id,
    purpose: 'testRide',
    tick: tickOf(0),
    player: standing(at, yawTowards(at, middle)),
    animal: { at: middle, facing: yawTowards(middle, at), moving: false },
    gate: cellCentreWorld(facts.gate, CELL_WORLD_METRES),
    sweetSpot: { at: drawSpot(seed, `sweetSpot:${pen.id}`, bounds), found: false },
    defect: null,
  }
}

/** Where the player may stand on a pen walk: the pen and its gate cell. */
function walkable(walk: PenWalk, park: ParkState): Bounds {
  const pen = penBounds(findPen(park, walk.pen))
  const gate = cellOfWorld(walk.gate, CELL_WORLD_METRES)
  return gate === null ? pen : union(pen, cellBounds(gate))
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))

/**
 * One tick. Walking finds the sweet spot and any defect by coming within PEN_WALK.findRadius;
 * holding use at the gate after the sweet spot ends an inspection or the demo walk (`done`).
 * A test ride ends when its day ends, which the operations act decides.
 */
export function stepPenWalk(walk: PenWalk, park: ParkState, input: FirstPersonInput): { readonly walk: PenWalk; readonly events: readonly BuilderEvent[]; readonly done: boolean } {
  const p = walk.player
  const yaw = p.yaw + input.yawDelta
  const pitch = clamp(p.pitch + input.pitchDelta, -PEN_WALK.maxPitch, PEN_WALK.maxPitch)
  const moving = input.moveX !== 0 || input.moveZ !== 0
  const sprinting = input.sprint && !input.crouch && moving && p.sprintLeft > 0
  const stance = input.crouch ? 'crouch' : sprinting ? 'sprint' : 'walk'
  const speed = stance === 'crouch' ? PLAYER.crouch : stance === 'sprint' ? PLAYER.sprint : PLAYER.walk
  const sprintLeft = sprinting
    ? Math.max(0, p.sprintLeft - TICK_SECONDS)
    : Math.min(PLAYER.sprintSeconds, p.sprintLeft + PLAYER.sprintRecoverPerSecond * TICK_SECONDS)
  const step = scale(add(scale(forward(yaw), input.moveZ), scale(right(yaw), input.moveX)), speed * TICK_SECONDS)
  const r = PEN_WALK.radius
  // On the test ride the player stands on the deck and only looks.
  const box = walk.purpose === 'testRide' ? null : walkable(walk, park)
  const at = box === null ? p.at : {
    x: clamp(p.at.x + step.x, box.min.x + r, box.max.x - r),
    z: clamp(p.at.z + step.z, box.min.z + r, box.max.z - r),
  }
  const events: BuilderEvent[] = []
  const reach = (spot: Vec2): boolean => distance(at, spot) <= PEN_WALK.findRadius
  const sweetFound = walk.sweetSpot.found || (walk.purpose !== 'testRide' && reach(walk.sweetSpot.at))
  if (sweetFound && !walk.sweetSpot.found) events.push({ kind: 'walkFound', what: 'sweetSpot' })
  let defect = walk.defect
  if (defect && !defect.found && reach(defect.at)) {
    defect = { ...defect, found: true }
    events.push({ kind: 'walkFound', what: 'defect' })
  }
  const next: PenWalk = {
    ...walk,
    tick: tickOf(walk.tick + 1),
    player: { ...p, at, yaw, pitch, stance, sprintLeft, walkedMetres: p.walkedMetres + distance(p.at, at) },
    sweetSpot: { ...walk.sweetSpot, found: sweetFound },
    defect,
  }
  const done = walk.purpose !== 'testRide' && input.use && sweetFound && distance(at, walk.gate) <= PLAYER.useRangeMetres
  if (done) events.push({ kind: 'walkEnded', pen: walk.pen })
  return { walk: next, events, done }
}

/**
 * The input that walks straight to the sweet spot, then back to the gate and holds use there: what
 * the legal-input lists offer during a pen walk, so a scripted or random player always finishes it.
 */
export function penWalkAutopilot(walk: PenWalk): FirstPersonInput {
  const goal = walk.sweetSpot.found || walk.purpose === 'testRide' ? walk.gate : walk.sweetSpot.at
  const d = sub(goal, walk.player.at)
  const far = Math.hypot(d.x, d.z) > PEN_WALK.findRadius / 2
  return {
    moveX: 0,
    moveZ: far && walk.purpose !== 'testRide' ? 1 : 0,
    yawDelta: yawTowards(walk.player.at, goal) - walk.player.yaw,
    pitchDelta: -walk.player.pitch,
    sprint: false,
    crouch: false,
    use: walk.sweetSpot.found,
    fire: false,
    flare: false,
    choose: null,
  }
}

/**
 * r44, R2, R26: what the game says before a risky act, naming the member who pays: in the warning's
 * own sentence where it has a place for one, otherwise in the act's `names` sentence after it. The
 * texts are data/risk.ts's, as written.
 */
export function riskWarning(park: ParkState, kind: keyof typeof RISK, member: MemberId): string {
  const name = park.detail.find((m) => m.id === member)?.name ?? ''
  const { warning, names } = RISK[kind]
  return [warning, names].filter((s) => s !== null).join(' ').replaceAll('{member}', name)
}

/**
 * r5, r44, R26: the warning shown while a pen walk starts: the demo walk's, or the inspection's and
 * the test ride's naming its member. An inspection or a ride is recorded as a risky act as its walk
 * starts, so the walk's member is the last act's.
 */
export function penWalkWarning(park: ParkState, risk: RiskRecord, walk: Pick<PenWalk, 'purpose'>): string {
  const act = risk.acts.at(-1)
  if (walk.purpose === 'demo' || act?.kind !== walk.purpose) return DEMO_WALK_WARNING
  return riskWarning(park, walk.purpose, act.member)
}
