/**
 * STAND-INS, lane/room 2026-12-20: grey pieces for prototype 1's zone room (src/contract/room.ts), built from plain boxes so
 * the room plays before Astra's art/rooms is accepted. Each is sized as the art piece it stands in for (the asset list's
 * `standin.room.*` lines), so the swap is a change of asset name in src/core/view/roomView.ts. Nothing outside this file
 * knows how they are built.
 *
 * Frames follow src/contract/asset-names.ts: metres, origin on the floor, front toward +Z. Spans lay one bay along +X.
 */
import * as T from 'three'
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetDef, AssetInstance } from '../../contract/assets.ts'
import { disposeTree } from '../kit/materials.ts'

const grey = (shade: number) => new T.MeshStandardMaterial({ color: new T.Color(shade, shade, shade), roughness: 0.95, metalness: 0, side: T.DoubleSide })
/** A surface that gives light: drawn unlit, at its colour. */
const light = (colour: number) => new T.MeshBasicMaterial({ color: colour, side: T.DoubleSide })

function box(parent: T.Object3D, material: T.Material, size: readonly [number, number, number], at: readonly [number, number, number]): T.Mesh {
  const m = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), material)
  m.position.set(at[0], at[1], at[2])
  parent.add(m)
  return m
}

/** A flat face of `w` by `d` metres at height `y`, facing up or down. */
function flat(parent: T.Object3D, material: T.Material, w: number, d: number, at: readonly [number, number, number]): T.Mesh {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), material)
  m.rotation.x = -Math.PI / 2
  m.position.set(at[0], at[1], at[2])
  parent.add(m)
  return m
}

/** An asset whose pose is a function of (clip, time) set by `pose`, and whose look is chosen by `variant`. */
function standIn(name: AssetName, build: (root: T.Group, variant: number) => ((clip: string, t: number) => void) | void): AssetDef {
  const spec = assetSpec(name)
  return {
    name,
    size: spec.size,
    make(variant = 0): AssetInstance {
      const root = new T.Group()
      root.name = name
      const pose = build(root, variant) ?? (() => {})
      const clips = [...spec.clips]
      pose(clips[0] ?? 'idle', 0)
      return { root, clips, setPose: (clip, t) => pose(clip, t), clipLength: () => 1, dispose: () => disposeTree(root) }
    },
  }
}

const clamp01 = (t: number): number => Math.max(0, Math.min(1, t))
/** The wheel's whole turn, radians: under one round, so every share of it stands at its own angle. */
const WHEEL_SWEEP = Math.PI * 1.75

// ---------------------------------------------------------------- above ground

/** A square rim in the pen's ground, its lid on a hinge at the back (-Z), a wheel on a post on the lid. */
const hatch = standIn('standin.room.hatch', (root) => {
  box(root, grey(0.42), [2.4, 0.25, 2.4], [0, 0.12, 0])
  const hinge = new T.Group()
  hinge.position.set(0, 0.25, -1)
  root.add(hinge)
  box(hinge, grey(0.55), [1.9, 0.12, 1.9], [0, 0.06, 1])
  box(hinge, grey(0.3), [0.12, 0.7, 0.12], [0, 0.45, 1])
  const wheel = new T.Mesh(new T.TorusGeometry(0.45, 0.06, 6, 16), grey(0.7))
  wheel.rotation.x = -Math.PI / 2
  wheel.position.set(0, 0.8, 1)
  const spokes = box(wheel, grey(0.7), [0.9, 0.06, 0.06], [0, 0, 0])
  box(spokes, grey(0.7), [0.06, 0.9, 0.06], [0, 0, 0])
  // One dark handle on the rim, and a sweep short of a full round, so a wheel let go at any share of its turn shows it:
  // four spokes turned two whole rounds looked the same at half a turn as at none (the step-mode walk, frames 241, 244).
  box(wheel, grey(0.15), [0.16, 0.16, 0.16], [0.45, 0, 0.08]).name = 'wheel-handle'
  hinge.add(wheel)
  return (clip, t) => {
    const turn = clip === 'turn' ? clamp01(t) : clip === 'open' ? 1 : 0
    wheel.rotation.z = turn * WHEEL_SWEEP
    // A hand's width: the lid's front up some 0.15 m.
    hinge.rotation.x = clip === 'open' ? -0.08 * clamp01(t) : 0
  }
})

/** Two posts 1.6 m apart with the gate between, a short run of fence either side to the span's ends. */
const wicket = standIn('standin.room.wicket', (root) => {
  const post = grey(0.35)
  box(root, post, [0.2, 2.6, 0.2], [-0.9, 1.3, 0])
  box(root, post, [0.2, 2.6, 0.2], [0.9, 1.3, 0])
  box(root, grey(0.45), [3, 2.2, 0.1], [-2.5, 1.1, 0])
  box(root, grey(0.45), [3, 2.2, 0.1], [2.5, 1.1, 0])
  const hinge = new T.Group()
  hinge.position.set(-0.8, 0, 0)
  root.add(hinge)
  box(hinge, grey(0.6), [1.6, 2, 0.08], [0.8, 1.1, 0])
  return (clip, t) => {
    hinge.rotation.set(0, 0, 0)
    if (clip === 'open') hinge.rotation.y = -1.3 * clamp01(t)
    // Forced outward (+Z) and hanging off its top hinge.
    if (clip === 'bent') hinge.rotation.set(0.25, -1.1, 0.35)
  }
})

