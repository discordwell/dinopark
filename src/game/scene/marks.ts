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
import { JOB_LAMP_INK, wayOutLamp, wayOutPicture } from '../../assets/looks/brochure/wayout.ts'
import type { EntityView, JobLight, LampView, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { rifleRound } from '../../assets/looks/brochure/brass.ts'
import { DOOR_LAMPS, FAR_LIGHTS, HAND_LAMP, JOB_LIGHT, WAY_LIGHT, JOB_STEM, MEND_SIGN, LEAD_GROWS, LEAD_HANDOVER, LEAD_ONE, LEAD_POINTER, LEAD_RACK, MARK_REACH, NIGHT_PRINT, ONE_LEAD, REFLECTORS, WAY_OUT_SIGN } from '../../core/data/look.ts'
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

/** Whether something held to the eye covers this point of the picture (a hatch's lid: horror/storm.ts underLid): x and y from its middle, in heights of it. A mark is drawn over the finished picture, so it asks. */
export type Covered = (x: number, y: number) => boolean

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
    more?: { readonly handLamps?: readonly HandLamp[]; readonly reflectors?: readonly Reflector[]; readonly doorLamps?: readonly DoorLamp[]; readonly lead?: Lead | null; readonly jobLights?: readonly JobLight[]; readonly mends?: readonly Vec3[]; readonly animals?: readonly EntityView[]; readonly covered?: Covered },
  ): void
  /** Round eleven: how many marks the last `set` drew in the frame, by what they are (the lead's chevron as 'chevron'), for the look tools. */
  counted(): Readonly<Record<string, number>>
  dispose(): void
}

