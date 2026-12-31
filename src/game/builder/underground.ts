/**
 * What lies below the ground, as "Show tunnels" shows it (R465): the tunnels of a park, the ways up to its doors and arches, and who goes there, solid and at their true depth in a scene of their own that is
 * laid under the ordinary picture (gfx/below.ts). It is a view and no mode: whoever builds, clicks or sells does it as ever. While something that brings a tunnel is in the hand the view is there by itself,
 * with what would be dug in the hand's colour.
 */
import { Color, Group, MathUtils, Scene, type Object3D, type Vector3 } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { boreVariant, stairsVariant, type Dug, type Joins, type Quarter } from '../../assets/looks/brochure/staffway/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { joinMask } from '../../core/frontback/bridge.ts'
import { TURNS, doorOf, doorSquare, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { isBelow, mouthsOf, nextCell, stepsBelow } from '../../core/frontback/ways.ts'
import type { Below } from '../../gfx/below.ts'
import type { Stage } from '../../gfx/stage.ts'
import { createEntityLayer } from '../render/entities.ts'
import { doorEntity, fromBelow, gateOf, mouthEntity } from './staffway.ts'

/** What stands under the grass, and all else. */
export function apart(entities: readonly EntityView[]): { readonly above: EntityView[]; readonly below: EntityView[] } {
  const above: EntityView[] = [], below: EntityView[] = []
  for (const e of entities) (e.at.y < -1 ? below : above).push(e)
  return { above, below }
}

const some = new WeakMap<Int16Array, boolean>()
/** Whether there is a tunnel anywhere: before the first one nothing is said of them. */
export function hasTunnels({ below }: Pick<FbPark, 'below'>): boolean {
  if (!below) return false
  let is = some.get(below)
  if (is === undefined) some.set(below, (is = below.some((from) => from !== -2)))
  return is
}

/** What a click would dig with the thing in the hand: the ground before and after it, and what it is dug for by its number; -1: for nothing yet. */
export interface Digs { readonly from: FbPark; readonly after: FbPark; readonly of: number }

const NONE: ReadonlyMap<number, Dug> = new Map()
const kept = new WeakMap<FbPark, readonly EntityView[]>(), held = new WeakMap<FbPark, { readonly from: FbPark; readonly all: readonly EntityView[] }>()
/** Every tunnel of a park, with the ways up. `dug`: the squares that are not there yet. */
function laid(park: FbPark, dug: ReadonlyMap<number, Dug>): readonly EntityView[] {
  if (!park.below) return []
  const out: EntityView[] = [], on = (c: number): boolean => isBelow(park, c), doors = new Set(park.pens.flatMap((p) => (fromBelow(p) ? [doorSquare(p)] : []))), as = (c: number): Dug => dug.get(c) ?? 'there'
  for (let c = 0; c < park.kind.length; c++) {
    if (!on(c)) continue
    const mask = joinMask(c, on)
    let joins = mask, turn = 0
    while (![0, 1, 3, 5, 7, 15].includes(joins)) { joins = (joins >> 1) | ((joins & 1) << 3); turn++ }
    const variant = boreVariant(joins as Joins, (turn % 4) as Quarter, ((c * 7 + yOf(c) * 5) % 4) as Quarter, as(c), joins === 1 && doors.has(c))
    out.push({ key: `bore:${c}:${variant}`, asset: 'staff.bore', at: { x: (xOf(c) + 0.5) * M, y: 0, z: (yOf(c) + 0.5) * M }, facing: (-turn * Math.PI) / 2, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', variant })
  }
  /** The door or arch itself stands solid too, with the way down from it; one that is in the hand is drawn there. */
  const up = (e: EntityView, c: number): void => { if (as(c) === 'there') out.push({ ...e, key: `is:${e.key}` }); out.push({ ...e, key: `up:${e.key}:${as(c)}`, asset: 'staff.stairs', variant: stairsVariant(e.asset === 'staff.mouth' ? 'mouth' : 'door', e.variant ?? 0, as(c)) }) }
  for (const p of park.pens) if (fromBelow(p) && on(doorSquare(p))) up(doorEntity(`${p.id}`, TURNS[(TURNS.indexOf(p.turn) + 2) % 4]!, gateOf(p)), doorSquare(p))
  for (const b of park.buildings) { const door = b.kind === 'visitorCenter' ? -1 : doorOf(b); if (door >= 0 && on(door)) up(mouthEntity(b, door), door) }
  return out
}
/** The tunnels there are. */
export function tunnelsOf(park: FbPark): readonly EntityView[] {
  let out = kept.get(park)
  if (!out) kept.set(park, (out = laid(park, NONE)))
  return out
}
/** And as they would be after that click: what is dug for it in the hand's colour, and in another where it ends too far off for its keepers. */
export function tunnelsWith({ from: park, after, of }: Digs): readonly EntityView[] {
  const known = held.get(after)
  if (known?.from === park) return known.all
  const dug = new Map<number, Dug>(), fresh = (c: number): boolean => isBelow(after, c) && !isBelow(park, c), far = new Set<number>(), pen = after.pens.find((p) => p.id === of)
  if (pen && fromBelow(pen)) {
    // Its last square is the pen's own.
    const steps = stepsBelow(after, mouthsOf(after)), reach = FB_SPECIES[pen.species].reach + 1
    for (let c = doorSquare(pen); c >= 0; c = nextCell(steps, c, 0)) if (steps[c]! < 0 || steps[c]! > reach) far.add(c)
  }
  for (let c = 0; c < after.kind.length; c++) if (fresh(c)) dug.set(c, far.has(c) ? 'tooFar' : 'serves')
  const all = laid(after, dug)
  held.set(after, { from: park, all })
  return all
}

/**
 * Plain dark earth, where no tunnel is; how much of the picture that is; and how many times as bright the park over it is drawn. Of an evening the park is dark by itself: there it is made lighter under
 * the earth, for with more or lighter earth alone it was read no better (2026-12-30).
 */
const DAY = { earth: new Color('#33251f'), through: 0.5, lift: 1 } as const, EVENING = { earth: new Color('#4a3a33'), through: 0.38, lift: 1.75 } as const
/** Seconds the view takes to come and to go. */
const COMES = 0.25

export interface Seen {
  /** The tunnels of what is in view, and of what lies beside it: each with its corner in the scene's metres. */
  readonly tunnels: readonly { readonly id: string; readonly x: number; readonly z: number; readonly all: readonly EntityView[] }[]
  /** Who goes there, in what is in view. */
  readonly who: readonly EntityView[]
  /** What of the ordinary picture keeps its full strength: signs, numbers, and what is in the hand. */
  readonly full: readonly Object3D[]
}
export interface Underground {
  /** `seen`: what there is to see, asked for while the view is there at all; `on`: whether it is wanted. */
  frame(on: boolean, seconds: number, seen: () => Seen): void
  /** At once, and for somebody who has no such view: on his feet, by night, or in a picture he takes. */
  off(): void
  dispose(): void
}
export function createUnderground(stage: Pick<Stage, 'setBelow'>): Underground {
  const scene = new Scene(), who = createEntityLayer(scene), zones = new Map<string, { readonly root: Group; readonly layer: ReturnType<typeof createEntityLayer> }>()
  const below: Below = { scene, strength: 0, full: [], earth: DAY.earth.clone(), through: DAY.through, lift: DAY.lift }
  let t = 0
  const off = (): void => { if (t === 0 && below.strength === 0) return; t = 0; below.strength = 0; stage.setBelow(null) }
  return {
    frame(on, seconds, seen) {
      t = Math.min(1, Math.max(0, t + (on ? seconds : -seconds) / COMES))
      if (t === 0) return off()
      const { tunnels, who: goes, full } = seen(), there = new Set(tunnels.map((z) => z.id))
      for (const { id, x, z, all } of tunnels) {
        let at = zones.get(id)
        if (!at) { const root = new Group(); scene.add(root); zones.set(id, (at = { root, layer: createEntityLayer(root, { shareStill: true, instanced: new Set() }) })) }
        at.root.position.set(x, 0, z)
        at.layer.sync(all)
      }
      for (const [id, z] of zones) if (!there.has(id)) { z.layer.dispose(); z.root.removeFromParent(); zones.delete(id) }
      who.sync(goes)
      below.full = full
      below.strength = t * t * (3 - 2 * t)
      const late = 1 - MathUtils.smoothstep((lookStock('builder').stock.uniforms.wash!.value as Vector3).z, 0.62, 0.97)
      below.through = MathUtils.lerp(DAY.through, EVENING.through, late)
      below.lift = MathUtils.lerp(DAY.lift, EVENING.lift, late)
      below.earth.lerpColors(DAY.earth, EVENING.earth, late)
      stage.setBelow(below)
    },
    off,
    dispose() { off(); who.dispose(); for (const z of zones.values()) z.layer.dispose(); zones.clear() },
  }
}
