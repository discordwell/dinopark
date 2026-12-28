/**
 * An animal that has its own day (src/game/running/life.ts) as the plan draws it, in the zoo and on the island; and the
 * window onto it in its card: the same scene once more, close to it, through a lens of its own.
 */
import type { OrthographicCamera } from 'three'
import { penDisplay } from '../../assets/looks/brochure/index.ts'
import { WALKS_AT } from '../../assets/looks/brochure/day-pen.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, PenPlan } from '../../contract/view.ts'
import { SCREEN_UP, applyIso, stepFor, type IsoView } from '../../gfx/rigs/iso.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { AnimalPose } from './roam.ts'

/** An animal as last drawn: where, and how long and tall. */
export interface Body { readonly x: number; readonly z: number; readonly long: number; readonly tall: number }

/** It where its day has it, at the size the plan draws at `half` metres of half height. `walked`: the metres it has gone; it is then as large as life, looks the way it goes, and takes its steps by them (R429). */
export function livedAt(e: EntityView, pen: PenPlan, lived: AnimalPose, half: number, time: number, walked?: number): { readonly entity: EntityView; readonly body: Body } {
  const size = assetSpec(e.asset).size, goes = lived.clip === 'walk' || lived.clip === 'run'
  if (walked !== undefined) return {
    entity: { ...e, at: { x: lived.x, y: e.at.y + (lived.y ?? 0), z: lived.z }, facing: lived.facing, clip: lived.clip, clipTime: lived.time ?? (goes ? walked / (WALKS_AT[pen.species] * e.scale) : time) },
    body: { x: lived.x, z: lived.z, long: size[2], tall: size[1] },
  }
  const wide = lived.y ? { x: pen.x - pen.span, z: pen.z - pen.span, span: pen.span * 3 } : pen, d = penDisplay(pen.species, wide, lived, half, lived.held, e.scale), scale = e.scale * d.scale
  return {
    entity: { ...e, scale, variant: d.variant, at: { x: lived.x, y: e.at.y + (lived.y ?? 0), z: lived.z }, facing: d.facing, clip: lived.clip, clipTime: lived.time ?? (goes ? time * d.walkRate : time) },
    // As long and tall as its kind is there: in its card's window a big one fills more of it than a small one.
    body: { x: lived.x, z: lived.z, long: size[2] * d.scale, tall: size[1] * d.scale },
  }
}

/** Between how the plan draws one and how large it is, `k` of the way to the second: while the view goes down to a man's eyes or up from them (R444). */
export function between(plan: ReturnType<typeof livedAt>, life: ReturnType<typeof livedAt>, k: number): ReturnType<typeof livedAt> {
  const mix = (a: number, b: number): number => a + (b - a) * k, p = plan.entity, l = life.entity, turn = l.facing - p.facing
  return {
    entity: { ...(k < 0.5 ? p : l), scale: mix(p.scale, l.scale), facing: p.facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * k },
    body: { ...life.body, long: mix(plan.body.long, life.body.long), tall: mix(plan.body.tall, life.body.tall) },
  }
}

/** The view that shows an animal whole with some of its pen about it, `room` times the least. */
export const viewOfBody = (a: Body, room: number): IsoView => ({
  // Its middle and not its feet in the middle.
  target: { x: a.x + SCREEN_UP.x * a.tall * 0.4, z: a.z + SCREEN_UP.z * a.tall * 0.4 },
  step: stepFor((a.long * 0.27 + a.tall * 0.32) * room),
})

/** A place in the air, `y` metres up, and how much round it is shown (half the height, in metres): a cabin on its cable. */
export interface InAir { readonly x: number; readonly y: number; readonly z: number; readonly half: number }
/** From the ground up the view's own slope: what one metre of height is along SCREEN_UP. */
const RISE = Math.sqrt(3)
const viewInAir = (a: InAir): IsoView => ({ target: { x: a.x + SCREEN_UP.x * a.y * RISE, z: a.z + SCREEN_UP.z * a.y * RISE }, step: stepFor(a.half) })

/** Draws the stage's scene once more into `box` of the page, close to an animal or to a place in the air. */
export function drawWindow(stage: Stage, lens: OrthographicCamera, a: Body | InAir, box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }): void {
  const { renderer } = stage
  const full = renderer.domElement.getBoundingClientRect(), aspect = box.width / box.height
  applyIso(lens, 'half' in a ? viewInAir(a) : viewOfBody(a, Math.max(1, 1.6 / aspect)), aspect)
  const x = box.left - full.left, y = full.bottom - box.top - box.height
  renderer.setViewport(x, y, box.width, box.height)
  renderer.setScissor(x, y, box.width, box.height)
  renderer.setScissorTest(true)
  renderer.render(stage.scene, lens)
  renderer.setScissorTest(false)
  renderer.setViewport(0, 0, full.width, full.height)
}