/** One mesh of rectangles over the print, each kept or not by the scene's depth at its lens; `over` writes them as they are rather than adding them. */
function createLayer(print: NightPrint, over: boolean, order: number, name: string): { rect(left: number, bottom: number, width: number, height: number, c: readonly [number, number, number], lens: readonly [number, number, number, number]): void; begin(): void; end(): void; dispose(): void } {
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
    blending: over ? T.NoBlending : T.AdditiveBlending,
    uniforms: { depth: { value: print.depth }, size: { value: print.viewport }, near: print.clip.near, far: print.clip.far },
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
      uniform float near, far;
      varying vec4 at;
      varying vec3 light;
      void main() {
        vec2 uv = at.w > .5 && at.w < 1.5 ? gl_FragCoord.xy / size : at.xy;
        float d = texture2D(depth, uv).r;
        // By this frame's planes: read by the mist's own, a lamp 45 metres off seen from over it had something 31 metres off before it (2026-12-27).
        float scene = near * far / (far - d * (far - near));
        // A job's light (lens w 2) is hidden only by what stands nearer than the far plane's last metres: not by the far
        // forms drawn there (the shelter's board at its least size, the backdrop), larger than what they stand for.
        if (d < 1. && scene < at.z && (at.w < 1.5 || scene < far - ${JOB_LIGHT.farFormMetres.toFixed(4)})) discard;
        const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(light, 0., 1.) * ${P.levels.toFixed(1)} + threshold) / ${P.levels.toFixed(1)}, 1.);
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.name = name
  // Look round twenty-four: the jobs' lights over the other marks; round twenty-five: the lead over everything.
  mesh.renderOrder = order
  print.over.add(mesh)
  let n = 0
  return {
    rect(left, bottom, width, height, c, lens) {
      const { x: w, y: h } = print.viewport
      grow(n + 6)
      for (const i of [0, 1, 3, 0, 3, 2]) {
        position[n * 3] = (2 * (left + (i % 2) * width)) / w - 1
        position[n * 3 + 1] = (2 * (bottom + (i >> 1) * height)) / h - 1
        position[n * 3 + 2] = 0
        anchor.set(lens, n * 4)
        tint.set(c, n * 3)
        n++
      }
    },
    begin() {
      n = 0
    },
    end() {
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

/** A street lamp seen from afar: `from` and `over`, the metres its post comes in by, where the lamp itself is lost in the dark; `metres` high; how bright beside its light, and how many pixels of ground at its foot. */
const LAMP_POST = { from: 26, over: 10, metres: 7, post: 0.13, pool: 0.32, wide: 7 } as const
/** The battery lamp by a way up (LAND.up). */
const STAIRS_INK = [0.42, 0.9, 0.55] as const

/** The lamps that say themselves how their glass is seen from afar (LampView.light `mark`). */
export const lampMarks = (lamps: readonly LampView[]): (Light & Tagged)[] =>
  lamps.flatMap((l) => (l.on && l.light?.mark !== undefined ? [[l.at.x, l.lightY ?? l.at.y, l.at.z, l.light.power, l.light.mark] as Light & Tagged] : []))

export function createMarks(print: NightPrint): Marks {
  const layer = createLayer(print, false, 0, 'light marks')
  const lit = createLayer(print, true, 1, 'job lights')
  const top = createLayer(print, true, 2, 'lead')
  const P = NIGHT_PRINT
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
    set(lights, camera, seconds, { handLamps = [], reflectors = [], doorLamps = [], lead = null, jobLights = [], mends = [], animals = [], covered } = {}) {
      camera.updateMatrixWorld()
      const { x: w, y: h } = print.viewport
      counts = {}
      const count = (what: string) => (counts[what] = (counts[what] ?? 0) + 1)
      layer.begin()
      lit.begin()
      top.begin()
      const rect = layer.rect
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
        if (covered?.(((u - 0.5) * w) / h, v - 0.5) === true) continue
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
          const c = isRed ? red : typeof kind === 'object' && 'phase' in kind ? warm : kind === 'stairs' ? STAIRS_INK : kind === 'walk' || (typeof kind === 'string' && kind.startsWith('by.')) ? warm : white
          rect(left, bottom, width, height, [value * c[0], value * c[1], value * c[2]], [u, v, -view.z - FAR_LIGHTS.pull, 0])
        }
        // R369 (far-5, 265 to 585: "a small white point hangs in the sky over the pen from everywhere: what is it?"): a street lamp past the fog had nothing under it.
        // Its post stands under its light, and what it lights lies at its foot.
        if (drawn && kind === 'walk' && range > LAMP_POST.from) {
          const value = Math.min(1, (range - LAMP_POST.from) / LAMP_POST.over) * strokes[0]![4]
          for (const p of stemPixels(x, y - 0.3, z, camera as T.PerspectiveCamera, w, h, y - LAMP_POST.metres)) {
            const k = value * (p.foot ? LAMP_POST.pool : LAMP_POST.post), wide = p.foot ? LAMP_POST.wide : 1
            rect(p.x - (wide - 1) / 2, p.y, wide, 1, [k * warm[0], k * warm[1], k * warm[2]], [p.u, p.v, p.depth - JOB_STEM.pull, 1])
          }
        }
        if (drawn) count(typeof kind === 'string' ? kind : 'reflector' in kind ? 'reflector' : 'deck' in kind ? 'deck' : 'on' in kind ? 'doorLamp' : 'handLamp')
      }
      // Look round twenty-four (R157 (1)): the jobs' lights, each whole or not at all by the scene's depth at its middle.
      /** Draws the picture at `at` and gives the print row under its bottom edge, or null when it is not in the frame. */
      const picture = (at: Vec3, value: number, pic: Picture): number | null => {
        view.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse)
        if (view.z >= 0) return null
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        if (Math.abs(projected.x) > 1.3 || Math.abs(projected.y) > 1.3) return null
        const u = (projected.x + 1) / 2
        const v = (projected.y + 1) / 2
        const left = Math.round(u * w - pic.width / 2)
        const top = Math.round(v * h + pic.height / 2)
        if (!inFrame(left, top - pic.height, pic.width, pic.height)) return null
        for (const p of pic.pixels) lit.rect(left + p.x, top - p.y - p.h, p.w, p.h, [value * p.c[0], value * p.c[1], value * p.c[2]], [u, v, -view.z - FAR_LIGHTS.pull, 2])
        return top - pic.height
      }
      // Look round twenty-six (JOB_STEM; stranger U: "A relay 30 m off and one 3 m off look the same"): under each light its
      // mast, dotted from under the light down to its foot on the ground, each pixel hidden by what stands in front of it.
      // Only under a light the frame shows: a light above the frame's top stands over a job near enough to be seen as itself.
      const stem = (at: Vec3, under: number, value: number, c: readonly [number, number, number]): boolean => {
        const pixels = stemPixels(at.x, at.y, at.z, camera as T.PerspectiveCamera, w, h).filter((p) => p.y < under)
        for (const p of pixels) {
          if (!p.foot && p.y % JOB_STEM.every !== 0) continue
          const k = value * JOB_STEM.value
          lit.rect(p.foot ? p.x - (JOB_STEM.foot - 1) / 2 : p.x, p.y, p.foot ? JOB_STEM.foot : 1, 1, [k * c[0], k * c[1], k * c[2]], [p.u, p.v, p.depth - JOB_STEM.pull, 1])
        }
        return pixels.length > 0
      }
      for (const light of jobLights) {
        const value = jobLightValue(light.state, seconds)
        if (value <= 0 || light.near === true) continue
        // Look round twenty-seven (WAY_LIGHT): the way out's light is the helicopter, higher, over the shelter's door.
        const way = light.state === 'way'
        const at = { x: light.at.x, y: way ? WAY_LIGHT.height : JOB_LIGHT.height, z: light.at.z }
        const under = picture(at, value, way ? WAY_OUT : light.state === 'done' ? JOB_LAMP.done : JOB_LAMP.todo)
        if (under === null) continue
        count(`job:${light.state}`)
        if (stem(at, under, value, light.state === 'done' ? STEM_INK.done : STEM_INK.todo)) count('stem')
      }
      // Look round twenty-four (MEND_SIGN): hurt, the lit stations' first-aid signs, drawn as the jobs' lights are.
      const [low, high] = MEND_SIGN.value
      const mendValue = low + (high - low) * (0.5 + 0.5 * Math.cos(2 * Math.PI * MEND_SIGN.hz * seconds))
      for (const at of mends) {
        const under = picture(at, mendValue, MEND_PICTURE)
        if (under === null) continue
        count('mend')
        if (stem(at, under, mendValue, STEM_INK.mend)) count('stem')
      }
      if (lead) {
        const drawn = leadMark(lead, camera as T.PerspectiveCamera, seconds, w, h)
        // Look round twenty-eight (actors' 14:51Z, pack's frame wounded-008: "a marker icon floats over [the fleeing wounded
        // raptor]"): the V over a place is hidden by a living animal that stands nearer than the place across it.
        const mark = drawn && drawn.form === 'v' && behindAnimal(drawn, animals, { x: lead.x, z: lead.z }, camera as T.PerspectiveCamera, w, h) ? null : drawn
        if (mark) {
          count(mark.form === 'v' ? 'chevron' : mark.form)
          // Look round twenty-five (LEAD_HANDOVER): written over the frame with a dark ring, never added to it.
          for (const r of mark.rects) top.rect(r.left - 1, r.bottom - 1, r.w + 2, r.h + 2, LEAD_HANDOVER.outline, [0.5, 0.5, r.depth, 1])
          for (const r of mark.rects) top.rect(r.left, r.bottom, r.w, r.h, r.c, [0.5, 0.5, r.depth, 1])
          if (mark.round) count('rackRound')
        }
      }
      layer.end()
      lit.end()
      top.end()
    },
    dispose() {
      layer.dispose()
      lit.dispose()
      top.dispose()
    },
  }
}

