/**
 * Round fifteen (05 sections 2 and 7.6 to 7.7, the sockets): the night's jobs as the screen draws them, each with its
 * place's shape, and the sockets on the shelter's door. Look round seventeen (gameplay's 05 step 5): a job is a relay
 * the way out needs (doorRelaysOf), the door opens at K of them (the rules' socketsOf), the jobs pulled come first in
 * the order pulled (`BreachState.pulls`), and the packs in a job's earshot are the rules' (power.ts packsInEarshot).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { JobLight, JobsView, PlaceShape, Vec3 } from '../../contract/view.ts'
import { JOB_LIGHT, JOB_PLACE, LEVER, SHELTER_SOCKETS, WAY_LIGHT } from '../data/look.ts'
import { clearLine } from '../breach/way.ts'
import { levelNav } from '../../level/geometry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { cellX, cellY } from '../ids.ts'
import { doorOpen, doorRelaysOf, packsInEarshot, socketsOf, stationState } from '../breach/power.ts'
import { leadOf } from '../breach/lead.ts'

/**
 * The shape a relay's place is drawn with: the animal's outline at its pen; else the station's sign or the lab's flask
 * where one stands within JOB_PLACE.nearCells of the box; else the lever itself (today's relays stand at no yard).
 */
export function jobShapeOf(level: BreachLevel, relay: RelayId): PlaceShape {
  const r = level.relays.find((x) => x.id === relay)
  if (!r) return 'lever'
  const animal = r.pen === null ? undefined : level.animals.find((a) => a.pen === r.pen)
  if (animal) return animal.species
  const m = level.cellWorldMetres
  const near = (cell: SiteCell) => Math.hypot(cellX(cell) + 0.5 - r.box.x / m, cellY(cell) + 0.5 - r.box.z / m) <= JOB_PLACE.nearCells
  if (level.stations.some((s) => near(s.cell))) return 'station'
  if (near(level.lab)) return 'lab'
  return 'lever'
}

/**
 * Round sixteen (the kit's night core, "Door and corner"): the shelter's variant for its sockets, the kit's socketVariant:
 * K slots, each job pulled filling the next with its shape's number (SHELTER_SOCKETS.shapes, from 1), then 0 for each
 * still needed, written in base `base` after a leading 1, plus `bias` (with a lever or compy pulled, `extra`'s numbers,
 * `extraBase` and `extraBias`, as the kit's). Jobs are in pull order (jobsOf). Null when a pulled job's shape is not one
 * the kit draws, or K is outside its one to six.
 */
export function shelterVariant(jobs: JobsView): number | null {
  const S = SHELTER_SOCKETS
  const shapes: readonly string[] = [...S.shapes, ...S.extra]
  const pulled = jobs.jobs.filter((j) => j.done).map((j) => j.shape as string)
  const extra = pulled.some((shape) => (S.extra as readonly string[]).includes(shape))
  const done = pulled.map((shape) => shapes.indexOf(shape) + 1)
  if (jobs.sockets < 1 || jobs.sockets > S.most || done.includes(0) || done.length > jobs.sockets) return null
  const slots = [...done, ...Array<number>(jobs.sockets - done.length).fill(0)]
  return (extra ? S.extraBias : S.bias) + slots.reduce((v, s) => v * (extra ? S.extraBase : S.base) + s, 1)
}

/**
 * The door's K sockets and the night's M jobs, each pulled or not: those pulled first in the order pulled (the rules'
 * `pulls`; one on without a pull, as a test or tool sets it, after them in the board's order), then the rest.
 */
export function jobsOf(act: BreachAct): JobsView {
  const { breach: b, level } = act
  const ids = doorRelaysOf(level)
  const pulled = (b.pulls ?? []).map((p) => p.job).filter((id) => ids.includes(id) && b.relaysOn[id] === true)
  const order = [...pulled, ...ids.filter((id) => b.relaysOn[id] === true && !pulled.includes(id)), ...ids.filter((id) => b.relaysOn[id] !== true)]
  return { sockets: socketsOf(level), jobs: order.map((id) => ({ shape: jobShapeOf(level, id), done: b.relaysOn[id] ?? false })) }
}

/**
 * The red lenses a job's lever shows (05 rule 6, "The box shows a red lamp for each pack in earshot"), at most LEVER's:
 * before it is pulled, the packs in its earshot now (the rules' count, none for the first job); once pulled, the packs
 * its horn called (`pulls`), so a thrown lever keeps its lenses.
 */
