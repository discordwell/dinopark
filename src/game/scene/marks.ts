/**
 * R57, R79: every light of the night drawn by its kind, so a person can name it from one frame
 * (docs/art/looks/brochure.md, "Finding the way at night"): a walk lamp one white point, the fence
 * breathing red dashes, a dead relay two red lights stacked with the upper blinking, a live relay a
 * white crossbar, a staffed station a pair of white panes, an empty one a short dim bar over its door
 * from near only, the torn dome a split red arch, the visitor center white wings round a red centre,
 * the strongpoint a white sweep seen from anywhere. The kit's `signalPrint` says each mark's
 * rectangles; this draws them over the printed frame (print.ts `over`) at whole frame pixels, after
 * the sight's blur, each mark whole or not at all by the scene's depth at its lens (the 1.6 m pull),
 * the strongpoint's beam by each pixel so it shows above a roof. The reference is Astra's proof
 * renderer, src/lookspage/night/signs.ts. A light with no fifth field (spill) has no mark.
 */
import * as T from 'three'
import type { Light } from '../../assets/looks/brochure/index.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { DECK_LAMPS, DOOR_LAMPS, FAR_LIGHTS, HAND_LAMP, LEAD, LEAD_POINTER, MARK_GLYPHS, MARK_MAST, MARK_REACH, NIGHT_PRINT, REFLECTORS, RELAY_LOOK } from '../../core/data/look.ts'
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