/**
 * Look round twenty-eight (actors' 14:51Z, from pack's frame wounded-008: "a marker icon floats over [the fleeing wounded
 * raptor] and nothing says it was hurt"; round twenty-six stepped the V up clear of the animal, which still sat it on the
 * animal's head): whether a living animal (`animals`, the view's entities) that stands nearer the eye than the place
 * (`place`) covers the V's own point with its frame box. The place is behind the animal then, and the V is hidden by it as
 * a wall would hide the place.
 */
export function behindAnimal(mark: LeadMark, animals: readonly EntityView[], place: { x: number; z: number }, camera: T.PerspectiveCamera, w: number, h: number): boolean {
  camera.updateMatrixWorld()
  const far = Math.hypot(place.x - camera.position.x, place.z - camera.position.z)
  const v = new T.Vector3()
  for (const e of animals) {
    if (!e.asset.startsWith('animal.') || e.clip === 'death') continue
    if (Math.hypot(e.at.x - camera.position.x, e.at.z - camera.position.z) >= far) continue
    const [sx, sy, sz] = assetSpec(e.asset).size.map((n) => n * e.scale) as [number, number, number]
    const [c, s] = [Math.cos(e.facing), Math.sin(e.facing)]
    let [minX, maxX, minY, maxY, behind] = [Infinity, -Infinity, Infinity, -Infinity, false]
    for (const lx of [-sx / 2, sx / 2]) for (const ly of [0, sy]) for (const lz of [-sz / 2, sz / 2]) {
      v.set(e.at.x + lx * c + lz * s, e.at.y + ly, e.at.z - lx * s + lz * c).applyMatrix4(camera.matrixWorldInverse)
      if (v.z >= -camera.near) behind = true
      v.applyMatrix4(camera.projectionMatrix)
      const [x, y] = [((v.x + 1) / 2) * w, ((v.y + 1) / 2) * h]
      ;[minX, maxX, minY, maxY] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minY, y), Math.max(maxY, y)]
    }
    if (!behind && mark.x >= minX && mark.x <= maxX && mark.y >= minY && mark.y <= maxY) return true
  }
  return false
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
  readonly form: 'v' | 'arrow' | 'edge'
  readonly rects: readonly LeadRect[]
  readonly x: number
  readonly y: number
  readonly ux: number
  readonly uy: number
  readonly round: boolean
}

