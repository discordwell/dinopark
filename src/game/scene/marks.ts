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
import { DECK_LAMPS, DOOR_LAMPS, FAR_LIGHTS, HAND_LAMP, JOB_LAMPS, LEAD_POINTER, MARK_REACH, NIGHT_PRINT, ONE_LEAD, RACK_MARKS, REFLECTORS } from '../../core/data/look.ts'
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

/** Round fifteen (05): a lit station's rack seen through its window, its rounds (src/core/view/jobs.ts racksOf). */
export interface Rack {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly rounds: number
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
    more?: { readonly handLamps?: readonly HandLamp[]; readonly reflectors?: readonly Reflector[]; readonly doorLamps?: readonly DoorLamp[]; readonly deckLamps?: readonly Reflector[]; readonly lead?: Lead | null; readonly hud?: { readonly x: number; readonly y: number } | null; readonly jobLamps?: readonly Reflector[]; readonly racks?: readonly Rack[] },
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
  // The side of the border the lead's arrow last stood on, kept while its place is about behind you.
  let side: -1 | 1 = 1
  const inFrame = (left: number, bottom: number, width: number, height: number) => left + width > 0 && bottom + height > 0 && left < print.viewport.x && bottom < print.viewport.y
  return {
    counted: () => counts,
    set(lights, camera, seconds, { handLamps = [], reflectors = [], doorLamps = [], deckLamps = [], lead = null, hud = null, jobLamps = [], racks = [] } = {}) {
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
      const all: readonly (readonly [number, number, number, Signal | HandLamp | DoorLamp | Rack | typeof REFLECTOR | typeof DECK | typeof JOB])[] = [
        ...lights.filter(([, , , , kind]) => markShowsAtNight(kind)).map(([x, y, z, , kind]) => [x, y, z, kind] as const),
        ...doorLamps.map((l) => [l.x, l.y, l.z, l] as const),
        ...deckLamps.map((l) => [l.x, l.y, l.z, DECK] as const),
        ...jobLamps.map((l) => [l.x, l.y, l.z, JOB] as const),
        ...racks.map((r) => [r.x, r.y, r.z, r] as const),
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
              : 'deck' in kind
                ? (strike: Strike) => deckLampPrint(range, strike)
                : 'job' in kind
                  ? (strike: Strike) => jobLampPrint(range, strike)
                  : 'rounds' in kind
                    ? (strike: Strike) => rackPrint(range, kind.rounds, strike)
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
          const c = isRed ? red : typeof kind === 'object' && 'phase' in kind ? warm : typeof kind === 'object' && 'rounds' in kind ? RACK_MARKS.colour : white
          rect(left, bottom, width, height, [value * c[0], value * c[1], value * c[2]], [u, v, -view.z - FAR_LIGHTS.pull, 0])
        }
        if (drawn) count(typeof kind === 'string' ? kind : 'reflector' in kind ? 'reflector' : 'deck' in kind ? 'deck' : 'job' in kind ? 'jobLamp' : 'rounds' in kind ? 'rack' : 'on' in kind ? 'doorLamp' : 'handLamp')
      }
      // R126 (a), one lead: one chevron of one colour over the next place to go, the same chevron at the frame's edge
      // when that place is out of view. Round twelve (R126's addition of 12:46Z, "the V stands only over the place
      // where E or the door works"): the V stands over the place itself, and only while it is a straight walk away
      // (lead.clear) and in the frame; on the way there the lead is the edge arrow alone, on the frame's border in
      // the direction of the walk's next point (lead.toward), a compass that slides round the border as you turn and
      // never hangs over a spot. It goes once something happens where you stand (lead.here: E's prompt, a door).
      if (lead && !lead.here) {
        view.set(lead.x, LEAD_POINTER.height, lead.z).applyMatrix4(camera.matrixWorldInverse)
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        const over = lead.clear && view.z < 0 && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1
        let at: ReturnType<typeof edgePointer>
        if (over) at = edgePointer(projected.x, projected.y)
        else {
          const aim = lead.clear ? lead : lead.toward
          view.set(aim.x, camera.position.y, aim.z).applyMatrix4(camera.matrixWorldInverse)
          const arrow = compassPointer(Math.atan2(view.x, -view.z), side, hud)
          side = arrow.side
          at = arrow
        }
        count(over ? 'chevron' : 'edgeArrow')
        const c = ONE_LEAD.colour
        const [px, py] = [((at.x + 1) / 2) * w, ((at.y + 1) / 2) * h]
        // Behind you it beats (stranger C: a still chevron at the side "did not move when I turned 400 px, so for the
        // next 8 min I took it for decoration").
        const value = at.behind && (seconds * LEAD_POINTER.behindHz) % 1 >= 0.5 ? LEAD_POINTER.behindDim : 1
        const tint = [value * c[0], value * c[1], value * c[2]] as const
        if (over)
          for (const [back, across] of chevronCells()) {
            const qx = px - at.ux * back * LEAD_POINTER.step - at.uy * across * LEAD_POINTER.step
            const qy = py - at.uy * back * LEAD_POINTER.step + at.ux * across * LEAD_POINTER.step
            rect(Math.round(qx - LEAD_POINTER.pixels / 2), Math.round(qy - LEAD_POINTER.pixels / 2), LEAD_POINTER.pixels, LEAD_POINTER.pixels, tint, [0.5, 0.5, -1e6, 1])
          }
        else for (const [x, y] of arrowPixels(px, py, at.ux, at.uy)) rect(x, y, 1, 1, tint, [0.5, 0.5, -1e6, 1])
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

type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

/**
 * The lead's V over its place as [steps back from its point, steps across], LEAD_POINTER.step print pixels a step:
 * two arms meeting at the point.
 */
export function chevronCells(): [number, number][] {
  return Array.from({ length: LEAD_POINTER.arm }, (_, k) => [[k, -k], [k, k]] as [number, number][]).flat()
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
export function compassPointer(bearing: number, side: -1 | 1 = 1, keepOut: { readonly x: number; readonly y: number } | null = null): { x: number; y: number; ux: number; uy: number; behind: boolean; side: -1 | 1 } {
  const P = LEAD_POINTER
  const [dx, dy] = [Math.sin(bearing), Math.cos(bearing)]
  const on: -1 | 1 = Math.PI - Math.abs(bearing) < P.behindKeep ? side : bearing < 0 ? -1 : 1
  const behind = Math.abs(bearing) > Math.PI / 2
  if (behind) {
    const back = Math.sign(bearing) === on ? Math.abs(bearing) : 2 * Math.PI - Math.abs(bearing)
    return { x: on * P.edgeX, y: -P.edgeY * Math.min(1, (back - Math.PI / 2) / (Math.PI / 2)), ux: dx, uy: dy, behind, side: on }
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
const DECK = { deck: true } as const
const JOB = { job: true } as const

/** Round fifteen (05): a red lamp over a job's box for a pack in its earshot: JOB_LAMPS.pixels square near, one pixel far, faded in from its reach. */
export function jobLampPrint(metres: number, strike: Strike): void {
  const J = JOB_LAMPS
  if (metres >= J.reach) return
  const fade = Math.min(1, (J.reach - metres) / (J.reach - J.full))
  const size = metres <= J.nearMetres ? J.pixels : 1
  strike(0, 0, size, size, J.value * fade, true)
}

/**
 * Round fifteen (05): a rack's rounds through a station's window, a brass tick a round in threes, RACK_MARKS.perRow to a
 * row, the rows stacked downward, centred on the rack; from the path in, and not at the rack itself.
 */
export function rackPrint(metres: number, rounds: number, strike: Strike): void {
  const R = RACK_MARKS
  if (metres >= R.reach || metres <= R.nearMetres || rounds <= 0) return
  const fade = Math.min(1, (R.reach - metres) / (R.reach - R.full))
  const [w, h] = R.tick
  const cols = Math.min(rounds, R.perRow)
  const xOf = (col: number) => col * (w + R.gap) + Math.floor(col / R.group) * (R.groupGap - R.gap)
  const width = xOf(cols - 1) + w
  for (let i = 0; i < rounds; i++) {
    const col = i % R.perRow
    const row = Math.floor(i / R.perRow)
    strike(xOf(col) - (width - 1) / 2 + (w - 1) / 2, -row * (h + R.rowGap), w, h, R.value * fade, false)
  }
}

/**
 * Round eight: a corner lamp of the strongpoint's flight deck, steady red: one frame pixel from its
 * reach in, two within `nearMetres`, faded out by the time you are at the door (`doorMetres`).
 */
export function deckLampPrint(metres: number, strike: Strike): void {
  const D = DECK_LAMPS
  if (metres >= D.reach || metres <= D.doorMetres) return
  const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
  const fade = smooth((D.reach - metres) / (D.reach - D.full)) * smooth((metres - D.doorMetres) / D.doorMetres)
  const size = metres <= D.nearMetres ? 2 : 1
  strike(0, 0, size, size, D.value * fade, false)
}

/** R57: a cat's eye returning the eye's light: one frame pixel (two across within `full`), full to REFLECTORS.full metres, gone by its reach. */
export function reflectorPrint(metres: number, strike: Strike): void {
  const R = REFLECTORS
  if (metres >= R.reach) return
  const t = Math.min(1, Math.max(0, (R.reach - metres) / (R.reach - R.full)))
  strike(0, 0, metres <= R.full ? 2 : 1, 1, R.value * t * t * (3 - 2 * t), false)
}
