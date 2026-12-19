/**
 * R57, R79: every light of the night drawn by its kind, so a person can name it from one frame
 * (docs/art/looks/brochure.md, "Finding the way at night"): a walk lamp one white point, the fence
 * breathing red dashes near, a dead relay two red lights stacked with the upper blinking on its beacon,
 * a staffed station a lit window of two white panes, an empty one a short dim bar over its door from
 * near only. R126 (a), one lead (round eleven): a place that cannot be used draws nothing (markShowsAtNight),
 * and the one mark in the air is the lead's chevron. The kit's `signalPrint` says each mark's rectangles;
 * this draws them over the printed frame (print.ts `over`) at whole frame pixels, after the sight's blur,
 * each mark whole or not at all by the scene's depth at its lens (the 1.6 m pull). The reference is
 * Astra's proof renderer, src/lookspage/night/signs.ts. A light with no fifth field (spill) has no mark. */
import * as T from 'three'
import type { Light } from '../../assets/looks/brochure/index.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { rifleRound } from '../../assets/looks/brochure/brass.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { DOOR_LAMPS, FAR_LIGHTS, HAND_LAMP, LEAD_GROUND, LEAD_GROWS, LEAD_POINTER, LEAD_RACK, MARK_REACH, NIGHT_PRINT, ONE_LEAD, REFLECTORS } from '../../core/data/look.ts'
import type { Lead } from './lead.ts'
import type { NightPrint } from './print.ts'

/** A light that carries its kind. */
export type Tagged = readonly [number, number, number, number, Signal]
export const tagged = (l: Light): l is Light & Tagged => l[4] !== undefined

/** R88, R102: a hand-lamp behind an unpowered station's shutters, where the station's 'torch' light is (night.ts handLamps); `phase` keeps two from flickering in step. */
export interface HandLamp {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly phase: number
}

/** R57: a cat's eye at the paving's edge (kerb.ts reflectorPoints). */
export interface Reflector {
  readonly x: number
  readonly y: number
  readonly z: number
}

/** R90: one of the strongpoint door's lamps (door.ts), red while its relay is dead. */
export interface DoorLamp {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly on: boolean
}

export interface Marks {
  /**
   * Shows exactly these lights' marks this frame, seen by `camera` at `seconds` on the camera clock, and
   * the hand-lamps behind shutters, the cat's eyes and the strongpoint's door and deck lamps; and R126's one
   * lead, `lead`, as a chevron over its place, or at the frame's edge when its place is out of view.
   */
  set(
    lights: readonly Tagged[],
    camera: T.Camera,
    seconds: number,
    more?: { readonly handLamps?: readonly HandLamp[]; readonly reflectors?: readonly Reflector[]; readonly doorLamps?: readonly DoorLamp[]; readonly lead?: Lead | null; readonly hud?: HudCorners | null },
  ): void
  /** Round eleven: how many marks the last `set` drew in the frame, by what they are (the lead's chevron as 'chevron'), for the look tools. */
  counted(): Readonly<Record<string, number>>
  dispose(): void
}

