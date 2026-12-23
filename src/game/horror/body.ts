/**
 * The night's bodies: a two-legged animal cut low and long, one skin over nine bones from the nape to the tail's end, with
 * its legs and folded arms as parts of their own and its skull set on it (skull.ts). Lengths are metres in the animal's own frame at scale 1, its
 * hips over the origin, its front +Z, as the day's rigs stand (their boxes: src/contract/asset-names.ts).
 *
 * Nothing here is a pose; pose.ts places the bones each frame.
 */
import * as T from 'three'
import type { Look as Traits } from '../../core/data/genes.ts'
import { filled, grow, liesOf, type Own } from './own.ts'
import { PART } from '../../assets/looks/brochure/bodies/markings.ts'

/**
 * How each doing holds the body, over its own hip height: `h` hips, `pitch` the back (nose down), `up` and `ahead` the skull's
 * hinge from where the body was cut, `lean` the hips' shift ahead. `still`: no breath, no sway.
 */
export interface Hold { readonly h: number; readonly pitch: number; readonly up: number; readonly ahead: number; readonly lean: number; readonly gape: number; readonly still: number; readonly arm: number; readonly tail: number }
export type HoldName = 'ease' | 'walk' | 'look' | 'warn' | 'coil' | 'run' | 'spring' | 'feed' | 'track' | 'scent' | 'stare' | 'guard' | 'call'

/** The bones, in the order the skin counts them. */
export const BONE = { tail4: 0, tail3: 1, tail2: 2, tail1: 3, pelvis: 4, chest: 5, neck1: 6, neck2: 7, head: 8, thighL: 9, shinL: 10, metaL: 11, toesL: 12, thighR: 13, shinR: 14, metaR: 15, toesR: 16, upperL: 17, foreL: 18, upperR: 19, foreR: 20 } as const
export const BONES = 21
/** The bones along the back, tail to skull: the skin bends between them. */
export const SPINE = [BONE.tail4, BONE.tail3, BONE.tail2, BONE.tail1, BONE.pelvis, BONE.chest, BONE.neck1, BONE.neck2, BONE.head] as const

/** A cross section of the body: how far along (z), how high over the hip (y), half its width, half its height. */
export type Ring = readonly [z: number, y: number, w: number, h: number]
export type Tone = readonly [number, number, number]
/** The corners of a cross section, from the top round by +X: shares of half its width and half its height. */
export type Section = readonly (readonly [number, number])[]

export interface Build {
  /** How much larger it is drawn than the day's animal: held this low, one of the day's size would look up at you. */
  readonly grow: number
  /** Hip height standing at ease, and half the gap between the hips. */
  readonly hip: number
  readonly hipX: number
  readonly leg: { readonly thigh: number; readonly shin: number; readonly meta: number; readonly toes: number; readonly thick: number }
  /** Tail's end to nape. */
  readonly spine: readonly Ring[]
  /** Which ring each spine bone sits at (SPINE's order; may fall between two). */
  readonly at: readonly number[]
  /** Where the skull hinges on the nape; how the cut skull (skull.ts) is stretched and set on it, none for one whose head is in its skin (`mark.cut`); its eyes from that hinge. */
  readonly hinge: readonly [y: number, z: number]
  readonly skull?: { readonly scale: readonly [number, number, number]; readonly at: readonly [number, number, number] }
  readonly eye: readonly [x: number, y: number, z: number, r: number]
  /** The shoulder and the two lengths of the arm; none for one whose arms are lost in its breast. */
  readonly arm: { readonly at: readonly [x: number, y: number, z: number]; readonly upper: number; readonly fore: number; readonly thick: number; readonly claw: number } | null
  readonly coat: { readonly back: Tone; readonly flank: Tone; readonly belly: Tone }
  /** What the kind is known by in a light, drawn over the body. */
  /** How it holds itself where that is not a hunter's way (pose.ts HOLDS). */
  readonly holds?: Readonly<Partial<Record<HoldName, Hold>>>
  /** Nothing it eats is you: it feeds as it stands about, watches you come, and its eyes give your light nothing back. */
  readonly gentle?: true
  readonly mark: { readonly ink: number; readonly cut: (c: Cutter, b: Build, look?: Traits) => void }
}