/**
 * The lead's mark frame by frame; it keeps what it drew last: the way its arrow aimed and where it stood.
 *
 * Look round twenty-two (three players at full speed, docs/play/night-local-5 to -7: "The guiding arrow takes three
 * forms."; "The floor arrow sitting right under the rifle and the flare, so 'straight on' looked like 'no arrow'."; "It
 * kept switching sides. When I turned toward it, it moved away."): the lead is one arrow in one place (LEAD_ONE.x, .y,
 * the top's middle, clear of the faces, the shelter's door, the rifle, the hands and the brass row), which turns there
 * to the way to go: up is straight on, as plain as left, right and down for behind (where it beats). It lies flattened
 * (LEAD_ONE.squash) as if on the ground, so up reads as "on", not "look up". Turning toward it does not move it; it
 * turns. The way it aims turns at most LEAD_ONE.swingDegrees a second in the world, so it cannot swap sides inside a
 * second when the walk's next point moves; your own turning turns it at once. For the last stretch (lead.clear, the
 * place in the frame) the arrow goes from its place to over the place, LEAD_ONE.glide print pixels a second, still
 * pointing the way, and stands there as the V pointing down at it (R126's "the V stands only over the place where E or the door
 * works"), in the arrow's colour; it comes back the same way. A rack's lead carries the brass row's round beside it.
 */