export function leverLenses(b: Pick<BreachState, 'actors' | 'attention' | 'relaysOn' | 'pulls'>, relay: LevelRelay): number {
  const pull = b.relaysOn[relay.id] ? b.pulls?.find((p) => p.job === relay.id) : undefined
  const packs = pull ? pull.packs : b.relaysOn[relay.id] ? 0 : packsInEarshot(b, relay).length
  return Math.min(LEVER.lenses, packs)
}

/**
 * The big one's call as a picture (05 section 7.8, "its call comes ... and the nearest station lights on the map", the
 * horror judge's reading of draft A): while it has called and until its strike is over (today's headline, phase
 * 'called' or 'striking'), the lit station nearest you, where nothing attacks; null otherwise, or with none lit.
 * When the rules' big one lands, the phase it is coming in replaces the headline's.
 */
export function calledRefugeOf(act: BreachAct): SiteCell | null {
  const { breach: b, level } = act
  if (b.headline.phase !== 'called' && b.headline.phase !== 'striking') return null
  const m = level.cellWorldMetres
  const lit = level.stations.filter((s) => stationState(level, b.relaysOn, s.cell) === 'staffed')
  const away = (cell: SiteCell) => Math.hypot((cellX(cell) + 0.5) * m - b.player.at.x, (cellY(cell) + 0.5) * m - b.player.at.z)
  return lit.reduce<SiteCell | null>((best, s) => (best === null || away(s.cell) < away(best) ? s.cell : best), null)
}

/**
 * Look round twenty-four (R157 (1): "Each job not yet done stands under a light of its own ...; the next one in the night's
 * order is the one that pulses"): each job's light, at its lever. The next is the rules' lead while it is a job; while
 * the lead is a rack, the job the night's order names next (the rules' nextJob: round from the one after the last
 * pulled, the first not on). Once the shelter's door is open the jobs left are not needed and their lights go out; a
 * pulled job's light is amber, as its socket.
 */
export function jobLightsOf(act: BreachAct): readonly JobLight[] {
  const { breach: b, level } = act
  const order = doorRelaysOf(level)
  if (order.length === 0) return []
  const open = doorOpen(level, b.relaysOn)
  const lead = open ? null : leadOf(level, b)
  const last = b.pulls?.[b.pulls.length - 1]?.job
  const from = last === undefined ? 0 : order.indexOf(last) + 1
  const inOrder = order.map((_, i) => order[(from + i) % order.length]!).find((id) => b.relaysOn[id] !== true)
  const next = open ? undefined : lead?.kind === 'job' && lead.job !== undefined ? lead.job : inOrder
  const lights = order.flatMap((id): JobLight[] => {
    const r = level.relays.find((x) => x.id === id)
    if (!r) return []
    const state: JobLight['state'] = b.relaysOn[id] === true ? 'done' : open ? 'off' : id === next ? 'next' : 'todo'
    return [{ at: { x: r.box.x, z: r.box.z }, state, ...(inPlainSight(level, b.player.at, r.box) ? { near: true as const } : {}) }]
  })
  return open ? [...lights, { at: wayLightAt(level), state: 'way' }] : lights
}

/**
 * Look round twenty-seven, step 2 (look r26's frame compact-1-fault-30: the relay's own bolt and its light's, two alike in
 * one frame): a job stands in plain sight within JOB_LIGHT.nearMetres, a straight walk from `eye` to a step short of its
 * box (the rules' nav), so its own sign is its mark.
 */
function inPlainSight(level: BreachLevel, eye: { x: number; z: number }, box: { x: number; z: number }): boolean {
  const d = Math.hypot(box.x - eye.x, box.z - eye.z)
  if (d > JOB_LIGHT.nearMetres) return false
  if (d < 1.5) return true
  const short = { x: box.x + ((eye.x - box.x) / d) * 1.5, z: box.z + ((eye.z - box.z) / d) * 1.5 }
  return clearLine(levelNav(level), eye, short)
}

/**
 * Look round twenty-seven (WAY_LIGHT): where the way out's light stands, WAY_LIGHT.out metres in front of the middle of the
 * shelter's wall that its open side (the step its walls leave open) faces: over the door, where the stair starts.
 */
export function wayLightAt(level: BreachLevel): { x: number; z: number } {
  const m = level.cellWorldMetres
  const sp = { x: (cellX(level.strongpoint) + 0.5) * m, z: (cellY(level.strongpoint) + 0.5) * m }
  const step = { x: (cellX(level.strongpointStep) + 0.5) * m, z: (cellY(level.strongpointStep) + 0.5) * m }
  const out = { x: Math.sign(step.x - sp.x), z: Math.sign(step.z - sp.z) }
  const reach = (assetSpec('building.strongpoint').size[0] as number) / 2 + WAY_LIGHT.out
  return { x: sp.x + out.x * reach, z: sp.z + out.z * reach }
}