/** The `mark` of what is horn and not hide: a player's coat is not painted over it (hide.ts). */
export const BARE = -1

/** A night body measured against its kind's day body (markings.ts SPANS): its trunk's half-width, and how far along, in half-widths, a ring of its back and a place on its head are. `limb`: metres of leg to one. */
export interface Lies { readonly unit: number; readonly limb: number; readonly ring: (i: number) => number; readonly head: (z: number) => number }

/** Collects the skin's triangles. `bones`: up to four of (bone, share). */
export class Cutter {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly flesh: number[] = []
  readonly mark: number[] = []
  readonly skinIndex: number[] = []
  readonly skinWeight: number[] = []
  readonly index: number[] = []
  /** Where each corner lies on its own hide with its spine pulled straight, and which part of it this is (brochure/bodies/markings.ts, PART). */
  readonly pelt: number[] = []
  part: number = PART.bare
  /** How the kind is measured for that; none for one nobody breeds. */
  lies: Lies | null = null
  tone: Tone = [0.1, 0.1, 0.1]
  wet = 1
  marked = 0
  /** Says where a corner cut already lies on the hide: across and up from its middle line in its own metres, and how far along, in half-widths. */
  lay(id: number, x: number, y: number, along: number): void {
    const unit = this.lies?.unit ?? 1
    this.pelt[4 * id] = x / unit
    this.pelt[4 * id + 1] = y / unit
    this.pelt[4 * id + 2] = along
  }
  /** Cuts something that is `part` of it. */
  as<R>(part: number, cut: () => R): R {
    const was = this.part
    this.part = part
    const done = cut()
    this.part = was
    return done
  }
  vertex(p: readonly [number, number, number], bones: readonly (readonly [number, number])[], tone: Tone = this.tone, marked = this.marked): number {
    this.position.push(...p)
    this.normal.push(0, 1, 0)
    this.flesh.push(...tone, this.wet)
    this.mark.push(marked)
    this.pelt.push(0, 0, 0, this.part)
    for (let i = 0; i < 4; i++) {
      this.skinIndex.push(bones[i]?.[0] ?? 0)
      this.skinWeight.push(bones[i]?.[1] ?? 0)
    }
    return this.position.length / 3 - 1
  }
  tri(a: number, b: number, c: number): void {
    this.index.push(a, b, c)
  }
  /** A tube through rings, closed at both ends: `ring(i, j)` is corner j of ring i, turning from +Y toward +X as seen from +Z. */
  tube(rings: number, corners: number, ring: (i: number, j: number) => number): void {
    for (let i = 1; i < rings; i++)
      for (let j = 0; j < corners; j++) {
        const k = (j + 1) % corners
        const [a, b, c, d] = [ring(i - 1, j), ring(i - 1, k), ring(i, k), ring(i, j)]
        this.tri(a, d, b)
        this.tri(b, d, c)
      }
    for (let j = 1; j < corners - 1; j++) {
      this.tri(ring(0, 0), ring(0, j), ring(0, j + 1))
      this.tri(ring(rings - 1, 0), ring(rings - 1, j + 1), ring(rings - 1, j))
    }
  }
  /** A limb's length in one bone's own frame, from its joint down -Y: rings of (down, forward, half width, half depth). */
  limb(bone: number, rings: readonly (readonly [down: number, forward: number, w: number, d: number])[], x = 0, corners = 6, tones?: readonly Tone[]): void {
    const ids = rings.map(([down, forward, w, d], i) =>
      Array.from({ length: corners }, (_, j) => {
        const a = (j / corners) * Math.PI * 2
        const id = this.vertex([x + w * Math.sin(a), -down, forward + d * Math.cos(a)], [[bone, 1]], tones?.[i])
        // To a marking a leg is a thin tail: its bars close round it.
        if (this.lies) this.lay(id, 0.3 * this.lies.unit * Math.sin(a), 0.3 * this.lies.unit * Math.cos(a), -down / this.lies.limb)
        return id
      }))
    // Down -Y the corners turn the other way about.
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < corners; j++) {
        const k = (j + 1) % corners
        const [a, b, c, d] = [ids[i - 1]![j]!, ids[i - 1]![k]!, ids[i]![k]!, ids[i]![j]!]
        this.tri(a, d, b)
        this.tri(b, d, c)
      }
    for (let j = 1; j < corners - 1; j++) {
      this.tri(ids[0]![0]!, ids[0]![j]!, ids[0]![j + 1]!)
      const last = ids[rings.length - 1]!
      this.tri(last[0]!, last[j + 1]!, last[j]!)
    }
  }
  /** A thin blade from a root to a tip, two faces: a quill, a claw, a tooth. */
  blade(bones: readonly (readonly [number, number])[], root: readonly [number, number, number], tip: readonly [number, number, number], half: readonly [number, number, number], tone?: Tone, tipMark = this.marked): void {
    const a = this.vertex([root[0] - half[0], root[1] - half[1], root[2] - half[2]], bones, tone)
    const b = this.vertex([root[0] + half[0], root[1] + half[1], root[2] + half[2]], bones, tone)
    const t = this.vertex([...tip], bones, tone, tipMark)
    this.tri(a, b, t)
    this.tri(b, a, t)
  }
  /** A closed form lying along +Z through `rings`, its corners by `section`: a head, a snout, a beak. */
  form(rings: readonly Ring[], bones: readonly (readonly [number, number])[], tone: (i: number, j: number) => Tone, section: Section = SECTION): void {
    const rows = this.as(PART.head, () => rings.map(([z, y, w, h], i) => section.map(([sx, sy], j) => {
      const id = this.vertex([w * sx, y + h * sy, z], bones, tone(i, j))
      if (this.lies) this.lay(id, w * sx, h * sy, this.lies.head(z))
      return id
    })))
    this.tube(rows.length, section.length, (i, j) => rows[i]![j]!)
  }
  /** A round thing that tapers along a line of points (x, y, z, half its thickness): a horn, a spike, a stalk. */
  horn(points: readonly (readonly [x: number, y: number, z: number, r: number])[], bones: readonly (readonly [number, number])[], tone: (i: number) => Tone, corners = 5, marked = BARE): void {
    const rows = points.map(([x, y, z, r], i) => {
      const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!]
      const way = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      const across = new T.Vector3(0, 1, 0).cross(way)
      if (across.lengthSq() < 1e-4) across.set(1, 0, 0)
      across.normalize()
      const up = way.clone().cross(across)
      return Array.from({ length: corners }, (_, j) => {
        const t = (j / corners) * Math.PI * 2
        const p = new T.Vector3(x, y, z).addScaledVector(up, r * Math.cos(t)).addScaledVector(across, r * Math.sin(t))
        return this.vertex([p.x, p.y, p.z], bones, tone(i), marked)
      })
    })
    this.tube(rows.length, corners, (i, j) => rows[i]![j]!)
  }
  /** Both faces of a flat piece. */
  sheet(a: number, b: number, c: number): void {
    this.tri(a, b, c)
    this.tri(b, a, c)
  }
  geometry(): T.BufferGeometry {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('flesh', new T.Float32BufferAttribute(this.flesh, 4))
    g.setAttribute('mark', new T.Float32BufferAttribute(this.mark, 1))
    g.setAttribute('pelt', new T.Float32BufferAttribute(this.pelt, 4))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.skinIndex, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.skinWeight, 4))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

