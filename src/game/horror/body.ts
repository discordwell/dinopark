/**
 * The night's bodies: a two-legged animal cut low and long, one skin over nine bones from the nape to the tail's end, with
 * its legs and folded arms as parts of their own and its skull set on it (skull.ts). Lengths are metres in the animal's own frame at scale 1, its
 * hips over the origin, its front +Z, as the day's rigs stand (their boxes: src/contract/asset-names.ts).
 *
 * Nothing here is a pose; pose.ts places the bones each frame.
 */
import * as T from 'three'

/** The bones, in the order the skin counts them. */
export const BONE = { tail4: 0, tail3: 1, tail2: 2, tail1: 3, pelvis: 4, chest: 5, neck1: 6, neck2: 7, head: 8, thighL: 9, shinL: 10, metaL: 11, toesL: 12, thighR: 13, shinR: 14, metaR: 15, toesR: 16, upperL: 17, foreL: 18, upperR: 19, foreR: 20 } as const
export const BONES = 21
/** The bones along the back, tail to skull: the skin bends between them. */
export const SPINE = [BONE.tail4, BONE.tail3, BONE.tail2, BONE.tail1, BONE.pelvis, BONE.chest, BONE.neck1, BONE.neck2, BONE.head] as const

/** A cross section of the body: how far along (z), how high over the hip (y), half its width, half its height. */
type Ring = readonly [z: number, y: number, w: number, h: number]
type Tone = readonly [number, number, number]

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
  /** Where the skull hinges on the nape; how the cut skull (skull.ts) is stretched and set on it; its eyes from that hinge. */
  readonly hinge: readonly [y: number, z: number]
  readonly skull: { readonly scale: readonly [number, number, number]; readonly at: readonly [number, number, number] }
  readonly eye: readonly [x: number, y: number, z: number, r: number]
  /** The shoulder and the two lengths of the arm; none for one whose arms are lost in its breast. */
  readonly arm: { readonly at: readonly [x: number, y: number, z: number]; readonly upper: number; readonly fore: number; readonly thick: number; readonly claw: number } | null
  readonly coat: { readonly back: Tone; readonly flank: Tone; readonly belly: Tone }
  /** What the kind is known by in a light, drawn over the body. */
  readonly mark: { readonly ink: number; readonly cut: (c: Cutter, b: Build) => void }
}

/** Collects the skin's triangles. `bones`: up to four of (bone, share). */
export class Cutter {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly flesh: number[] = []
  readonly mark: number[] = []
  readonly skinIndex: number[] = []
  readonly skinWeight: number[] = []
  readonly index: number[] = []
  tone: Tone = [0.1, 0.1, 0.1]
  wet = 1
  marked = 0
  vertex(p: readonly [number, number, number], bones: readonly (readonly [number, number])[], tone: Tone = this.tone, marked = this.marked): number {
    this.position.push(...p)
    this.normal.push(0, 1, 0)
    this.flesh.push(...tone, this.wet)
    this.mark.push(marked)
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
        return this.vertex([x + w * Math.sin(a), -down, forward + d * Math.cos(a)], [[bone, 1]], tones?.[i])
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
  geometry(): T.BufferGeometry {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('flesh', new T.Float32BufferAttribute(this.flesh, 4))
    g.setAttribute('mark', new T.Float32BufferAttribute(this.mark, 1))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.skinIndex, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.skinWeight, 4))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

/** The body's cross section, eight corners: a sharp back, a full flank, a keel. Share of half width, share of half height. */
const SECTION: readonly (readonly [number, number])[] = [[0, 1], [0.6, 0.74], [1, 0.08], [0.72, -0.66], [0, -1], [-0.72, -0.66], [-1, 0.08], [-0.6, 0.74]]

const mix = (a: number, b: number, k: number): number => a + (b - a) * k
export const ringAt = (rings: readonly Ring[], at: number): Ring => {
  const i = Math.min(rings.length - 2, Math.max(0, Math.floor(at)))
  const [a, b, k] = [rings[i]!, rings[i + 1]!, at - i]
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]
}