export function createMarks(print: NightPrint): Marks {
  const geometry = new T.BufferGeometry()
  let capacity = 0
  let position = new Float32Array(0)
  let anchor = new Float32Array(0)
  let tint = new Float32Array(0)
  const grow = (vertices: number) => {
    if (vertices <= capacity) return
    capacity = Math.max(1024, vertices * 2)
    // Kept: a frame may grow the buffers part way through.
    const more = (old: Float32Array, size: number) => {
      const next = new Float32Array(capacity * size)
      next.set(old)
      return next
    }
    position = more(position, 3)
    anchor = more(anchor, 4)
    tint = more(tint, 3)
    geometry.setAttribute('position', new T.BufferAttribute(position, 3).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('anchor', new T.BufferAttribute(anchor, 4).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('tint', new T.BufferAttribute(tint, 3).setUsage(T.DynamicDrawUsage))
  }
  grow(1024)
  const P = NIGHT_PRINT
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { depth: { value: print.depth }, size: { value: print.viewport } },
    vertexShader: `
      attribute vec4 anchor;
      attribute vec3 tint;
      varying vec4 at;
      varying vec3 light;
      void main() {
        at = anchor;
        light = tint;
        gl_Position = vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D depth;
      uniform vec2 size;
      varying vec4 at;
      varying vec3 light;
      void main() {
        vec2 uv = at.w > .5 ? gl_FragCoord.xy / size : at.xy;
        float d = texture2D(depth, uv).r;
        float scene = ${(P.near * P.far).toFixed(4)} / (${P.far.toFixed(4)} - d * ${(P.far - P.near).toFixed(4)});
        if (d < 1. && scene < at.z) discard;
        const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(light, 0., 1.) * ${P.levels.toFixed(1)} + threshold) / ${P.levels.toFixed(1)}, 1.);
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.name = 'light marks'
  print.over.add(mesh)

  const view = new T.Vector3()
  const projected = new T.Vector3()
  const white = FAR_LIGHTS.white
  const red = P.signal
  const warm = HAND_LAMP.tint
  let counts: Record<string, number> = {}
  const leadMark = createLeadMark()
  const inFrame = (left: number, bottom: number, width: number, height: number) => left + width > 0 && bottom + height > 0 && left < print.viewport.x && bottom < print.viewport.y
  return {
    counted: () => counts,
    set(lights, camera, seconds, { handLamps = [], reflectors = [], doorLamps = [], lead = null, hud = null } = {}) {
      camera.updateMatrixWorld()
      const { x: w, y: h } = print.viewport
      let n = 0
      counts = {}
      const count = (what: string) => (counts[what] = (counts[what] ?? 0) + 1)
      /** One rectangle of frame pixels, its colour, and its lens (u, v, distance, sky) for the depth test. */
      const rect = (left: number, bottom: number, width: number, height: number, c: readonly [number, number, number], lens: readonly [number, number, number, number]) => {
        grow(n + 6)
        for (const i of [0, 1, 3, 0, 3, 2]) {
          position[n * 3] = (2 * (left + (i % 2) * width)) / w - 1
          position[n * 3 + 1] = (2 * (bottom + (i >> 1) * height)) / h - 1
          position[n * 3 + 2] = 0
          anchor.set(lens, n * 4)
          tint.set(c, n * 3)
          n++
        }
      }
      const all: readonly (readonly [number, number, number, Signal | HandLamp | DoorLamp | typeof REFLECTOR])[] = [
        ...lights.filter(([, , , , kind]) => markShowsAtNight(kind)).map(([x, y, z, , kind]) => [x, y, z, kind] as const),
        ...doorLamps.map((l) => [l.x, l.y, l.z, l] as const),
        ...handLamps.map((l) => [l.x, l.y, l.z, l] as const),
        // Only the cat's eyes within the eye light's return; the rest are not looked at.
        ...reflectors.filter((r) => Math.abs(r.x - camera.position.x) < REFLECTORS.reach && Math.abs(r.z - camera.position.z) < REFLECTORS.reach).map((r) => [r.x, r.y, r.z, REFLECTOR] as const),
      ]
      for (const [x, y, z, kind] of all) {
        view.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        if (view.z >= 0) continue
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        // Off the frame by more than the widest mark: nothing of it shows.
        if (Math.abs(projected.x) > 1.3 || Math.abs(projected.y) > 1.3) continue
        const u = (projected.x + 1) / 2
        const v = (projected.y + 1) / 2
        const range = Math.hypot(x - camera.position.x, z - camera.position.z)
        if (typeof kind === 'string' && !markShows(kind, range)) continue
        const draw =
          typeof kind === 'string'
            ? (strike: Strike) => signalPrint(kind, range, seconds, strike)
            : 'reflector' in kind
              ? (strike: Strike) => reflectorPrint(range, strike)
              : 'on' in kind
                ? (strike: Strike) => doorLampPrint(range, kind.on, strike)
                : (strike: Strike) => handLampPrint(range, seconds, kind.phase, strike)
        // Round eleven (R126 (a)): the lead is the chevron alone; no mark draws larger for it.
        const strokes: Parameters<Strike>[] = []
        draw((dx, dy, width, height, value, isRed) => strokes.push([dx, dy, width, height, value, isRed]))
        if (kind === 'staffed') strokes.splice(0, strokes.length, ...oneWindow(strokes))
        let drawn = false
        for (const [dx, dy, width, height, value, isRed] of strokes) {
          if (value <= 0) continue
          const left = Math.floor(u * w + dx - (width - 1) / 2)
          const bottom = Math.floor(v * h + dy - (height - 1) / 2)
          drawn ||= inFrame(left, bottom, width, height)
          const c = isRed ? red : typeof kind === 'object' && 'phase' in kind ? warm : white
          rect(left, bottom, width, height, [value * c[0], value * c[1], value * c[2]], [u, v, -view.z - FAR_LIGHTS.pull, 0])
        }
        if (drawn) count(typeof kind === 'string' ? kind : 'reflector' in kind ? 'reflector' : 'deck' in kind ? 'deck' : 'on' in kind ? 'doorLamp' : 'handLamp')
      }
      if (lead) {
        const mark = leadMark(lead, camera as T.PerspectiveCamera, seconds, w, h, hud)
        if (mark) {
          count(mark.form === 'v' ? 'chevron' : mark.form === 'edge' ? 'edgeArrow' : 'groundArrow')
          for (const r of mark.rects) rect(r.left, r.bottom, r.w, r.h, r.c, [0.5, 0.5, r.depth, 1])
          if (mark.round) count('rackRound')
        }
      }
      for (const name of ['position', 'anchor', 'tint']) (geometry.getAttribute(name) as T.BufferAttribute).needsUpdate = true
      geometry.setDrawRange(0, n)
    },
    dispose() {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}

/** One rectangle of the lead's mark in print pixels from the frame's bottom left, its colour, and its depth along the look for the depth test (-1e6: over everything). */
export interface LeadRect {
  readonly left: number
  readonly bottom: number
  readonly w: number
  readonly h: number
  readonly c: readonly [number, number, number]
  readonly depth: number
}

/**
 * The lead's mark as a frame draws it, for marks.ts and the look tools (tools/look/glance.ts): its `form`, its
 * rectangles, where it stands in print pixels (`x`, `y`) and the way it points (`ux`, `uy`, up the frame positive),
 * and whether it carries a rack's round.
 */
export interface LeadMark {
  readonly form: 'v' | 'edge' | 'ground'
  readonly rects: readonly LeadRect[]
  readonly x: number
  readonly y: number
  readonly ux: number
  readonly uy: number
  readonly round: boolean
}

/** The lead's mark frame by frame; it keeps what it drew last (the side of the border its arrow stood on). */
export function createLeadMark(): (lead: Lead, camera: T.PerspectiveCamera, seconds: number, w: number, h: number, hud?: HudCorners | null) => LeadMark | null {
  // The side of the border the lead's arrow last stood on, kept while its place is about behind you.
  let side: -1 | 1 = 1
  const view = new T.Vector3()
  const projected = new T.Vector3()
  return (lead, camera, seconds, w, h, hud = null) => {
    if (lead.here) return null
    camera.updateMatrixWorld()
    const rects: LeadRect[] = []
    const rect = (left: number, bottom: number, width: number, height: number, c: readonly [number, number, number], depth: number) => rects.push({ left, bottom, w: width, h: height, c, depth })
    let round = false
    // R126 (a), one lead: one chevron of one colour over the next place to go, the same chevron at the frame's edge
    // when that place is out of view. Round twelve (R126's addition of 12:46Z, "the V stands only over the place
    // where E or the door works"): the V stands over the place itself, and only while it is a straight walk away
    // (lead.clear) and in the frame; on the way there the lead is the edge arrow alone, on the frame's border in
    // the direction of the walk's next point (lead.toward), a compass that slides round the border as you turn and
    // never hangs over a spot. It goes once something happens where you stand (lead.here: E's prompt, a door).
    view.set(lead.x, LEAD_POINTER.height, lead.z).applyMatrix4(camera.matrixWorldInverse)
    projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
    const over = lead.clear && view.z < 0 && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1
    const aim = lead.clear ? lead : lead.toward
    const c = ONE_LEAD.colour
    // Round eighteen (LEAD_GROUND): on the way, a walk straight ahead is an arrow lying on the ground ahead, not
    // one at the top's middle pointing up.
    const ground = over ? null : groundArrow(camera as T.PerspectiveCamera, aim, w, h)
    // The round lies at its arrow's depth: on top beside the edge arrow and the V, on the ground by the ground arrow's head.
    const roundBeside = (x: number, y: number, ux: number, depth: number): void => {
      round = true
      for (const p of rackRound(x, y, ux)) rect(p.left, p.bottom, p.w, p.h, p.c, depth)
    }
    if (ground) {
      for (const [x, y, metres] of ground) rect(x, y, 1, 1, c, metres - LEAD_GROUND.pull)
      // On the ground the round stands by the arrow's head, the pixel farthest out.
      const head = ground.reduce((a, b) => (b[2] > a[2] ? b : a))
      if (lead.kind === 'staffed') roundBeside(head[0], head[1], 1, head[2] - LEAD_GROUND.pull)
      // It lies along the walk: it reads as the walk's bearing.
      view.set(aim.x, camera.position.y, aim.z).applyMatrix4(camera.matrixWorldInverse)
      const bearing = Math.atan2(view.x, -view.z)
      return { form: 'ground', rects, x: head[0], y: head[1], ux: Math.sin(bearing), uy: Math.cos(bearing), round }
    } else {
      let at: ReturnType<typeof edgePointer>
      if (over) at = edgePointer(projected.x, projected.y)
      else {
        view.set(aim.x, camera.position.y, aim.z).applyMatrix4(camera.matrixWorldInverse)
        const arrow = compassPointer(Math.atan2(view.x, -view.z), side, hud)
        side = arrow.side
        at = arrow
      }
      const [px, py] = [((at.x + 1) / 2) * w, ((at.y + 1) / 2) * h]
      // Behind you it beats (stranger C: a still chevron at the side "did not move when I turned 400 px, so for the
      // next 8 min I took it for decoration").
      const value = at.behind && (seconds * LEAD_POINTER.behindHz) % 1 >= 0.5 ? LEAD_POINTER.behindDim : 1
      const tint = [value * c[0], value * c[1], value * c[2]] as const
      // Look round twenty-one (gameplay's Lead.kind 'rack', 05 rule 6): the lead to a rack carries a live round of
      // the brass row beside it, the picture of what it leads to.
      if (lead.kind === 'staffed') roundBeside(px, py, at.ux, -1e6)
      if (over)
        for (const [back, across] of chevronCells(leadArm(Math.hypot(lead.x - camera.position.x, lead.z - camera.position.z)))) {
          const qx = px - at.ux * back * LEAD_POINTER.step - at.uy * across * LEAD_POINTER.step
          const qy = py - at.uy * back * LEAD_POINTER.step + at.ux * across * LEAD_POINTER.step
          rect(Math.round(qx - LEAD_POINTER.pixels / 2), Math.round(qy - LEAD_POINTER.pixels / 2), LEAD_POINTER.pixels, LEAD_POINTER.pixels, tint, -1e6)
        }
      else for (const [x, y] of arrowPixels(px, py, at.ux, at.uy)) rect(x, y, 1, 1, tint, -1e6)
      return { form: over ? 'v' : 'edge', rects, x: px, y: py, ux: at.ux, uy: at.uy, round }
    }
  }
}

/**
 * The brass row's live round (the kit's rifleRound) as print pixels from its top left, colours as 0-1 floats: recorded
 * once from its canvas fills, so the lead's round is the brass row's own picture.
 */
const ROUND = (() => {
  const pixels: { x: number; y: number; w: number; h: number; c: [number, number, number] }[] = []
  let fill = '#000000'
  const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const ctx = {
    save() {},
    restore() {},
    set fillStyle(v: string) { fill = v },
    get fillStyle() { return fill },
    fillRect(x: number, y: number, w: number, h: number) { pixels.push({ x, y, w, h, c: rgb(fill) }) },
  } as unknown as CanvasRenderingContext2D
  rifleRound(ctx, 0, 0, true)
  return { pixels, width: Math.max(...pixels.map((p) => p.x + p.w)), height: Math.max(...pixels.map((p) => p.y + p.h)) }
})()

/**
 * Look round twenty-one (LEAD_RACK): the brass row's live round beside the lead's mark at (`x`, `y`, print pixels, from
 * the bottom left), `gap` across on the side away from where the mark points (`ux`), as rectangles (left, bottom).
 */
export function rackRound(x: number, y: number, ux: number): { left: number; bottom: number; w: number; h: number; c: readonly [number, number, number] }[] {
  const side = ux > 0 ? -1 : 1
  const left = Math.round(x + side * LEAD_RACK.gap - (side < 0 ? ROUND.width : 0))
  const top = Math.round(y + ROUND.height / 2)
  return ROUND.pixels.map((p) => ({ left: left + p.x, bottom: top - p.y - p.h, w: p.w, h: p.h, c: p.c }))
}

type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

/**
 * Round eighteen (LEAD_GROUND): the lead's arrow lying on the ground ahead of `camera`, pointing along the walk to `aim`,
 * as the print pixels (left, bottom, in a `w` by `h` frame) whose middles it covers, each with the distance of its
 * ground from the eye along the look (for the depth test). Null when `aim` is more than `aheadDegrees` off where you
 * face, or the arrow is not whole in the frame (looking up or down past it).
 */
export function groundArrow(camera: T.PerspectiveCamera, aim: { readonly x: number; readonly z: number }, w: number, h: number): [number, number, number][] | null {
  const G = LEAD_GROUND
  camera.updateMatrixWorld()
  const eye = camera.position
  const look = camera.getWorldDirection(new T.Vector3())
  const [dx, dz] = [aim.x - eye.x, aim.z - eye.z]
  const length = Math.hypot(dx, dz)
  const facing = Math.hypot(look.x, look.z)
  if (length < 1e-6 || facing < 1e-6) return null
  const [ux, uz] = [dx / length, dz / length]
  const bearing = Math.atan2(look.x * uz - look.z * ux, look.x * ux + look.z * uz)
  if (Math.abs(bearing) > (G.aheadDegrees * Math.PI) / 180) return null
  const y = eye.y - PLAYER.eyeHeight + G.lift
  // Along the walk (ux, uz) and across it (-uz, ux), from the eye's foot.
  // Across it by `aside` too (to the left), clear of the rifle held on the right.
  const ground = (along: number, across: number) => new T.Vector3(eye.x + ux * along - uz * (across + G.aside), y, eye.z + uz * along + ux * (across + G.aside))
  const neck = G.toMetres - G.headMetres
  const shaft = [ground(G.fromMetres, -G.shaftHalf), ground(G.fromMetres, G.shaftHalf), ground(neck, G.shaftHalf), ground(neck, -G.shaftHalf)]
  const head = [ground(neck, -G.headHalf), ground(neck, G.headHalf), ground(G.toMetres, 0)]
  const toPixel = (p: T.Vector3) => {
    const v = p.clone().applyMatrix4(camera.matrixWorldInverse)
    if (v.z >= -camera.near) return null
    const q = v.applyMatrix4(camera.projectionMatrix)
    if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1) return null
    return [((q.x + 1) / 2) * w, ((q.y + 1) / 2) * h] as const
  }
  const parts = [shaft, head].map((poly) => poly.map(toPixel))
  if (parts.some((poly) => poly.some((p) => p === null))) return null
  const polys = parts as (readonly [number, number])[][]
  const inside = (poly: readonly (readonly [number, number])[], x: number, y: number) => {
    let sign = 0
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!]
      const s = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]))
      if (s === 0) continue
      if (sign !== 0 && s !== sign) return false
      sign = s
    }
    return true
  }
  const xs = polys.flat().map((p) => p[0])
  const ys = polys.flat().map((p) => p[1])
  const out: [number, number, number][] = []
  const ray = new T.Vector3()
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++)
    for (let px = Math.floor(Math.min(...xs)); px <= Math.ceil(Math.max(...xs)); px++) {
      const [cx, cy] = [px + 0.5, py + 0.5]
      if (!polys.some((poly) => inside(poly, cx, cy))) continue
      // The ground under this pixel, its distance along the look.
      ray.set((2 * cx) / w - 1, (2 * cy) / h - 1, 0.5).unproject(camera).sub(eye)
      const t = (y - eye.y) / ray.y
      out.push([px, py, t * ray.dot(look)])
    }
  return out
}

/**
 * The lead's V over its place as [steps back from its point, steps across], LEAD_POINTER.step print pixels a step:
 * two arms meeting at the point, `arm` steps long.
 */
export function chevronCells(arm: number): [number, number][] {
  return Array.from({ length: arm }, (_, k) => [[k, -k], [k, k]] as [number, number][]).flat()
}

/** Round seventeen (LEAD_GROWS): the V's arm, in steps, for a place `metres` away: longer as it nears. */
export function leadArm(metres: number): number {
  const G = LEAD_GROWS
  const k = Math.min(1, Math.max(0, (G.farMetres - metres) / (G.farMetres - G.nearMetres)))
  return Math.round(G.armFar + k * (G.armNear - G.armFar))
}

/**
 * Round fourteen (stranger J: the edge form "read to me as a corner marker for minutes"; the V's two arms, turned on
 * the frame's border, are a bracket): at the frame's edge the lead is an arrow, its point at (`px`, `py`) aiming along
 * the unit (`ux`, `uy`): a filled head `headPixels` long and `headHalf` either side at its back, and a shaft
 * `shaftPixels` long and `shaftHalf` either side behind it, which reads one way only. The print pixels (left, bottom)
 * whose middles it covers, so it stays solid at any angle (squares stepped along a slant broke it into a splat).
 */
export function arrowPixels(px: number, py: number, ux: number, uy: number): [number, number][] {
  const P = LEAD_POINTER
  const reach = P.headPixels + P.shaftPixels
  const out: [number, number][] = []
  for (let y = Math.floor(py - reach); y <= Math.ceil(py + reach); y++)
    for (let x = Math.floor(px - reach); x <= Math.ceil(px + reach); x++) {
      const [dx, dy] = [x + 0.5 - px, y + 0.5 - py]
      const back = -(dx * ux + dy * uy)
      const across = Math.abs(-dx * uy + dy * ux)
      const head = back >= 0 && back <= P.headPixels && across <= (P.headHalf * back) / P.headPixels
      const shaft = back > P.headPixels && back <= reach && across <= P.shaftHalf
      if (head || shaft) out.push([x, y])
    }
  return out
}

/**
 * Round nine (stranger B: "keep a marker for the next switch on screen at any distance"); R126 (a): where the
 * lead's V sits over its place in the frame, in the frame's device coordinates, `above` it and pointing down (a
 * unit step in the same coordinates). Round twelve: off the frame or on the way, the lead is `compassPointer`.
 */
export function edgePointer(ndcX: number, ndcY: number): { x: number; y: number; ux: number; uy: number; behind: boolean } {
  return { x: ndcX, y: Math.min(ndcY + LEAD_POINTER.above, LEAD_POINTER.edgeY), ux: 0, uy: -1, behind: false }
}

/**
 * The HUD's corners the lead's arrow keeps clear of, in the frame's device coordinates: the top corners' (`x`, `y`, the
 * faces' bottom right, mirrored for the shelter's door), and round eighteen's brass row in the bottom left (`low`, its
 * plate's top right), absent while it is down.
 */
export interface HudCorners {
  readonly x: number
  readonly y: number
  readonly low?: { readonly x: number; readonly y: number }
}

/**
 * Round twelve (stranger H: "the edge arrow flipped sides as I passed"): the edge arrow as a compass on the frame's
 * border for a bearing (radians from straight ahead, positive to the right): straight ahead at the top's middle
 * pointing up, to the right on the right edge pointing right, and sliding round the border between, so walking past a
 * place carries it down one side and it never jumps across. Past a quarter turn (`behind`) it goes on down its side to
 * the bottom corner, pointing back, and beats: at the bottom's middle, pointing down, it was a V over nothing (round
 * twelve's frames). Within `behindKeep` of straight behind it stays on `side`, the side it last stood on, so turning
 * round does not swing it across the frame. The HUD's corners (`keepOut`, the faces' bottom right in device coordinates,
 * mirrored for the shelter door's at the right) are cut out of the border's top left and top right, `hudGap` clear of
 * them: the arrow was drawn over the dots.
 */
export function compassPointer(bearing: number, side: -1 | 1 = 1, keepOut: HudCorners | null = null): { x: number; y: number; ux: number; uy: number; behind: boolean; side: -1 | 1 } {
  const P = LEAD_POINTER
  const [dx, dy] = [Math.sin(bearing), Math.cos(bearing)]
  const on: -1 | 1 = Math.PI - Math.abs(bearing) < P.behindKeep ? side : bearing < 0 ? -1 : 1
  const behind = Math.abs(bearing) > Math.PI / 2
  if (behind) {
    const back = Math.sign(bearing) === on ? Math.abs(bearing) : 2 * Math.PI - Math.abs(bearing)
    const y = -P.edgeY * Math.min(1, (back - Math.PI / 2) / (Math.PI / 2))
    // Round eighteen: on the left it stops above the brass row in the bottom left corner (`keepOut.low`).
    const low = on < 0 && keepOut?.low && keepOut.low.x + P.hudGap > -P.edgeX ? keepOut.low.y + P.hudGap : -Infinity
    return { x: on * P.edgeX, y: Math.max(y, low), ux: dx, uy: dy, behind, side: on }
  }
  // The border's upper half, with the HUD's corner cut out of its top left: where the ray from the middle meets it.
  const [ex, ey] = [P.edgeX, P.edgeY]
  const hx = keepOut ? Math.min(ex, Math.max(-ex, keepOut.x + P.hudGap)) : -ex
  const hy = keepOut ? Math.min(ey, Math.max(0, keepOut.y - P.hudGap)) : ey
  // Round fifteen: the shelter's door stands in the top right as the faces do in the top left; both corners are cut alike.
  const corners: [number, number][] = keepOut ? [[ex, 0], [ex, hy], [-hx, hy], [-hx, ey], [hx, ey], [hx, hy], [-ex, hy], [-ex, 0]] : [[ex, 0], [ex, ey], [-ex, ey], [-ex, 0]]
  let t = Infinity
  for (let i = 0; i + 1 < corners.length; i++) {
    const [[ax, ay], [bx, by]] = [corners[i]!, corners[i + 1]!]
    const [sx, sy] = [bx - ax, by - ay]
    const cross = dx * sy - dy * sx
    if (Math.abs(cross) < 1e-12) continue
    const along = (ax * sy - ay * sx) / cross
    const u = (ax * dy - ay * dx) / cross
    if (along > 0 && u >= -1e-9 && u <= 1 + 1e-9) t = Math.min(t, along)
  }
  return { x: dx * t, y: dy * t, ux: dx, uy: dy, behind, side: on }
}

/**
 * Round nine, stranger A through the test door: a staffed station's two lit panes "read as a pair of white eyes in
 * the dark for two parks"; round nine put a white lintel over them, and round twelve's stranger saw "a white bar over
 * two squares" hanging near the station. The kit's strokes for a staffed station (`strokes`, as `signalPrint` struck
 * them) drawn as the one lit window they are, seated where the panes are: one bar from the left pane's edge to the
 * right's, as tall as a pane.
 */
export function oneWindow(strokes: readonly Parameters<Strike>[]): Parameters<Strike>[] {
  const lit = strokes.filter((st) => st[4] > 0)
  if (lit.length === 0) return []
  const right = Math.max(...lit.map(([x, , w]) => x + w / 2))
  const left = Math.min(...lit.map(([x, , w]) => x - w / 2))
  const top = Math.max(...lit.map(([, y, , h]) => y + h / 2))
  const bottom = Math.min(...lit.map(([, y, , h]) => y - h / 2))
  return [[(left + right) / 2, (top + bottom) / 2, Math.round(right - left), Math.round(top - bottom), Math.max(...lit.map((st) => st[4])), false]]
}

/** Whether a light's kind shows its mark `metres` away: a fence's only within MARK_REACH (round nine), the rest as the kit prints them. */
export const markShows = (kind: Signal, metres: number): boolean => kind !== 'fence' || metres <= MARK_REACH.fenceMetres

/**
 * R126 (a), "nothing else hangs in the air": a light whose place cannot be used draws no mark at night (a relay
 * already on, the command center's red bracket, the shut visitor center, the strongpoint's searchlight, read as a
 * station and as the way out). Its own lamps still light what is round it.
 */
export const markShowsAtNight = (kind: Signal): boolean => !(ONE_LEAD.unmarked as readonly Signal[]).includes(kind)

/**
 * R88: the hand-lamp's light through the shutters' gaps, as the kit draws a mark: short warm dashes one
 * above the other, more of them near, fading out at HAND_LAMP.reach and (R102) in from HAND_LAMP.nearFrom, each
 * flickering as the lamp swings.
 */
export function handLampPrint(metres: number, seconds: number, phase: number, strike: Strike): void {
  const L = HAND_LAMP
  if (metres > L.reach) return
  const near = metres <= FAR_LIGHTS.sizes[0][0]
  if (metres <= L.nearFrom) return
  const fade = Math.min(1, (L.reach - metres) / (L.reach - L.full), (metres - L.nearFrom) / (L.nearFull - L.nearFrom))
  const gaps = near ? L.gapsNear : L.gapsFar
  for (let k = 0; k < gaps; k++) {
    const flicker = 1 - L.flicker * (0.5 + 0.5 * Math.sin(seconds * L.flickerHz + k * 2.1 + phase))
    strike(0, (k - (gaps - 1) / 2) * 2, near ? 2 : 1, 1, L.value * fade * flicker, false)
  }
}

/**
 * R90, R95: a lens of the strongpoint's door seen from the walk: red while its relay is dead, white once
 * on; DOOR_LAMPS.pixels across to its `nearMetres`, one beyond, gone by its reach; the lens itself near.
 */
export function doorLampPrint(metres: number, on: boolean, strike: Strike): void {
  const D = DOOR_LAMPS
  if (metres >= D.reach || metres <= D.meshMetres) return
  const fade = Math.min(1, (D.reach - metres) / (D.reach - D.full)) * Math.min(1, (metres - D.meshMetres) / D.meshMetres)
  const size = metres <= D.nearMetres ? D.pixels : 1
  strike(0, 0, size, size, D.value * fade, !on)
}

const REFLECTOR = { reflector: true } as const

/** R57: a cat's eye returning the eye's light: one frame pixel (two across within `full`), full to REFLECTORS.full metres, gone by its reach. */
export function reflectorPrint(metres: number, strike: Strike): void {
  const R = REFLECTORS
  if (metres >= R.reach) return
  const t = Math.min(1, Math.max(0, (R.reach - metres) / (R.reach - R.full)))
  strike(0, 0, metres <= R.full ? 2 : 1, 1, R.value * t * t * (3 - 2 * t), false)
}