/** An eye: a dark wet bead in a dark ring, on both sides. It gives back a lamp and nothing more. */
export function bead(c: Cutter, head: number, [x, y, z]: readonly [number, number, number], r: number): void {
  for (const s of [1, -1]) {
    const b = [[head, 1]] as const
    const ring = Array.from({ length: 6 }, (_, i) => {
      const t = (i / 6) * Math.PI * 2
      return c.vertex([s * (x - 0.1 * r), y + 1.5 * r * Math.cos(t), z + 1.9 * r * Math.sin(t)], b, [0.05, 0.05, 0.05], BARE)
    })
    const wet = c.wet
    c.wet = 2.4
    const bead = Array.from({ length: 6 }, (_, i) => {
      const t = (i / 6) * Math.PI * 2
      return c.vertex([s * (x + 0.35 * r), y + 0.8 * r * Math.cos(t), z + 0.95 * r * Math.sin(t)], b, [0.035, 0.028, 0.02], BARE)
    })
    const tip = c.vertex([s * (x + 0.75 * r), y + 0.1 * r, z + 0.1 * r], b, [0.06, 0.05, 0.035], BARE)
    c.wet = wet
    for (let i = 0; i < 6; i++) {
      const k = (i + 1) % 6
      c.sheet(ring[i]!, ring[k]!, bead[i]!)
      c.sheet(ring[k]!, bead[k]!, bead[i]!)
      c.sheet(bead[i]!, bead[k]!, tip)
    }
  }
}