export function createLeadMark(downWhileLit: boolean = LEAD_ONE.downWhileLit, handover: number = LEAD_HANDOVER.metres): (lead: Lead, camera: T.PerspectiveCamera, seconds: number, w: number, h: number) => LeadMark | null {
  const view = new T.Vector3()
  const projected = new T.Vector3()
  const forward = new T.Vector3()
  // The world bearing the arrow aims along (radians, atan2 of x and z), where it stands (print pixels), and when.
  let aimYaw: number | null = null
  let at: { x: number; y: number } | null = null
  let last = -Infinity
  // Look round twenty-five (LEAD_HANDOVER): whether the place has taken over from the arrow, and the edge's side (+1 right).
  let handed = false
  let side = 0
  // Look round twenty-five: the V has reached its place and stays on it, however fast the place moves in the frame.
  let pinned = false
  return (lead, camera, seconds, w, h) => {
    const dt = Math.max(0, Math.min(LEAD_ONE.gapSeconds, seconds - last))
    const fresh = seconds - last > LEAD_ONE.gapSeconds
    last = seconds
    if (lead.here) {
      aimYaw = null
      at = null
      handed = false
      side = 0
      pinned = false
      return null
    }
    camera.updateMatrixWorld()
    const eye = camera.position
    const home = { x: ((LEAD_ONE.x + 1) / 2) * w, y: ((LEAD_ONE.y + 1) / 2) * h }
    const metres = Math.hypot(lead.x - eye.x, lead.z - eye.z)
    handed = metres <= handover || (handed && metres <= handover + LEAD_HANDOVER.back)
    // The V's point over the place, when it is in the frame and a straight walk away, or handed over.
    view.set(lead.x, LEAD_POINTER.height, lead.z).applyMatrix4(camera.matrixWorldInverse)
    const off = Math.atan2(view.x, -view.z)
    projected.copy(view).applyMatrix4(camera.projectionMatrix)
    const over = (lead.clear || handed) && view.z < 0 && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1
    const v = over ? edgePointer(projected.x, projected.y) : null
    // Handed over and out of the frame: the edge on its side.
    if (!handed || v) side = 0
    else if (side === 0 || Math.abs(off) < Math.PI - (LEAD_HANDOVER.keepDegrees * Math.PI) / 180) side = off >= 0 ? 1 : -1
    const edge = side === 0 ? null : { x: side > 0 ? w - LEAD_HANDOVER.inset : LEAD_HANDOVER.inset, y: LEAD_HANDOVER.y * h }
    // Look round twenty-four (R157 (4)): while the lit way shows in the frame, the arrow stands down; the V stays.
    const inFrame = (p: { readonly x: number; readonly y: number; readonly z: number }) => {
      view.set(p.x, p.y, p.z).applyMatrix4(camera.matrixWorldInverse)
      if (view.z >= 0) return false
      projected.copy(view).applyMatrix4(camera.projectionMatrix)
      return Math.abs(projected.x) <= 1 - LEAD_ONE.litInset && Math.abs(projected.y) <= 1 - LEAD_ONE.litInset
    }
    if (!v && !edge && downWhileLit && (lead.lit ?? []).some(inFrame)) {
      at = null
      return null
    }
    const target = v ? { x: ((v.x + 1) / 2) * w, y: ((v.y + 1) / 2) * h } : (edge ?? home)
    // The way: turned toward the walk's next point (or the place itself, once clear) at most swingDegrees a second.
    const aim = lead.clear ? lead : lead.toward
    const wanted = Math.atan2(aim.x - eye.x, aim.z - eye.z)
    if (aimYaw === null || fresh) aimYaw = wanted
    else {
      const off = Math.atan2(Math.sin(wanted - aimYaw), Math.cos(wanted - aimYaw))
      const most = (LEAD_ONE.swingDegrees * Math.PI * dt) / 180
      aimYaw += Math.max(-most, Math.min(most, off))
    }
    view.set(eye.x + Math.sin(aimYaw), eye.y, eye.z + Math.cos(aimYaw)).applyMatrix4(camera.matrixWorldInverse)
    const bearing = Math.atan2(view.x, -view.z)
    // Where it stands: glided toward the V's point or home; on the V's point once it has got there.
    if (!v) pinned = false
    if (at === null || fresh || pinned) at = { ...target }
    else {
      const [dx, dy] = [target.x - at.x, target.y - at.y]
      const gap = Math.hypot(dx, dy)
      const step = Math.min(gap, LEAD_ONE.glide * dt)
      if (gap > 0) at = { x: at.x + (dx / gap) * step, y: at.y + (dy / gap) * step }
    }
    const arrived = Math.hypot(target.x - at.x, target.y - at.y) < 0.5
    pinned = v !== null && arrived
    const rects: LeadRect[] = []
    const c = ONE_LEAD.colour
    let round = false
    if (v && arrived) {
      if (lead.kind === 'staffed' || lead.kind === 'rescue') {
        round = lead.kind === 'staffed'
        for (const p of rackRound(at.x, at.y, 0, lead.kind === 'rescue' ? WAY_OUT : ROUND)) rects.push({ left: p.left, bottom: p.bottom, w: p.w, h: p.h, c: p.c, depth: -1e6 })
      }
      for (const [back, across] of chevronCells(leadArm(Math.hypot(lead.x - eye.x, lead.z - eye.z)))) {
        const qx = at.x - across * LEAD_POINTER.step
        const qy = at.y + back * LEAD_POINTER.step
        rects.push({ left: Math.round(qx - LEAD_POINTER.pixels / 2), bottom: Math.round(qy - LEAD_POINTER.pixels / 2), w: LEAD_POINTER.pixels, h: LEAD_POINTER.pixels, c, depth: -1e6 })
      }
      return { form: 'v', rects, x: at.x, y: at.y, ux: 0, uy: -1, round }
    }
    // Gliding to the V or home it still points the way, so it reads the same at any moment; at the edge, out to its side.
    const [ux, uy] = edge ? [side, 0] : [Math.sin(bearing), Math.cos(bearing)]
    const squash = edge ? 1 : LEAD_ONE.squash
    const behind = !v && !edge && Math.abs(bearing) > Math.PI / 2
    // Behind you it beats (stranger C: a still chevron at the side "did not move when I turned 400 px, so for the next 8
    // min I took it for decoration").
    const value = behind && (seconds * LEAD_POINTER.behindHz) % 1 >= 0.5 ? LEAD_POINTER.behindDim : 1
    const tint = [value * c[0], value * c[1], value * c[2]] as const
    // It turns about its middle: its point is half its length out along the way.
    const half = (LEAD_POINTER.headPixels + LEAD_POINTER.shaftPixels) / 2
    const [px, py] = [at.x + ux * half, at.y + uy * half * squash]
    // Look round twenty-two (R152): the lead home carries the way out's sign, as the lead to a rack carries its round.
    if (lead.kind === 'staffed' || lead.kind === 'rescue') {
      round = lead.kind === 'staffed'
      for (const p of rackRound(at.x + (ux > 0 ? -half : half) * 0.6, at.y, ux, lead.kind === 'rescue' ? WAY_OUT : ROUND)) rects.push({ left: p.left, bottom: p.bottom, w: p.w, h: p.h, c: p.c, depth: -1e6 })
    }
    // Look round twenty-six (stranger U: "the white top arrow, which also turns grey"): behind you it blinks out, so it is
    // one white arrow, never a grey one (LEAD_POINTER.behindDim 0).
    if (value > 0) for (const [x, y] of arrowPixels(px, py, ux, uy, squash)) rects.push({ left: x, bottom: y, w: 1, h: 1, c: tint, depth: -1e6 })
    return { form: edge ? 'edge' : 'arrow', rects, x: at.x, y: at.y, ux, uy, round }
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
export function rackRound(x: number, y: number, ux: number, picture: Picture = ROUND): { left: number; bottom: number; w: number; h: number; c: readonly [number, number, number] }[] {
  const side = ux > 0 ? -1 : 1
  const left = Math.round(x + side * LEAD_RACK.gap - (side < 0 ? picture.width : 0))
  const top = Math.round(y + picture.height / 2)
  return picture.pixels.map((p) => ({ left: left + p.x, bottom: top - p.y - p.h, w: p.w, h: p.h, c: p.c }))
}

/** A small picture in print pixels from its top left, colours as 0-1 floats. */
interface Picture {
  readonly pixels: readonly { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly c: readonly [number, number, number] }[]
  readonly width: number
  readonly height: number
}

/**
 * Look round twenty-two (R152: "the way out is one picture (the shelter's sign)"): the lead home carries the corner
 * sign's helicopter (art/wayout's `wayOutPicture`, its own paths and colours) on its dark plate, one print pixel to a
 * pixel of the kit's, so the arrow, the corner and the shelter's board show one thing.
 */
export const WAY_OUT: Picture = (() => {
  const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const svg = wayOutPicture(1, 0).svg
  const plate = /<rect[^>]*fill="(#[0-9a-f]{6})"/.exec(svg)![1]!
  const [, d, fill] = /<path d="([^"]+)" fill="(#[0-9a-f]{6})"/.exec(svg)!
  const shapes = pathPolygons(d!)
  const [width, height] = WAY_OUT_SIGN.plate
  const pixels: Picture['pixels'][number][] = [{ x: 0, y: 0, w: width, h: height, c: rgb(plate) }]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // The kit draws the helicopter one pixel in from the plate's edge (its translate(2 2) on a 2-pixel stroke).
      if (evenOdd(shapes, x - 1 + 0.5, y - 1 + 0.5)) pixels.push({ x, y, w: 1, h: 1, c: rgb(fill!) })
    }
  }
  return { pixels, width, height }
})()