/** R87: a relay held part way (FirstPersonView.holds), at the top of its box. */
export interface Hold {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly share: number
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
   * the hand-lamps behind shutters, the relays' holds, the cat's eyes and the strongpoint's door lamps;
   * the marks of `lead`'s kind at its stop draw LEAD.scale times larger.
   */
  set(
    lights: readonly Tagged[],
    camera: T.Camera,
    seconds: number,
    more?: { readonly handLamps?: readonly HandLamp[]; readonly holds?: readonly Hold[]; readonly reflectors?: readonly Reflector[]; readonly doorLamps?: readonly DoorLamp[]; readonly deckLamps?: readonly Reflector[]; readonly lead?: Lead | null },
  ): void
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
  return {
    set(lights, camera, seconds, { handLamps = [], holds = [], reflectors = [], doorLamps = [], deckLamps = [], lead = null } = {}) {
      camera.updateMatrixWorld()
      const { x: w, y: h } = print.viewport
      let n = 0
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
      const all: readonly (readonly [number, number, number, Signal | HandLamp | Hold | DoorLamp | typeof REFLECTOR | typeof DECK])[] = [
        ...lights.map(([x, y, z, , kind]) => [x, y, z, kind] as const),
        ...doorLamps.map((l) => [l.x, l.y, l.z, l] as const),
        ...deckLamps.map((l) => [l.x, l.y, l.z, DECK] as const),
        ...handLamps.map((l) => [l.x, l.y, l.z, l] as const),
        ...holds.map((h) => [h.x, h.y, h.z, h] as const),
        // Only the cat's eyes within the eye light's return; the rest are not looked at.
        ...reflectors.filter((r) => Math.abs(r.x - camera.position.x) < REFLECTORS.reach && Math.abs(r.z - camera.position.z) < REFLECTORS.reach).map((r) => [r.x, r.y, r.z, REFLECTOR] as const),
      ]
      for (const [x, y, z, kind] of all) {
        view.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        if (view.z >= 0) continue
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        // Off the frame by more than the widest mark: nothing of it shows.
        if (Math.abs(projected.x) > 1.3 || (kind !== 'rescue' && Math.abs(projected.y) > 1.3)) continue
        const u = (projected.x + 1) / 2
        const v = (projected.y + 1) / 2
        const range = Math.hypot(x - camera.position.x, z - camera.position.z)
        if (typeof kind === 'string' && !markShows(kind, range)) continue
        const sky = kind === 'rescue' ? 1 : 0
        const draw =
          typeof kind === 'string'
            ? (strike: Strike) => signalPrint(kind, range, seconds, strike)
            : 'reflector' in kind
              ? (strike: Strike) => reflectorPrint(range, strike)
              : 'deck' in kind
                ? (strike: Strike) => deckLampPrint(range, strike)
              : 'share' in kind
                ? (strike: Strike) => holdPrint(range, seconds, kind.share, strike)
                : 'on' in kind
                  ? (strike: Strike) => doorLampPrint(range, kind.on, strike)
                  : (strike: Strike) => handLampPrint(range, seconds, kind.phase, strike)
        // R95(c): the next stop of the man's route draws larger than its kind.
        // Reading the night: a relay held part way ('holding') still leads as its dead self ('fault') did.
        const leads = lead !== null && kind !== 'rescue' && (kind === lead.kind || (lead.kind === 'fault' && kind === 'holding'))
        const s = leads && Math.abs(x - lead.x) <= lead.within && Math.abs(z - lead.z) <= lead.within ? LEAD.scale : 1
        // Round nine: a relay's diamond and a staffed station's panes carry a glyph of what they are (glyphs).
        // Round ten: the glyph is struck at the mark's drawn size, so a lead's bolt keeps whole squares (scaled after, its
        // squares fell 1.7 apart at a width of 2 and the bolt broke into shards).
        const strokes: Parameters<Strike>[] = []
        draw((dx, dy, width, height, value, isRed) => strokes.push([dx * s, dy * s, Math.round(width * s), Math.round(height * s), value, isRed]))
        if (typeof kind === 'string') strokes.push(...glyphs(kind, strokes))
        for (const [dx, dy, width, height, value, isRed] of strokes) {
          if (value <= 0) continue
          const left = Math.floor(u * w + dx - (width - 1) / 2)
          const bottom = Math.floor(v * h + dy - (height - 1) / 2)
          const c = isRed ? red : typeof kind === 'object' && 'phase' in kind ? warm : white
          rect(left, bottom, width, height, [value * c[0], value * c[1], value * c[2]], [u, v, -view.z - FAR_LIGHTS.pull, sky])
        }
        // Round ten (round nine's sprawling frame at 50 s): a relay's diamond rides its beacon's mast top, far over the box in
        // the dark, and read as floating; a column of dim red points down the mast ties it to the box below.
        if ((kind === 'fault' || kind === 'holding') && range <= MARK_MAST.reach && y - MARK_MAST.baseY > MARK_MAST.minDrop) {
          for (let k = 1; k <= MARK_MAST.dots; k++) {
            const at = y + ((MARK_MAST.baseY - y) * k) / (MARK_MAST.dots + 1)
            view.set(x, at, z).applyMatrix4(camera.matrixWorldInverse)
            if (view.z >= 0) continue
            projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
            const [du, dv] = [(projected.x + 1) / 2, (projected.y + 1) / 2]
            const size = Math.max(1, Math.round(s))
            const value = MARK_MAST.value
            rect(Math.floor(du * w - (size - 1) / 2), Math.floor(dv * h - (size - 1) / 2), size, size, [value * red[0], value * red[1], value * red[2]], [du, dv, -view.z - FAR_LIGHTS.pull, 0])
          }
        }
      }
      // Round nine: the lead off the frame, behind you or past the marks' reach is a chevron at the frame's edge.
      if (lead) {
        // Round ten: it aims along the walk (lead.toward, the next bend), so walking at it keeps you on the way.
        const bend = lead.toward.x !== lead.x || lead.toward.z !== lead.z
        view.set(lead.toward.x, LEAD_POINTER.height, lead.toward.z).applyMatrix4(camera.matrixWorldInverse)
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        const range = Math.hypot(lead.toward.x - camera.position.x, lead.toward.z - camera.position.z)
        const at = edgePointer(projected.x, projected.y, view.z >= 0, range, bend)
        if (at) {
          const c = lead.kind === 'fault' ? red : white
          const [px, py] = [((at.x + 1) / 2) * w, ((at.y + 1) / 2) * h]
          // Two arms meeting at the point, each a run of square pixels back and out from it. Round ten: behind you it is
          // doubled (>>), so a player who walked past the relay is turned plainly, not left with one mark at the side, and
          // the inner one beats so the pair reads as live, not as the frame's decoration.
          const beat = (seconds * LEAD_POINTER.behindHz) % 1 < 0.5 ? 1 : LEAD_POINTER.behindDim
          for (let twice = 0; twice < (at.behind ? 2 : 1); twice++) {
            const value = twice === 1 ? beat : 1
            for (let k = 0; k < LEAD_POINTER.arm; k++)
              for (const side of [-1, 1]) {
                const back = k * LEAD_POINTER.step + twice * LEAD_POINTER.behindGap
                const qx = px - at.ux * back - at.uy * side * k * LEAD_POINTER.step
                const qy = py - at.uy * back + at.ux * side * k * LEAD_POINTER.step
                rect(Math.round(qx - LEAD_POINTER.pixels / 2), Math.round(qy - LEAD_POINTER.pixels / 2), LEAD_POINTER.pixels, LEAD_POINTER.pixels, [value * c[0], value * c[1], value * c[2]], [0.5, 0.5, -1e6, 1])
              }
          }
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

type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

/**
 * Round nine (stranger B: "keep a marker for the next switch on screen at any distance"): where the
 * chevron for a lead its own mark cannot show sits, in the frame's device coordinates, and the way it
 * points (a unit step in the same coordinates). Null while the lead is in the frame and within the marks'
 * reach. Off the frame it sits on the frame's edge towards the lead; behind you, at the side you would turn
 * to (`behind`, drawn doubled); in the frame but past the marks' reach, over the lead itself, pointing down at it,
 * and over a `bend` of the walk (which has no mark of its own) at any distance.
 */
export function edgePointer(ndcX: number, ndcY: number, behind: boolean, metres: number, bend = false): { x: number; y: number; ux: number; uy: number; behind: boolean } | null {
  const P = LEAD_POINTER
  const inFrame = !behind && Math.abs(ndcX) <= 1 && Math.abs(ndcY) <= 1
  // A bend of the walk has no mark of its own, so in the frame it always has the chevron over it.
  if (inFrame && metres <= FAR_LIGHTS.reach && !bend) return null
  if (inFrame) return { x: ndcX, y: Math.min(ndcY + P.above, P.edgeY), ux: 0, uy: -1, behind: false }
  const [dx, dy] = behind ? [ndcX <= 0 ? 1 : -1, 0] : [ndcX, ndcY]
  const d = Math.hypot(dx, dy) || 1
  const k = 1 / Math.max(Math.abs(dx) / P.edgeX, Math.abs(dy) / P.edgeY)
  return { x: dx * k, y: dy * k, ux: dx / d, uy: dy / d, behind }
}

/** A bolt five columns by seven rows, top row first: the relay box's own lightning sign. */
const BOLT = ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...'] as const

/**
 * Round nine, stranger A through the test door: the red diamond "read as goal, then animal (it rode the
 * T. rex), then person (it stood over the guard) before I learned it marks a relay; draw it as a relay
 * (a lightning mark)", and a staffed station's two lit panes "read as a pair of white eyes in the dark
 * for two parks". The strokes to add to a kit mark (`strokes`, as `signalPrint` struck them): beside a dead
 * or held relay's diamond a white bolt; over a staffed station's pair of panes a white lintel joining
 * them, so the pair is a lit window, not eyes. Sizes follow the mark's own.
 */
export function glyphs(kind: Signal, strokes: readonly Parameters<Strike>[]): Parameters<Strike>[] {
  const lit = strokes.filter((st) => st[4] > 0)
  if (lit.length === 0 || (kind !== 'fault' && kind !== 'holding' && kind !== 'staffed')) return []
  const right = Math.max(...lit.map(([x, , w]) => x + w / 2))
  const left = Math.min(...lit.map(([x, , w]) => x - w / 2))
  const top = Math.max(...lit.map(([, y, , h]) => y + h / 2))
  const value = Math.max(...lit.map((st) => st[4]))
  if (kind === 'staffed') {
    const thick = Math.max(1, Math.round(Math.min(...lit.map(([, , , h]) => h)) / 2))
    return [[(left + right) / 2, top + 1 + thick / 2, Math.round(right - left) + 2, thick, value * MARK_GLYPHS.lintel, false]]
  }
  // Round ten: no larger than `boltCellMax` a square, so up close it stays beside the diamond and inside the frame.
  const size = Math.min(MARK_GLYPHS.boltCellMax, Math.max(1, Math.round((top - Math.min(...lit.map(([, y, , h]) => y - h / 2))) / MARK_GLYPHS.boltPerDiamond)))
  const out: Parameters<Strike>[] = []
  BOLT.forEach((row, r) =>
    [...row].forEach((cell, c) => {
      if (cell === '#') out.push([Math.round(right + MARK_GLYPHS.boltGap) + (c + 0.5) * size, (BOLT.length / 2 - r - 0.5) * size, size, size, value * MARK_GLYPHS.bolt, false])
    }))
  return out
}

/** Whether a light's kind shows its mark `metres` away: a fence's only within MARK_REACH (round nine), the rest as the kit prints them. */
export const markShows = (kind: Signal, metres: number): boolean => kind !== 'fence' || metres <= MARK_REACH.fenceMetres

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
 * R87: a relay's hold as a stack of pips over its box, lit from the bottom as the share fills, the one
 * filling blinking, the rest dim so the stack's height says how far there is to go; read from a step back.
 */
export function holdPrint(metres: number, seconds: number, share: number, strike: Strike): void {
  const R = RELAY_LOOK
  if (metres > R.pipsReach) return
  const near = metres <= FAR_LIGHTS.sizes[0][0]
  const size = near ? 2 : 1
  const gap = near ? R.pipGapNear : R.pipGapFar
  const filled = share * R.pips
  const blink = Math.floor(seconds * R.blinkHz * 2) % 2 === 0
  for (let k = 0; k < R.pips; k++) {
    const value = k + 1 <= filled ? 1 : k < filled && blink ? 1 : R.pipUnlit
    strike(0, k * gap, size, size, value, false)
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
  strike(0, 0, size, size, D.value * fade, true)
}

/** R57: a cat's eye returning the eye's light: one frame pixel (two across within `full`), full to REFLECTORS.full metres, gone by its reach. */
export function reflectorPrint(metres: number, strike: Strike): void {
  const R = REFLECTORS
  if (metres >= R.reach) return
  const t = Math.min(1, Math.max(0, (R.reach - metres) / (R.reach - R.full)))
  strike(0, 0, metres <= R.full ? 2 : 1, 1, R.value * t * t * (3 - 2 * t), false)
}