/** The body's cross section, eight corners: a sharp back, a full flank, a keel. */
const SECTION: Section = [[0, 1], [0.6, 0.74], [1, 0.08], [0.72, -0.66], [0, -1], [-0.72, -0.66], [-1, 0.08], [-0.6, 0.74]]

const mix = (a: number, b: number, k: number): number => a + (b - a) * k
export const ringAt = (rings: readonly Ring[], at: number): Ring => {
  const i = Math.min(rings.length - 2, Math.max(0, Math.floor(at)))
  const [a, b, k] = [rings[i]!, rings[i + 1]!, at - i]
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]
}

export interface Body<B = Build> {
  readonly build: B
  readonly geometry: T.BufferGeometry
  /** Each bone's place as the skin was cut (bone frames are unturned): the inverse binds. */
  readonly bind: readonly T.Vector3[]
}

/** The bones a place by the `i`th ring (may fall between two) of a back moves with; `at`: the ring each of `bones` sits at. */
export function sharesAt(at: readonly number[], bones: readonly number[], i: number): (readonly [number, number])[] {
  if (i <= at[0]!) return [[bones[0]!, 1]]
  for (let k = 1; k < at.length; k++) {
    if (i > at[k]!) continue
    const t = (i - at[k - 1]!) / (at[k]! - at[k - 1]!)
    const s = t * t * (3 - 2 * t)
    return [[bones[k - 1]!, 1 - s], [bones[k]!, s]]
  }
  return [[bones[at.length - 1]!, 1]]
}

/** The skin along the back: one tube through `spine`, tail's end to nape, each ring shared between the two of `bones` it lies between (`at`: the ring each sits at). */
export function skinSpine(c: Cutter, spine: readonly Ring[], at: readonly number[], bones: readonly number[], section: Section, tone: (i: number, j: number) => Tone): void {
  const slope = (i: number): [number, number] => {
    const a = spine[Math.max(0, i - 1)]!
    const b = spine[Math.min(spine.length - 1, i + 1)]!
    const [dz, dy] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dz, dy) || 1
    return [dy / l, dz / l]
  }
  const shares = (i: number) => sharesAt(at, bones, i)
  const rows = spine.map(([z, y, w, h], i) => {
    const [up, along] = slope(i)
    return c.as(PART.body, () => section.map(([sx, sy], j) => {
      const id = c.vertex([w * sx, y + h * sy * along, z - h * sy * up], shares(i), tone(i, j))
      if (c.lies) c.lay(id, w * sx, h * sy, c.lies.ring(i))
      return id
    }))
  })
  c.tube(rows.length, section.length, (i, j) => rows[i]![j]!)
}