/**
 * Look round twenty-four (R157 (1)): a job light's brightness by its state at `seconds`: the next pulses, a job left once the
 * door is open is dark. Look round twenty-seven: the way out's light pulses as the next job's did.
 */
export function jobLightValue(state: JobLight['state'], seconds: number): number {
  const J = JOB_LIGHT
  if (state === 'off') return 0
  if (state === 'todo') return J.todo
  if (state === 'done') return J.done
  return J.next[0] + (J.next[1] - J.next[0]) * (0.5 + 0.5 * Math.cos(2 * Math.PI * J.hz * seconds))
}

/**
 * Look round twenty-four (R157 (1): "the sign's lamp, the map's lamp and the light in the world are the same colour and
 * shape"): the kit's job lamp (wayOutLamp, its 16-pixel grid) JOB_LIGHT.pixels print pixels square, not done and done,
 * each pixel the colour of the last of its paths that covers its middle.
 */
export const JOB_LAMP: { readonly todo: Picture; readonly done: Picture } = (() => {
  const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const of = (on: boolean): Picture => {
    const layers: { shapes: [number, number][][]; c: [number, number, number] }[] = []
    wayOutLamp((d, colour) => layers.push({ shapes: pathPolygons(d), c: rgb(colour) }), on)
    const n = JOB_LIGHT.pixels
    const pixels: Picture['pixels'][number][] = []
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const at = [(x + 0.5) * (16 / n), (y + 0.5) * (16 / n)] as const
        const top = layers.findLast((l) => evenOdd(l.shapes, at[0], at[1]))
        if (top) pixels.push({ x, y, w: 1, h: 1, c: top.c })
      }
    return { pixels, width: n, height: n }
  }
  return { todo: of(false), done: of(true) }
})()

const hexRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
/** Look round twenty-six (JOB_STEM): a mast takes its light's rim colour: the job lamp's bezel, the first-aid sign's green. */
const STEM_INK = { todo: hexRgb(JOB_LAMP_INK.todo.bezel), done: hexRgb(JOB_LAMP_INK.done.bezel), mend: hexRgb(MEND_SIGN.green) } as const

/**
 * Look round twenty-six (JOB_STEM): the print pixels of a light's mast from (x, top, z) straight down to its foot on the
 * ground, as `camera` sees them in a frame `w` by `h`: each pixel once, from the foot up, with where it stands in the frame
 * (`u`, `v`, 0 to 1) and its depth along the look in metres; the foot's own pixel marked, when the foot is in front of
 * the eye. Nothing behind the eye; nothing off the frame.
 */
export function stemPixels(x: number, top: number, z: number, camera: T.PerspectiveCamera, w: number, h: number, bottom = 0): { x: number; y: number; u: number; v: number; depth: number; foot: boolean }[] {
  camera.updateMatrixWorld()
  const near = camera.near * 1.5
  const foot = new T.Vector3(x, bottom, z).applyMatrix4(camera.matrixWorldInverse)
  const head = new T.Vector3(x, top, z).applyMatrix4(camera.matrixWorldInverse)
  if (foot.z > -near && head.z > -near) return []
  const clipped = (p: T.Vector3, q: T.Vector3) => (p.z <= -near ? p.clone() : p.clone().lerp(q, (-near - p.z) / (q.z - p.z)))
  const [a, b] = [clipped(foot, head), clipped(head, foot)]
  const at = (v: T.Vector3) => {
    const n = v.clone().applyMatrix4(camera.projectionMatrix)
    return { u: (n.x + 1) / 2, v: (n.y + 1) / 2 }
  }
  const [pa, pb] = [at(a), at(b)]
  const steps = Math.min(4000, Math.ceil(4 * Math.hypot((pb.u - pa.u) * w, (pb.v - pa.v) * h)) + 8)
  const out: { x: number; y: number; u: number; v: number; depth: number; foot: boolean }[] = []
  const seen = new Set<number>()
  const v = new T.Vector3()
  for (let i = 0; i <= steps; i++) {
    v.copy(a).lerp(b, i / steps)
    const q = at(v)
    const [px, py] = [Math.floor(q.u * w), Math.floor(q.v * h)]
    if (px < 0 || py < 0 || px >= w || py >= h || seen.has(py * w + px)) continue
    seen.add(py * w + px)
    out.push({ x: px, y: py, u: q.u, v: q.v, depth: -v.z, foot: i === 0 && foot.z <= -near })
  }
  return out
}