/** A grey lattice mast with a white lamp at its top. */
const mast = standIn('standin.room.mast', (root, variant) => {
  box(root, grey(0.4), [0.5, 27, 0.5], [0, 13.5, 0])
  for (let y = 4; y < 27; y += 4) box(root, grey(0.4), [2.2, 0.15, 0.15], [0, y, 0])
  // home/rooms: variant 1, its lamp dark (the zone's all-clear not signalled), and the siren's horns under it.
  box(root, variant === 1 ? grey(0.25) : light(0xfff2d0), [1.2, 1, 1.2], [0, 27.5, 0])
})

// ---------------------------------------------------------------- below ground

/** The room's floor and ceiling, its ceiling's light panels; the walls are `standin.room.wall` bays round it. */
const floor = standIn('standin.room.floor', (root) => {
  flat(root, grey(0.5), 24, 20, [0, 0, 0])
  flat(root, grey(0.62), 24, 20, [0, 5, 0])
  for (const x of [-8, 0, 8]) for (const z of [-5, 5]) flat(root, light(0xf4f8ff), 3, 1, [x, 4.95, z])
})

const wall = standIn('standin.room.wall', (root) => {
  box(root, grey(0.58), [4, 5, 0.3], [0, 2.5, 0])
  box(root, grey(0.4), [4, 0.4, 0.32], [0, 0.2, 0])
})

/** One bay of tunnel: floor, ceiling and both walls, open at its ends; a light strip down its ceiling. */
const tunnel = standIn('standin.room.tunnel', (root) => {
  flat(root, grey(0.45), 4, 3.2, [0, 0, 0])
  flat(root, grey(0.55), 4, 3.2, [0, 3, 0])
  box(root, grey(0.52), [4, 3, 0.1], [0, 1.5, -1.6])
  box(root, grey(0.52), [4, 3, 0.1], [0, 1.5, 1.6])
  flat(root, light(0xeef2ff), 2, 0.3, [0, 2.97, 0])
})

const cap = standIn('standin.room.cap', (root) => {
  box(root, grey(0.5), [3.2, 3, 0.3], [0, 1.5, 0])
})

/** A tunnel's right-angle turn: walls across the way in (+X) and on the side it does not leave by. */
const corner = standIn('standin.room.corner', (root, variant) => {
  flat(root, grey(0.45), 3.2, 3.2, [0, 0, 0])
  flat(root, grey(0.55), 3.2, 3.2, [0, 3, 0])
  box(root, grey(0.52), [0.1, 3, 3.3], [1.6, 1.5, 0])
  box(root, grey(0.52), [3.3, 3, 0.1], [0, 1.5, variant === 1 ? 1.6 : -1.6])
})

const ladder = standIn('standin.room.ladder', (root) => {
  box(root, grey(0.3), [0.08, 5, 0.08], [-0.5, 2.5, 0])
  box(root, grey(0.3), [0.08, 5, 0.08], [0.5, 2.5, 0])
  for (let y = 0.3; y < 5; y += 0.35) box(root, grey(0.3), [1, 0.05, 0.05], [0, y, 0])
})

/** The panel, its lever (up, then pulled down) and its red alarm light, dead once thrown. */
const panel = standIn('standin.room.panel', (root) => {
  box(root, grey(0.35), [3, 3, 0.5], [0, 1.5, -0.45])
  const alarm = box(root, light(0xff2a1a), [0.6, 0.6, 0.3], [0, 3.4, -0.45])
  const off = grey(0.2)
  const lit = alarm.material
  const pivot = new T.Group()
  pivot.position.set(0, 1.6, -0.1)
  root.add(pivot)
  box(pivot, grey(0.75), [0.12, 0.9, 0.12], [0, 0.45, 0])
  box(pivot, grey(0.85), [0.5, 0.14, 0.14], [0, 0.9, 0])
  return (clip, t) => {
    const share = clip === 'hold' ? clamp01(t) : clip === 'dead' ? 1 : 0
    pivot.rotation.x = share * 2.4
    alarm.material = clip === 'dead' ? off : lit
  }
})

/** The underside of the hatch: grey night through glass, or (variant 1) a dark head over it, two eyes in it. */
const glass = standIn('standin.room.glass', (root, variant) => {
  flat(root, new T.MeshBasicMaterial({ color: 0x7890b0, side: T.DoubleSide }), 1.2, 1.2, [0, 0, 0])
  if (variant === 1) {
    flat(root, new T.MeshBasicMaterial({ color: 0x0b0b0b, side: T.DoubleSide }), 0.8, 0.6, [0, -0.01, 0])
    flat(root, light(0xffc040), 0.08, 0.05, [-0.15, -0.02, -0.1])
    flat(root, light(0xffc040), 0.08, 0.05, [0.15, -0.02, -0.1])
  }
})

export const assets: AssetDef[] = [hatch, wicket, mast, floor, wall, tunnel, corner, cap, ladder, panel, glass]