/** The kind's own body, or, with `own`, one animal's: `measured` lays its markings, and its build and crown are cut in (own.ts). */
export function cutBody(of: Build, own?: Own): Body {
  const c = new Cutter()
  const build = own ? filled(of, own.look, own.kind) : of
  if (own) c.lies = liesOf(own.kind, build, build.eye[2])
  const { coat } = build
  skinSpine(c, build.spine, build.at, SPINE, SECTION, (_, j) => (j === 0 || j === 1 || j === 7 ? coat.back : j === 2 || j === 6 ? coat.flank : coat.belly))

  c.part = PART.limb
  // The legs carry it: a deep haunch, a full calf, an ankle and foot thick enough to hold what is over them at ten paces and
  // 180 rows, three spread toes.
  const { thigh, shin, meta, toes, thick } = build.leg
  for (const [T_, S, M, F] of [[BONE.thighL, BONE.shinL, BONE.metaL, BONE.toesL], [BONE.thighR, BONE.shinR, BONE.metaR, BONE.toesR]] as const) {
    c.limb(T_, [[-0.26 * thigh, -0.05 * thick, 0.52 * thick, 1.05 * thick], [0.1 * thigh, -0.02 * thick, 0.68 * thick, 1.34 * thick], [0.52 * thigh, 0.05 * thick, 0.56 * thick, 1.0 * thick], [0.92 * thigh, 0.1 * thick, 0.38 * thick, 0.52 * thick], [1.06 * thigh, 0.02 * thick, 0.27 * thick, 0.36 * thick]], 0, 7, [coat.back, coat.flank, coat.flank, coat.back, coat.back])
    c.limb(S, [[-0.05 * shin, 0.02, 0.33 * thick, 0.42 * thick], [0.22 * shin, -0.14 * thick, 0.42 * thick, 0.62 * thick], [0.62 * shin, -0.04 * thick, 0.28 * thick, 0.36 * thick], [1.02 * shin, 0, 0.21 * thick, 0.28 * thick]], 0, 6, [coat.back, coat.flank, coat.back, coat.back])
    c.limb(M, [[-0.04 * meta, -0.02, 0.22 * thick, 0.29 * thick], [0.55 * meta, 0, 0.19 * thick, 0.21 * thick], [1.02 * meta, 0, 0.28 * thick, 0.2 * thick]], 0, 6, [coat.back, coat.back, coat.back])
    // The toes lie along +Z of their own bone.
    c.part = PART.foot
    for (const k of [-1, 0, 1]) {
      const splay = k * 0.42
      const l = toes * (k === 0 ? 1 : 0.8)
      const w = 0.13 * thick
      const p = (d: number, h: number, o: number): [number, number, number] => [k * w * 1.3 + Math.sin(splay) * d + o, h, Math.cos(splay) * d]
      const a = [c.vertex(p(-0.1 * l, 0.02, -w), [[F, 1]], coat.back), c.vertex(p(-0.1 * l, 0.02, w), [[F, 1]], coat.back), c.vertex(p(0, 0.27 * thick, 0), [[F, 1]], coat.back)]
      const b = [c.vertex(p(0.78 * l, 0, -w * 0.8), [[F, 1]], coat.back), c.vertex(p(0.78 * l, 0, w * 0.8), [[F, 1]], coat.back), c.vertex(p(0.74 * l, 0.15 * thick, 0), [[F, 1]], coat.back)]
      const claw = c.vertex(p(1.12 * l, 0.005, 0), [[F, 1]], [0.16, 0.14, 0.11])
      for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) {
        c.tri(a[i]!, a[j]!, b[j]!)
        c.tri(a[i]!, b[j]!, b[i]!)
        c.tri(b[i]!, b[j]!, claw)
      }
    }
    c.part = PART.limb
  }
  if (build.arm) {
    const { upper, fore, claw } = build.arm
    const t = build.arm.thick
    for (const [U, F, side] of [[BONE.upperL, BONE.foreL, 1], [BONE.upperR, BONE.foreR, -1]] as const) {
      c.limb(U, [[-0.2 * upper, 0, 0.8 * t, 1.25 * t], [0.45 * upper, 0, 0.72 * t, 0.95 * t], [1.04 * upper, 0, 0.46 * t, 0.55 * t]], 0, 5, [coat.flank, coat.flank, coat.back])
      c.limb(F, [[-0.05 * fore, 0, 0.5 * t, 0.6 * t], [0.6 * fore, 0, 0.38 * t, 0.45 * t], [1.02 * fore, 0, 0.3 * t, 0.42 * t]], 0, 5, [coat.back, coat.back, coat.back])
      for (const k of [-1, 0, 1])
        c.blade([[F, 1]], [side * -0.1 * t, -fore, k * 0.3 * t], [side * -0.5 * t, -fore - claw, k * 0.5 * t - claw * 0.35], [0, 0, 0.17 * t], [0.15, 0.13, 0.1])
    }
  }
  c.part = PART.bare
  build.mark.cut(c, build, own?.look)
  if (own) grow(c, own, build, SPINE, BONE.head)

  const bind = Array.from({ length: BONES }, () => new T.Vector3())
  SPINE.forEach((bone, i) => {
    const [z, y] = ringAt(build.spine, build.at[i]!)
    bind[bone]!.set(0, y, z)
  })
  bind[BONE.head]!.set(0, build.hinge[0], build.hinge[1])
  return { build, geometry: c.geometry(), bind }
}