/** Look round twenty-four (MEND_SIGN): the first-aid sign, a white cross on a green plate, in print pixels from its top left. */
export const MEND_PICTURE: Picture = (() => {
  const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const { pixels: n, cross, arm } = MEND_SIGN
  const [green, white] = [rgb(MEND_SIGN.green), rgb(MEND_SIGN.white)]
  const [from, mid] = [(n - cross) / 2, (n - arm) / 2]
  return {
    pixels: [
      { x: 0, y: 0, w: n, h: n, c: green },
      { x: from, y: mid, w: cross, h: arm, c: white },
      { x: mid, y: from, w: arm, h: cross, c: white },
    ],
    width: n,
    height: n,
  }
})()

/** An svg path of M, H, V, L and Z (absolute) as its closed polygons. */
function pathPolygons(d: string): [number, number][][] {
  const out: [number, number][][] = []
  let at: [number, number] = [0, 0]
  for (const [, op, args] of d.matchAll(/([MHVLZ])([^MHVLZ]*)/g)) {
    const n = args!.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (op === 'M') out.push([(at = [n[0]!, n[1]!])])
    else if (op === 'H') out.at(-1)!.push((at = [n[0]!, at[1]]))
    else if (op === 'V') out.at(-1)!.push((at = [at[0], n[0]!]))
    else if (op === 'L') out.at(-1)!.push((at = [n[0]!, n[1]!]))
  }
  return out
}

function evenOdd(polygons: readonly (readonly [number, number])[][], x: number, y: number): boolean {
  let inside = false
  for (const p of polygons) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i]!
      const [xj, yj] = p[j]!
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
  }
  return inside
}

type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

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
 * whose middles it covers, so it stays solid at any angle (squares stepped along a slant broke it into a splat). Look
 * round twenty-two: `squash` flattens it top to bottom, as if it lay on the ground.
 */
export function arrowPixels(px: number, py: number, ux: number, uy: number, squash = 1): [number, number][] {
  const P = LEAD_POINTER
  const reach = P.headPixels + P.shaftPixels
  const out: [number, number][] = []
  for (let y = Math.floor(py - reach); y <= Math.ceil(py + reach); y++)
    for (let x = Math.floor(px - reach); x <= Math.ceil(px + reach); x++) {
      const [dx, dy] = [x + 0.5 - px, (y + 0.5 - py) / squash]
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