export interface Body {
  readonly build: Build
  readonly geometry: T.BufferGeometry
  /** Each bone's place as the skin was cut (bone frames are unturned): the inverse binds. */
  readonly bind: readonly T.Vector3[]
}

export function cutBody(build: Build): Body {
  const c = new Cutter()
  const { spine, at, coat } = build
  // The skin along the back: each ring shared between the two bones it lies between.
  const slope = (i: number): [number, number] => {
    const a = spine[Math.max(0, i - 1)]!
    const b = spine[Math.min(spine.length - 1, i + 1)]!
    const [dz, dy] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dz, dy) || 1
    return [dy / l, dz / l]
  }
  const shares = (i: number): (readonly [number, number])[] => {
    if (i <= at[0]!) return [[SPINE[0], 1]]
    for (let k = 1; k < at.length; k++) {
      if (i > at[k]!) continue
      const t = (i - at[k - 1]!) / (at[k]! - at[k - 1]!)
      const s = t * t * (3 - 2 * t)
      return [[SPINE[k - 1]!, 1 - s], [SPINE[k]!, s]]
    }
    return [[SPINE[at.length - 1]!, 1]]
  }
  const rows = spine.map(([z, y, w, h], i) => {
    const [up, along] = slope(i)
    return SECTION.map(([sx, sy], j) => {
      const tone = j === 0 || j === 1 || j === 7 ? coat.back : j === 2 || j === 6 ? coat.flank : coat.belly
      return c.vertex([w * sx, y + h * sy * along, z - h * sy * up], shares(i), tone)
    })
  })
  c.tube(rows.length, SECTION.length, (i, j) => rows[i]![j]!)

  // The legs carry it: a deep haunch, a full calf, an ankle and foot thick enough to hold what is over them at ten paces and
  // 180 rows, three spread toes.
  const { thigh, shin, meta, toes, thick } = build.leg
  for (const [T_, S, M, F] of [[BONE.thighL, BONE.shinL, BONE.metaL, BONE.toesL], [BONE.thighR, BONE.shinR, BONE.metaR, BONE.toesR]] as const) {
    c.limb(T_, [[-0.26 * thigh, -0.05 * thick, 0.52 * thick, 1.05 * thick], [0.1 * thigh, -0.02 * thick, 0.68 * thick, 1.34 * thick], [0.52 * thigh, 0.05 * thick, 0.56 * thick, 1.0 * thick], [0.92 * thigh, 0.1 * thick, 0.38 * thick, 0.52 * thick], [1.06 * thigh, 0.02 * thick, 0.27 * thick, 0.36 * thick]], 0, 7, [coat.back, coat.flank, coat.flank, coat.back, coat.back])
    c.limb(S, [[-0.05 * shin, 0.02, 0.33 * thick, 0.42 * thick], [0.22 * shin, -0.14 * thick, 0.42 * thick, 0.62 * thick], [0.62 * shin, -0.04 * thick, 0.28 * thick, 0.36 * thick], [1.02 * shin, 0, 0.21 * thick, 0.28 * thick]], 0, 6, [coat.back, coat.flank, coat.back, coat.back])
    c.limb(M, [[-0.04 * meta, -0.02, 0.22 * thick, 0.29 * thick], [0.55 * meta, 0, 0.19 * thick, 0.21 * thick], [1.02 * meta, 0, 0.28 * thick, 0.2 * thick]], 0, 6, [coat.back, coat.back, coat.back])
    // The toes lie along +Z of their own bone.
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
  build.mark.cut(c, build)

  const bind = Array.from({ length: BONES }, () => new T.Vector3())
  SPINE.forEach((bone, i) => {
    const [z, y] = ringAt(spine, at[i]!)
    bind[bone]!.set(0, y, z)
  })
  bind[BONE.head]!.set(0, build.hinge[0], build.hinge[1])
  return { build, geometry: c.geometry(), bind }
}
