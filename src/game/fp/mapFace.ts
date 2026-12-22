/**
 * Unit `fp-view`. The map in your hands (R42, R56): the builder's own picture of the park by day
 * (src/game/builder/parkPicture.ts, its isometric camera and day inks) on map paper, on the face of
 * the held `fp.map`; what differs from the park as built in blue ink; held a while, a circle grows
 * over where you are and shows it larger as it closes. No typed text. Drawn from the HUD's
 * `MapView`, numbers in MAP_FACE (src/core/data/look.ts). Without the builder's picture (a scenery
 * with no plan) the ground is drawn cell by cell in the same inks.
 */
import * as T from 'three'
import type { FirstPersonView, JobsView, MapGround, MapView, PlaceShape } from '../../contract/view.ts'
import type { MapNightView } from '../../contract/way.ts'
import { bearingShapes, MARK_INK, MARK_TINT, pencilBearing, pencilLoop, pencilPlace, pencilRing, pencilSign, relayInk, RING, wayOutInk, type Projection } from '../../assets/looks/brochure/index.ts'
import { MAP } from '../../core/data/breach.ts'
import { MAP_FACE, ONE_LEAD, PENCIL, SOCKETS } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { forward } from '../../core/geom/vec2.ts'

const F = MAP_FACE
const INK: Readonly<Record<MapGround, string>> = F.ground

/** The builder's picture of the park and where a ground point in world metres lies on it, 0 to 1 from the top left. */
export interface Picture {
  readonly canvas: HTMLCanvasElement
  toPicture(x: number, z: number): { u: number; v: number }
  /** The land world: the ground the sheet shows, world metres, in place of the whole park as built (`fitted`). */
  readonly frame?: { readonly min: { readonly x: number; readonly z: number }; readonly max: { readonly x: number; readonly z: number } }
}

export interface MapFace {
  /** Puts the map's picture on the `face` mesh of an `fp.map` instance. */
  attach(root: T.Object3D): void
  /** Draws `map` on the face; cheap when nothing shown has changed. `pair`: the job on the board pulsing with its socket (sockets.ts createPairing). */
  draw(map: MapView, pair?: { readonly board: number; readonly k: number } | null): void
  /**
   * R95(d): the places a refused press waits for (site cells) pulse once, the next time the map is up. R126 (b):
   * from a dead station, a line is inked from it to each, there until that relay is on.
   */
  ask(refused: NonNullable<FirstPersonView['refused']>): void
  /** The face as drawn, before the coarser sheet, for the look tools; under the map's night the sheet with the pencil on it. */
  readonly canvas: HTMLCanvasElement
  /** Look round twenty-nine: where a ground point (world metres) lies on the sheet, in its pixels, for the look tools (map-read.ts). */
  onSheet(x: number, z: number): readonly [number, number]
  /** Round twelve: what the last draw put within the grown circle's radius of you on the paper (`knotOf`), for the look tools. */
  knot(): readonly KnotItem[]
  /** home/paper-map (R240): the printed map of src/game/paper shown on this face from now on, as the pinboard's and the scene's paper; the raised map is that module's own. */
  printed(sheet: HTMLCanvasElement): void
  dispose(): void
}

/** `picture` is asked for on the first draw (it renders once); `metres` is a site cell's side. */
export function createMapFace(picture: () => Picture | null, metres: number): MapFace {
  const canvas = document.createElement('canvas')
  canvas.width = F.pixels[0]
  canvas.height = F.pixels[1]
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  // R102: the paper the hand holds, the drawn face copied once with no smoothing onto a coarser sheet and shown nearest.
  const sheet = document.createElement('canvas')
  sheet.width = F.sheet[0]
  sheet.height = F.sheet[1]
  const sheetCtx = sheet.getContext('2d')!
  sheetCtx.imageSmoothingEnabled = false
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.minFilter = T.NearestFilter
  texture.magFilter = T.NearestFilter
  texture.generateMipmaps = false
  texture.anisotropy = 1
  const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
  const W = canvas.width
  const H = canvas.height
  const margin = F.margin
  // The cell-by-cell fallback's scale: the whole site inside the margin.
  const px = Math.min((W - 2 * margin) / SITE.width, (H - 2 * margin) / SITE.height)
  const grid = { px, x0: (W - px * SITE.width) / 2, y0: (H - px * SITE.height) / 2 }
  let pic: Picture | null | undefined
  let shown = ''
  let knot: readonly KnotItem[] = []
  // Look round twenty-nine: the last draw was the map's night's (the pencil is on the sheet, not the face).
  let pencilled = false
  let print: HTMLCanvasElement | null = null
  // R95(d): what a refused press waits for, and when (on the map's raised clock) its pulse began.
  let asked: { cells: readonly { readonly x: number; readonly y: number }[]; from: number | null } | null = null
  // R126 (b): the dead stations asked at, each with the relay that wakes it.
  const links: { from: { readonly x: number; readonly y: number }; to: { readonly x: number; readonly y: number } }[] = []

  // R42: the part of the builder's picture the park stands on, at the face's shape (`fitted`).
  let crop = { x: 0, y: 0, w: 1, h: 1 }
  /** A point of the site in canvas pixels: on the builder's picture, or on the fallback's grid. */
  const at = (cx: number, cy: number): [number, number] => (pic ? onFace(pic, crop, metres)(cx, cy) : [grid.x0 + cx * grid.px, grid.y0 + cy * grid.px])
  /** The builder's picture, its park filling the paper. */
  const paint = (): void => {
    if (!pic) return
    const { width, height } = pic.canvas
    // R102: the source's edges on whole texels, so no texel is split between two of the face's pixels.
    const [sx, sy] = [Math.round(crop.x * width), Math.round(crop.y * height)]
    const [sw, sh] = [Math.round((crop.x + crop.w) * width) - sx, Math.round((crop.y + crop.h) * height) - sy]
    ctx.drawImage(pic.canvas, sx, sy, sw, sh, margin, margin, W - 2 * margin, H - 2 * margin)
  }

  return {
    attach(root) {
      root.traverse((o) => {
        if (!(o instanceof T.Mesh) || o.name !== 'face') return
        // The face's own UVs point into the look's sheet; ours span the quad once.
        const geometry = (o.geometry as T.BufferGeometry).clone()
        geometry.computeBoundingBox()
        const box = geometry.boundingBox!
        const pos = geometry.getAttribute('position') as T.BufferAttribute
        const uv = new Float32Array(pos.count * 2)
        for (let i = 0; i < pos.count; i++) {
          uv[2 * i] = (pos.getX(i) - box.min.x) / (box.max.x - box.min.x)
          uv[2 * i + 1] = (pos.getY(i) - box.min.y) / (box.max.y - box.min.y)
        }
        geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
        o.geometry = geometry
        o.material = material
      })
    },
    draw(map, pair = null) {
      if (print) return
      if (pic === undefined) {
        pic = picture()
        if (pic) crop = fitted(pic, map, metres, (W - 2 * margin) / (H - 2 * margin))
      }
      // Look round twenty-nine (08 sections 2.3 to 2.5, R174): under the map's night the paper is the park as built, untouched
      // by the night, and the character's pencil on it: the bearing, the rings and their crosses, the racks when asked for.
      if (map.way) {
        const night = map.way
        const key = JSON.stringify(['way', pencilKey(map, night)])
        if (key === shown) return
        shown = key
        pencilled = true
        knot = []
        ctx.fillStyle = F.paper
        ctx.fillRect(0, 0, W, H)
        if (pic) paint()
        else cells(ctx, map, grid)
        sheetCtx.drawImage(canvas, 0, 0, sheet.width, sheet.height)
        const [kx, ky] = [sheet.width / W, sheet.height / H]
        const onSheet: Projection = (x, z) => {
          const [fx, fy] = at(x / metres, z / metres)
          return [fx * kx, fy * ky]
        }
        shoreline(sheetCtx, onSheet, map.ground, metres)
        blockLines(sheetCtx, onSheet, night.blocks, metres)
        hatchMarks(sheetCtx, onSheet, night.hatches ?? [], metres)
        drawPencil(sheetCtx, onSheet, map, night, metres)
        texture.needsUpdate = true
        return
      }
      const grow = map.circle ? Math.min(1, Math.max(0, (map.raisedSeconds - MAP.circleAfterSeconds) / F.circleGrowSeconds)) : 0
      const me = map.markers.find((m) => m.kind === 'player')
      // The pulse runs once over F.pulseSeconds of the map being up; lowered part way, it starts again next time.
      if (asked && map.raisedSeconds > 0 && (asked.from === null || map.raisedSeconds < asked.from)) asked.from = map.raisedSeconds
      const beat = asked?.from != null ? (map.raisedSeconds - asked.from) / F.pulseSeconds : null
      if (beat !== null && beat >= 1) asked = null
      // Look round twenty-two (SOCKET_PAIR): a job pulses with its socket in the corner.
      const paired = pair ? map.markers.filter((m) => m.board === pair.board).map((m) => ({ x: m.x, y: m.y })) : []
      // In the red the corner's socket is ringed with, so the two read as one.
      const pulsing = paired.length > 0 ? { cells: paired, k: pair!.k, colour: SOCKETS.fresh } : asked && beat !== null && beat < 1 ? { cells: asked.cells, k: beat } : null
      const dead = map.markers.filter((m) => m.kind === 'relay')
      const inked = links.filter((l) => dead.some((m) => same(m, l.to)))
      const lead = leadCell(map, metres)
      const key = JSON.stringify([lead && [lead.x.toFixed(1), lead.y.toFixed(1)], map.shelter?.jobs.jobs.map((j) => j.done) ?? null, pulsing && pulsing.k.toFixed(2), inked.length, map.notes.length, map.circle && [map.circle.x.toFixed(2), map.circle.y.toFixed(2)], grow.toFixed(2), map.facing.toFixed(2), me && [me.x.toFixed(1), me.y.toFixed(1)], map.refuge ?? null])
      if (key === shown) return
      shown = key
      if (me) knot = knotOf(map, at, me, circleOf(at, me, 1, metres).r)
      ctx.fillStyle = F.paper
      ctx.fillRect(0, 0, W, H)
      if (pic) paint()
      else cells(ctx, map, grid)
      // A note is about a site cell across on the paper, so the broken command center reads at a glance.
      const [ox, oy] = at(0, 0)
      const [ux, uy] = at(1, 0)
      const ink = Math.max(F.noteMin, Math.hypot(ux - ox, uy - oy) * F.noteCells)
      // The fourth night: the notes faint and first, the route over them, you over both (the wedge is see-through, so the route still shows in it).
      // Before the circle, you on the whole map from the first frame it is up: the wedge's fill under the
      // route, its outline and the dot over it, so the route's first stop is never hidden in the wedge.
      const open = me && !(map.circle && grow > 0) ? (part: 'under' | 'over') => you(ctx, part, ...at(me.x, me.y), (yaw) => paperHeading(at, me, yaw), map.facing, F.wedgeOpenPixels, F.wedgeLine) : null
      inkLayers(ctx, map, at, ink, F.noteLine, inked, pulsing, open, lead, me ?? null)
      if (map.refuge) refugeLamp(ctx, ...at(map.refuge.x, map.refuge.y), ink * F.refugeCells, F.noteLine)
      if (map.circle && grow > 0) {
        const c = map.circle
        const { r, near, px0, py0, cx, cy, blot } = circleOf(at, c, grow, metres)
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.clip()
        // The same map again, `near` times larger about where you are.
        ctx.translate(cx, cy)
        ctx.scale(near, near)
        ctx.translate(-px0, -py0)
        ctx.fillStyle = F.paper
        ctx.fillRect(px0 - r / near, py0 - r / near, (2 * r) / near, (2 * r) / near)
        if (pic) paint()
        else cells(ctx, map, grid)
        // You, and the way you face through the paper's own projection (paperHeading): the relay you
        // are walking to lies in front of you, inside the see-through wedge.
        const held = (part: 'under' | 'over') => you(ctx, part, px0, py0, (yaw) => paperHeading(at, c, yaw), map.facing, (r * F.wedgeShare) / near, F.wedgeLine / near)
        inkLayers(ctx, map, at, ink / near, F.noteLine / near, inked, pulsing, held, lead, me ?? null)
        if (map.refuge) refugeLamp(ctx, ...at(map.refuge.x, map.refuge.y), (ink * F.refugeCells) / near, F.noteLine / near)
        ctx.restore()
        ctx.lineWidth = 3
        ctx.strokeStyle = F.line
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
        // Round twelve (stranger H, finding 13: "the map's zoom circle had covered the 3 and 4 marks, so I believed it
        // had" counted): an errand still to do that the circle covers on the paper, and cannot show inside it, is its
        // blot and its number on the rim the way it lies, so no numbered mark is ever hidden.
        // Round fifteen: each such job is its place's shape astride the rim the way it lies, on a paper halo, and jobs that
        // lie the same way step aside along the rim so each can be counted (the coordinator's heap of five round the lab).
        const w = ink * F.shapeCells
        let rim = rimErrands(map.markers, at, { r, near, px0, py0, cx, cy }).map((m) => ({ shape: m.shape, a: Math.atan2(m.uy, m.ux) }))
        for (let pass = 0; pass < 4; pass++) {
          const spread = stepAside(rim.map((m) => [cx + Math.cos(m.a) * r, cy + Math.sin(m.a) * r] as const), w * F.shapeApart)
          rim = rim.map((m, k) => ({ ...m, a: Math.atan2(spread[k]![1] - cy, spread[k]![0] - cx) }))
        }
        // Look round twenty-two (art/wayout): each job is the kit's relay lamp, unlit, as the corner's sign shows it.
        for (const m of rim) relayInk(ctx, cx + Math.cos(m.a) * r, cy + Math.sin(m.a) * r, w)
        // Round fifteen: the station the big one's call lights, when the circle covers it and cannot show it, astride the
        // rim the way it lies, over the rim's other marks (the route's own station's among them).
        const lit = map.refuge && rimPlace(map.refuge, at, { r, near, px0, py0, cx, cy })
        if (lit) refugeLamp(ctx, lit.x + lit.ux * ink * F.refugeCells * 0.3, lit.y + lit.uy * ink * F.refugeCells * 0.3, ink * F.refugeCells, F.noteLine)
        const door = map.shelter && doorOverCircle(map.shelter, at, { r, near, px0, py0, cx, cy })
        if (door) wayOutInk(ctx, door.x, door.y, ink * F.shapeCells * F.doorShapes)
      }
      sheetCtx.drawImage(canvas, 0, 0, sheet.width, sheet.height)
      texture.needsUpdate = true
    },
    ask({ waitingFor, station }) {
      if (waitingFor.length > 0) asked = { cells: waitingFor, from: null }
      if (station) for (const to of waitingFor) if (!links.some((l) => same(l.from, station) && same(l.to, to))) links.push({ from: station, to })
    },
    get canvas() {
      return pencilled ? sheet : canvas
    },
    onSheet: (x, z) => {
      const [fx, fy] = at(x / metres, z / metres)
      return [(fx * sheet.width) / W, (fy * sheet.height) / H]
    },
    knot: () => knot,
    printed(from) {
      print = from
      sheetCtx.imageSmoothingEnabled = true
      sheetCtx.imageSmoothingQuality = 'high'
      sheetCtx.fillStyle = F.paper
      sheetCtx.fillRect(0, 0, sheet.width, sheet.height)
      // R265: on the guard post's wall it is the paper it will be in the hands, not a lit sign.
      sheetCtx.filter = 'saturate(.6) brightness(.74)'
      sheetCtx.drawImage(from, 0, 0, sheet.width, sheet.height)
      sheetCtx.filter = 'none'
      texture.needsUpdate = true
    },
    dispose() {
      texture.dispose()
      material.dispose()
    },
  }
}

/**
 * The ink on the paper and you over it: the jobs, the inked links, a pulse, then you whole on top (`you`, null before you are on the map). Look round seventeen (stranger K, x-027 and x-089: "the red
 * arrowhead for me showed in two zooms of four"; a dark-blue claw where it should be): your red fill was drawn under the
 * plan, so wherever the plan's rings and blots met you (by the door, a station, a job) only your outline showed. Now
 * the fill and the outline are drawn last, the fill see-through (MAP_FACE.wedgeAlpha) so a job still shows in it.
 */
export function inkLayers(
  ctx: CanvasRenderingContext2D,
  map: MapView,
  at: (x: number, y: number) => readonly [number, number],
  s: number,
  note: number,
  inked: Parameters<typeof line>[1],
  pulsing: { readonly cells: Parameters<typeof pulse>[1]; readonly k: number; readonly colour?: string } | null,
  you: ((part: 'under' | 'over') => void) | null,
  lead: { readonly x: number; readonly y: number } | null = null,
  me: { readonly x: number; readonly y: number } | null = null,
): void {
  plan(ctx, map, at, s, note)
  line(ctx, inked, at, s, note)
  if (pulsing) pulse(ctx, pulsing.cells, pulsing.k, at, s, note, pulsing.colour)
  const mark = lead && at(lead.x, lead.y)
  if (map.shelter) {
    // Look round twenty (stranger O: the H card "sits on the map and covers the place I stand and the line I was meant
    // to follow"): the door stands aside, on a blue lead to its place, from you and from the next job (doorAside).
    const w = s * F.shapeCells * F.doorShapes
    const place = at(map.shelter.x, map.shelter.y)
    const keep = [...(me ? [at(me.x, me.y)] : []), ...(mark ? [mark] : [])]
    const door = doorAside(place, w * F.wayOutHalo[0], w * F.wayOutHalo[1], keep, s * F.shapeCells * F.doorKeep)
    if (door[0] !== place[0] || door[1] !== place[1]) {
      ctx.strokeStyle = F.blue
      ctx.lineWidth = note
      ctx.beginPath()
      ctx.moveTo(place[0], place[1])
      ctx.lineTo(door[0], door[1])
      ctx.stroke()
    }
    wayOutInk(ctx, door[0], door[1], w)
  }
  // Look round twenty (stranger O: "Nothing on the map marks the job still to do"): the next job, the one the night's
  // lead names, under the lead's own chevron in its own colour.
  if (mark) leadChevron(ctx, mark[0], mark[1], s * F.shapeCells * F.leadMark, note)
  you?.('under')
  you?.('over')
}

/** Look round twenty: the place the night's one lead names (MapView.leads, as lead.ts takes it), in site cells; null for none. */
export function leadCell(map: MapView, metres: number): { x: number; y: number } | null {
  const l = map.leads?.find((p) => p.why !== 'other') ?? map.leads?.[0]
  return l ? { x: l.at.x / metres, y: l.at.z / metres } : null
}

/**
 * Look round twenty: where the shelter's door, `w` by `h` paper pixels, stands so that no point of `keep` (you, the next
 * job) lies within `margin` of it: at its place when none does, else moved straight away from the nearest such point
 * until all are clear (by whole steps of a tenth of its width, at most four widths).
 */
export function doorAside(place: readonly [number, number], w: number, h: number, keep: readonly (readonly [number, number])[], margin: number): readonly [number, number] {
  const covers = (x: number, y: number) => keep.some(([kx, ky]) => Math.abs(kx - x) < w / 2 + margin && Math.abs(ky - y) < h / 2 + margin)
  if (!covers(place[0], place[1])) return place
  const near = keep.reduce((a, b) => (Math.hypot(a[0] - place[0], a[1] - place[1]) <= Math.hypot(b[0] - place[0], b[1] - place[1]) ? a : b))
  let [ux, uy] = [place[0] - near[0], place[1] - near[1]]
  const d = Math.hypot(ux, uy)
  ;[ux, uy] = d > 1e-6 ? [ux / d, uy / d] : [0, -1]
  for (let k = 1; k <= 40; k++) {
    const [x, y] = [place[0] + ux * k * w * 0.1, place[1] + uy * k * w * 0.1]
    if (!covers(x, y)) return [x, y]
  }
  return [place[0] + ux * 4 * w, place[1] + uy * 4 * w]
}

/** The lead's chevron on the paper: a V pointing down at (`x`, `y`), `w` wide, in ONE_LEAD's colour on a dark rim. */
function leadChevron(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, line: number): void {
  const [r, g, b] = ONE_LEAD.colour.map((c) => Math.round(c * 255))
  ctx.save()
  ctx.lineJoin = 'miter'
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y - w * 0.9)
  ctx.lineTo(x, y - w * 0.25)
  ctx.lineTo(x + w / 2, y - w * 0.9)
  ctx.strokeStyle = '#000'
  ctx.lineWidth = line * 5
  ctx.stroke()
  ctx.strokeStyle = `rgb(${r},${g},${b})`
  ctx.lineWidth = line * 2.6
  ctx.stroke()
  ctx.restore()
}

/** Round twelve: one thing the map draws, and how far it lies on the paper from you, in face pixels. */
export interface KnotItem {
  readonly what: string
  readonly pixels: number
}

/**
 * Round twelve (round eleven's report: "the map round the player is a knot"; stranger H: the zoom circle covered
 * marks 3 and 4): everything the map draws whose place on the paper lies within `r` face pixels of you (`me`,
 * site cells), nearest first: the blue-ink notes, the route's stops and the bends of its legs, the errands by
 * number, where you will wake, what the night supplied, and the packs a leg bends round.
 */
export function knotOf(map: MapView, at: (x: number, y: number) => readonly [number, number], me: { readonly x: number; readonly y: number }, r: number): KnotItem[] {
  const [mx, my] = at(me.x, me.y)
  const out: KnotItem[] = []
  const put = (what: string, p: { readonly x: number; readonly y: number }) => {
    const [x, y] = at(p.x, p.y)
    const d = Math.hypot(x - mx, y - my)
    if (d <= r) out.push({ what, pixels: Math.round(d) })
  }
  for (const m of map.markers) if (m.board !== undefined) put(`errand:${m.board}${m.kind === 'relayOn' ? ':done' : ''}`, m)
  return out.sort((a, b) => a.pixels - b.pixels)
}

/** R95(d): a ring in the route's ink round each place, growing from a relay's blot and fading as `k` goes 0 to 1. */
const same = (a: { readonly x: number; readonly y: number }, b: { readonly x: number; readonly y: number }): boolean => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6

/** R126 (b): a dashed blue line from each dead station asked at to the relay that wakes it. */
function line(ctx: CanvasRenderingContext2D, links: readonly { readonly from: { readonly x: number; readonly y: number }; readonly to: { readonly x: number; readonly y: number } }[], at: (x: number, y: number) => readonly [number, number], s: number, note: number): void {
  if (links.length === 0) return
  ctx.save()
  ctx.strokeStyle = F.blue
  ctx.lineWidth = note * F.routeLine
  ctx.setLineDash([s * F.linkDash, s * F.linkDash])
  ctx.beginPath()
  for (const { from, to } of links) {
    ctx.moveTo(...at(from.x, from.y))
    ctx.lineTo(...at(to.x, to.y))
  }
  ctx.stroke()
  ctx.restore()
}

function pulse(ctx: CanvasRenderingContext2D, cells: readonly { readonly x: number; readonly y: number }[], k: number, at: (x: number, y: number) => readonly [number, number], s: number, note: number, colour: string = F.blue): void {
  ctx.save()
  ctx.strokeStyle = colour
  ctx.lineWidth = note * F.routeLine * (colour === F.blue ? 1 : 2)
  ctx.globalAlpha = 1 - k
  ctx.beginPath()
  for (const c of cells) {
    const [x, y] = at(c.x, c.y)
    const r = s * (F.relayMark + k * F.pulseGrow)
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, Math.PI * 2)
  }
  ctx.stroke()
  ctx.restore()
}

/**
 * Where a site cell lands on the face's canvas (`MAP_FACE.pixels`): through the builder's picture
 * `pic` (its own camera's projection), the part `crop` of it cut out inside the margin. `metres` is a
 * site cell's side.
 */
export function onFace(pic: Picture, crop: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }, metres: number): (x: number, y: number) => [number, number] {
  const [W, H] = F.pixels
  const margin = F.margin
  return (cx, cy) => {
    const { u, v } = pic.toPicture(cx * metres, cy * metres)
    return [margin + ((u - crop.x) / crop.w) * (W - 2 * margin), margin + ((v - crop.y) / crop.h) * (H - 2 * margin)]
  }
}

/**
 * R56, the second stranger's night: how many times larger the circle draws the map round you, so that
 * `MAP_FACE.circleCells` across and down fill its radius `r`; one zoom every time it opens, whatever the
 * rules' closing circle says. `at` puts a site cell on the face's canvas.
 */
export function circleZoom(at: (x: number, y: number) => readonly [number, number], you: { readonly x: number; readonly y: number }, r: number): number {
  const [px, py] = at(you.x, you.y)
  const [ex, ey] = at(you.x + MAP_FACE.circleCells, you.y)
  const [sx, sy] = at(you.x, you.y + MAP_FACE.circleCells)
  const spread = (Math.hypot(ex - px, ey - py) + Math.hypot(sx - px, sy - py)) / 2
  return r / Math.max(1e-6, spread)
}

/**
 * The circle as drawn when it has grown `grow` (0 to 1) over you at `you` (site cells): its radius `r`
 * and centre `cx, cy` on the face (kept on the paper), its zoom `near`, where you are on the unzoomed
 * paper `px0, py0`, and the relay's blot inside it, `blot` face pixels across its radius: the use
 * range (`MAP_FACE.circleBlotMetres`) at the circle's scale, so the dot reaches the blot only when the
 * relay is in reach (round seven: at the old size the dot sat on the blot 42 m out).
 */
export function circleOf(at: (x: number, y: number) => readonly [number, number], you: { readonly x: number; readonly y: number }, grow: number, metres: number): { r: number; near: number; px0: number; py0: number; cx: number; cy: number; blot: number } {
  const [W, H] = F.pixels
  const r = F.circleShare * H * (0.35 + 0.65 * grow)
  const [px0, py0] = at(you.x, you.y)
  const near = circleZoom(at, you, r)
  return { r, near, px0, py0, cx: Math.min(W - r - 2, Math.max(r + 2, px0)), cy: Math.min(H - r - 2, Math.max(r + 2, py0)), blot: (r / F.circleCells) * (F.circleBlotMetres / metres) }
}

/**
 * Round seven's "the dot sits on the blot 42 m out": the face pixels between your dot's edge and the
 * first relay's blot's edge in the grown circle (negative where they overlap), and between their
 * centres, with you at `you` and the relay at `relay` (site cells).
 */
export function dotToBlot(at: (x: number, y: number) => readonly [number, number], you: { readonly x: number; readonly y: number }, relay: { readonly x: number; readonly y: number }, metres: number): { apart: number; gap: number; inCircle: boolean } {
  const { r, near, px0, py0, blot } = circleOf(at, you, 1, metres)
  const [sx, sy] = at(relay.x, relay.y)
  const apart = Math.hypot(sx - px0, sy - py0) * near
  return { apart, gap: apart - blot - dotRadius(r * F.wedgeShare, F.wedgeLine), inCircle: apart <= r }
}

/** The red dot's radius for a wedge `length` long drawn with strokes `line` wide. */
const dotRadius = (length: number, line: number): number => Math.max(line * 1.2, length * 0.12)

/**
 * R42: the share of the builder's picture (0 to 1 from the top left) that the park as built stands on:
 * its walk, roads, pens and buildings and every place the map marks, `MAP_FACE.fitCells` round them,
 * widened to the face's `aspect` about its middle and kept inside the picture. The picture frames the
 * whole site; the park sits small in its field until it is cut out like this.
 */
export function fitted(pic: Picture, map: MapView, metres: number, aspect: number): { x: number; y: number; w: number; h: number } {
  const xs: number[] = []
  const ys: number[] = []
  map.ground.forEach((g, i) => {
    if (g === 'walk' || g === 'road' || g === 'pen' || g === 'building') xs.push(i % SITE.width) && ys.push(Math.floor(i / SITE.width))
  })
  for (const m of map.markers) if (m.kind !== 'player' && m.kind !== 'territory' && m.kind !== 'pack') xs.push(Math.floor(m.x)) && ys.push(Math.floor(m.y))
  if (xs.length === 0) return { x: 0, y: 0, w: 1, h: 1 }
  const pad = F.fitCells
  const [x0, x1, y0, y1] = pic.frame
    ? [pic.frame.min.x / metres, pic.frame.max.x / metres, pic.frame.min.z / metres, pic.frame.max.z / metres]
    : [Math.min(...xs) - pad, Math.max(...xs) + 1 + pad, Math.min(...ys) - pad, Math.max(...ys) + 1 + pad]
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => pic.toPicture(x! * metres, y! * metres))
  const us = corners.map((c) => c.u)
  const vs = corners.map((c) => c.v)
  const { width, height } = pic.canvas
  // In picture pixels, so the shape is the shape seen.
  let w = (Math.max(...us) - Math.min(...us)) * width
  let h = (Math.max(...vs) - Math.min(...vs)) * height
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  w = Math.min(w, width)
  h = Math.min(h, height)
  const cx = ((Math.max(...us) + Math.min(...us)) / 2) * width
  const cy = ((Math.max(...vs) + Math.min(...vs)) / 2) * height
  const x = Math.min(width - w, Math.max(0, cx - w / 2))
  const y = Math.min(height - h, Math.max(0, cy - h / 2))
  return { x: x / width, y: y / height, w: w / width, h: h / height }
}

/** The park cell by cell, in the builder's day inks, when there is no picture of it. */
function cells(ctx: CanvasRenderingContext2D, map: MapView, f: { readonly px: number; readonly x0: number; readonly y0: number }): void {
  const { px, x0, y0 } = f
  map.ground.forEach((g, i) => {
    ctx.fillStyle = INK[g]
    // A hair over a cell, so no paper shows between neighbours.
    ctx.fillRect(x0 + (i % SITE.width) * px, y0 + Math.floor(i / SITE.width) * px, px + 0.6, px + 0.6)
  })
  ctx.lineWidth = Math.max(1.5, px * 0.08)
  ctx.strokeStyle = F.line
  for (const p of map.pens) ctx.strokeRect(x0 + p.x * px, y0 + p.y * px, p.side * px, p.side * px)
}

/**
 * The jobs on the paper (05 section 2): each job inked with its place's shape, the same shape its socket takes on the
 * shelter's door, crossed once pulled. Look round twenty-one (stranger P: "the thick blue line", "the circle-with-flag
 * mark" and the other blue ink "never learned"): a mark stays on the paper only if it is the picture of a thing the
 * night shows; the man's route (R79, R88), its rings and claws, where you will wake, what the night supplied and the
 * notes are no longer inked.
 */
function plan(ctx: CanvasRenderingContext2D, map: MapView, at: (x: number, y: number) => readonly [number, number], s: number, note: number): void {
  const line = note * F.routeLine
  const halo = line * (1 + 2 * F.routeHalo)
  const jobs = map.markers.flatMap((m) => (m.board === undefined ? [] : [{ board: m.board, done: m.kind === 'relayOn', where: at(m.x, m.y), shape: m.shape ?? 'lever' }]))
  // Shapes that would lie on one another step aside (the coordinator's look at candidate 9a5c0cb8: five round the lab
  // in one heap could not be counted), each on a short blue lead from where its job is.
  const apart = stepAside(jobs.map((j) => j.where), s * F.shapeCells * F.shapeApart)
  const errands = jobs.map((j, i) => ({ ...j, at: apart[i]! }))
  const errand = (s * F.shapeCells) / 2
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = F.blue
  ctx.beginPath()
  for (const e of errands) {
    if (Math.hypot(e.at[0] - e.where[0], e.at[1] - e.where[1]) <= errand) continue
    ctx.moveTo(e.where[0], e.where[1])
    ctx.lineTo(e.at[0], e.at[1])
  }
  ctx.lineWidth = line / 2
  ctx.stroke()
  ctx.restore()
  // Look round twenty-two (art/wayout, R152): every job, lever and compy among them, is the kit's relay lamp, red until
  // pulled and amber once, the corner sign's own lamp; the paper keeps all M jobs, the sign only K.
  for (const e of errands) relayInk(ctx, e.at[0], e.at[1], s * F.shapeCells, e.done)
}

/** A place (site cells) the circle covers on the paper but cannot show inside it: its point on the rim and the way out to it; else null. */
export function rimPlace(
  p: { readonly x: number; readonly y: number },
  at: (x: number, y: number) => readonly [number, number],
  c: Pick<ReturnType<typeof circleOf>, 'r' | 'near' | 'px0' | 'py0' | 'cx' | 'cy'>,
): { x: number; y: number; ux: number; uy: number } | null {
  const [sx, sy] = at(p.x, p.y)
  const dx = (sx - c.px0) * c.near
  const dy = (sy - c.py0) * c.near
  const d = Math.hypot(dx, dy)
  if (d <= c.r || Math.hypot(sx - c.cx, sy - c.cy) > c.r) return null
  return { x: c.cx + (dx / d) * c.r, y: c.cy + (dy / d) * c.r, ux: dx / d, uy: dy / d }
}

/**
 * Look round seventeen (step 3's frame of compact after the first pull: the circle cut the shelter's door in half): where
 * the shelter's door is drawn again over the circle: astride the rim the way it lies when the circle covers it and
 * cannot show it, at its own place when it lies outside the circle (so the rim never cuts it), nowhere when the circle
 * shows it.
 */
export function doorOverCircle(
  p: { readonly x: number; readonly y: number },
  at: (x: number, y: number) => readonly [number, number],
  c: Pick<ReturnType<typeof circleOf>, 'r' | 'near' | 'px0' | 'py0' | 'cx' | 'cy'>,
): { x: number; y: number } | null {
  const [sx, sy] = at(p.x, p.y)
  if (Math.hypot((sx - c.px0) * c.near, (sy - c.py0) * c.near) <= c.r) return null
  return rimPlace(p, at, c) ?? { x: sx, y: sy }
}

/**
 * Round twelve: the errands still to do (a relay the board numbers) that the circle covers on the paper but cannot
 * show inside it, each with its number, its place on the rim in its direction and that direction.
 */
export function rimErrands(
  markers: MapView['markers'],
  at: (x: number, y: number) => readonly [number, number],
  c: Pick<ReturnType<typeof circleOf>, 'r' | 'near' | 'px0' | 'py0' | 'cx' | 'cy'>,
): { board: number; shape: PlaceShape; x: number; y: number; ux: number; uy: number }[] {
  const out: { board: number; shape: PlaceShape; x: number; y: number; ux: number; uy: number }[] = []
  for (const m of markers) {
    if (m.board === undefined || m.kind !== 'relay') continue
    const [sx, sy] = at(m.x, m.y)
    const dx = (sx - c.px0) * c.near
    const dy = (sy - c.py0) * c.near
    const d = Math.hypot(dx, dy)
    if (d <= c.r || Math.hypot(sx - c.cx, sy - c.cy) > c.r) continue
    out.push({ board: m.board, shape: m.shape ?? 'lever', x: c.cx + (dx / d) * c.r, y: c.cy + (dy / d) * c.r, ux: dx / d, uy: dy / d })
  }
  return out
}

/**
 * The way a viewer with this `yaw` faces, drawn on the paper: the unit step from `from` (a site
 * cell) a metre that way, through `at`, the paper's own projection of the ground. The second stranger's
 * night: a mark must point where a step in the rules goes on the paper, whatever the picture's angle.
 */
export function paperHeading(at: (x: number, y: number) => readonly [number, number], from: { readonly x: number; readonly y: number }, yaw: number): readonly [number, number] {
  const f = forward(yaw)
  const [x0, y0] = at(from.x, from.y)
  // A tenth of a cell: the paper is an affine picture of the ground, so any small step gives the same direction.
  const [x1, y1] = at(from.x + f.x * 0.1, from.y + f.z * 0.1)
  const d = Math.max(1e-9, Math.hypot(x1 - x0, y1 - y0))
  return [(x1 - x0) / d, (y1 - y0) / d]
}

/**
 * The arrow's corners on the paper, `length` pixels from point to notched back, over (`x`, `y`) and pointing along
 * the unit `heading`: its point, the back's right corner, the notch, the back's left corner.
 */
export function youArrow(x: number, y: number, [hx, hy]: readonly [number, number], length: number): [number, number][] {
  // A point `a` lengths ahead and `b` lengths to the right on the paper.
  const p = (a: number, b: number): [number, number] => [x + (hx * a - hy * b) * length, y + (hy * a + hx * b) * length]
  const back = F.arrowTip - 1
  return [p(F.arrowTip, 0), p(back, F.arrowWidth / 2), p(back + F.arrowNotch, 0), p(back, -F.arrowWidth / 2)]
}

/**
 * You: a red arrowhead over where you stand, pointing the way you face as the paper draws it (`heading`), `length`
 * pixels from its point to its notched back. Round seven's wedge opened from the dot the way you face, and read as
 * an arrowhead pointing back at the dot; round eight's needle (wide at the dot, pointed at its far end) both
 * strangers through the test door read with its fat end as the head; round nine's dot, shaft and head stranger J
 * read backwards for several minutes (breach-j s12: the dot at its tail was a second blot as big as the head).
 * Round fourteen: one shape, a head with a point at the front and a notch cut in its back (MAP_FACE.arrowNotch),
 * which reads one way only; where you stand is its middle. Outlined so it reads at the night's print (F11).
 */
function you(ctx: CanvasRenderingContext2D, part: 'under' | 'over', x: number, y: number, heading: (yaw: number) => readonly [number, number], yaw: number, length: number, line: number): void {
  const corners = youArrow(x, y, heading(yaw), length)
  const wedge = () => {
    ctx.beginPath()
    for (const [i, c] of corners.entries()) (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, ...c)
    ctx.closePath()
  }
  ctx.save()
  // Mitred, so the point stays a point at the print's size.
  ctx.lineJoin = 'miter'
  wedge()
  if (part === 'under') {
    // A paper halo first, so it stands off a red roof or a dark wood under it.
    ctx.strokeStyle = F.paper
    ctx.lineWidth = line * 3
    ctx.stroke()
    // Nearly opaque: the paper under it shows a little.
    ctx.globalAlpha = F.wedgeAlpha
    ctx.fillStyle = F.red
    ctx.fill()
  } else {
    // Over the route: the arrow's outline, so it stands out of the route's line through it.
    ctx.strokeStyle = F.line
    ctx.lineWidth = line
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Round fifteen (05 section 7.8): the station the big one's call lights, a gold lamp `w` across with a ring of rays in
 * the line's ink, so it is the one bright thing on the paper.
 */
function refugeLamp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, line: number): void {
  const r = w / 2
  const rays = () => {
    ctx.beginPath()
    for (let i = 0; i < F.refugeRays; i++) {
      const a = (i / F.refugeRays) * Math.PI * 2
      ctx.moveTo(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58)
      ctx.lineTo(x + Math.cos(a) * r * F.refugeReach, y + Math.sin(a) * r * F.refugeReach)
    }
    ctx.stroke()
  }
  // The line's ink under, the gold over, so it reads on the sea, the grass and the paths alike.
  ctx.lineCap = 'round'
  ctx.strokeStyle = F.line
  ctx.lineWidth = line * 2.6
  rays()
  ctx.strokeStyle = F.gold
  ctx.lineWidth = line * 1.1
  rays()
  ctx.lineCap = 'butt'
  ctx.fillStyle = F.gold
  ctx.strokeStyle = F.line
  ctx.lineWidth = line * 1.5
  ctx.beginPath()
  ctx.arc(x, y, r * 0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}

/**
 * Round fifteen: points on the paper moved apart until no two are nearer than `gap`, each pair pushed apart along the
 * line between them (two at one place along a fixed slant), a few passes, so marks that would cover one another sit
 * side by side near where they were. Deterministic: the same points give the same places.
 */
export function stepAside(points: readonly (readonly [number, number])[], gap: number): [number, number][] {
  const out = points.map(([x, y]) => [x, y] as [number, number])
  for (let pass = 0; pass < 24; pass++) {
    let moved = false
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!
        const b = out[j]!
        const d = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (d >= gap - 1e-6) continue
        const [ux, uy] = d < 1e-6 ? [Math.cos(j * 2.4), Math.sin(j * 2.4)] : [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
        const push = (gap - d) / 2
        a[0] -= ux * push
        a[1] -= uy * push
        b[0] += ux * push
        b[1] += uy * push
        moved = true
      }
    }
    if (!moved) break
  }
  return out
}

/**
 * Look round thirty-one, step 5 (MAP_FACE.shore): each edge between a water cell and a land cell, printed on the sheet
 * through `at` (world metres to its pixels), so the water that stops you reads at the paper's size.
 */
export function shoreline(c: CanvasRenderingContext2D, at: Projection, ground: readonly MapGround[], metres: number): void {
  if (F.shoreWidth <= 0) return
  const wet = (x: number, y: number) => x >= 0 && y >= 0 && x < SITE.width && y < SITE.height && ground[y * SITE.width + x] === 'water'
  const path = new Path2D()
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    path.moveTo(...at(x0 * metres, y0 * metres))
    path.lineTo(...at(x1 * metres, y1 * metres))
  }
  ground.forEach((g, i) => {
    if (g !== 'water') return
    const x = i % SITE.width
    const y = Math.floor(i / SITE.width)
    if (y > 0 && !wet(x, y - 1)) edge(x, y, x + 1, y)
    if (y < SITE.height - 1 && !wet(x, y + 1)) edge(x, y + 1, x + 1, y + 1)
    if (x > 0 && !wet(x - 1, y)) edge(x, y, x, y + 1)
    if (x < SITE.width - 1 && !wet(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
  })
  c.save()
  c.strokeStyle = F.shore
  c.lineWidth = F.shoreWidth
  c.lineCap = 'round'
  c.stroke(path)
  c.restore()
}

/** A box on the sheet, in its pixels: its left and top edges, its width and height. */
export interface SheetBox {
  readonly left: number
  readonly top: number
  readonly w: number
  readonly h: number
}

/** How many sheet pixels two boxes share. */
const overlap = (p: SheetBox, o: SheetBox): number =>
  Math.max(0, Math.min(p.left + p.w, o.left + o.w) - Math.max(p.left, o.left)) * Math.max(0, Math.min(p.top + p.h, o.top + o.h) - Math.max(p.top, o.top))

/** A place the night rings by name, on the sheet: its middle, its ring's half width and half height as drawn, its name. */
export interface SheetPlace {
  readonly at: readonly [number, number]
  readonly oval: readonly [number, number]
  readonly name: string
  /** home/rooms: its ring is a loop round what stands there (`oval` its half reach), which goes nowhere else. */
  readonly round?: true
  /** home/rooms: with `round`, the loop as drawn; the name is a tag on its line (namePlaces). */
  readonly line?: readonly (readonly [number, number])[]
}

/** Where a place's name is printed (namePlaces): its plate, and the short stroke that ties it to its ring, or null where it touches it. */
export interface NamePlace {
  readonly plate: SheetBox
  readonly tie: readonly [readonly [number, number], readonly [number, number]] | null
}

/** How many of a box's pixels lie inside an oval round `at` reaching `rx` and `ry`. */
const inOval = (p: SheetBox, [cx, cy]: readonly [number, number], rx: number, ry: number): number => {
  let n = 0
  for (let x = p.left + 0.5; x < p.left + p.w; x++)
    for (let y = p.top + 0.5; y < p.top + p.h; y++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) n++
  return n
}

/** Whether a stroke from `a` to `b` passes inside an oval round `at` reaching `rx` and `ry`. */
const strokeInOval = (a: readonly [number, number], b: readonly [number, number], [cx, cy]: readonly [number, number], rx: number, ry: number): boolean => {
  for (let k = 0; k <= 8; k++) {
    const [x, y] = [a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8]
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) return true
  }
  return false
}

/**
 * The coordinating session's ruling R (2026-12-21, R211; the cold check: at the lockdown "Town gate" jumped from over its
 * ring to under it on compact, "Airfield" on exposed, both on sprawling; where rings sit together no one could tell which
 * plate named which ring): every name placed once for the night, against every place the night will ever ring (`places`,
 * MapNightView.places, in the night's order), drawn yet or not, and each plate plainly its own ring's. A plate touches its
 * own ring (its edge on the outer edge of the ring's lead, PENCIL.name.clear off it: over, under, either side, or at a
 * corner over or under it) where that covers no other ring (each grown by its lead, its halo and PENCIL.name.apart), no
 * plate placed before it and neither of the hands' grips; else it stands `PENCIL.name.tie` sheet pixels further out the
 * same way at a time, up to `ties` times, tied to its ring by a short stroke that crosses no other ring; else the place
 * that covers least. A plate stands wholly on the sheet.
 */
export function namePlaces(c: CanvasRenderingContext2D, all: readonly SheetPlace[], keepOff: readonly (readonly [number, number])[] = []): readonly NamePlace[] {
  // home/rooms (R234): a zone's loop goes round half the sheet, so its name is no plate beside it but a tag on its line, laid after
  // the others, where it covers least of them, of the other loops and of what `keepOff` marks (the pens' hatches).
  const loops = all.filter((p) => p.line !== undefined)
  if (loops.length > 0) {
    const plain = all.filter((p) => p.line === undefined)
    const names = namePlaces(c, plain)
    const tags = tagsOn(c, loops, names.map((n) => n.plate), plain, keepOff)
    return all.map((p) => (p.line === undefined ? names[plain.indexOf(p)]! : { plate: tags[loops.indexOf(p)]!, tie: null }))
  }
  const places = all
  if (places.length === 0) return []
  const N = PENCIL.name
  const { width: W, height: H } = c.canvas
  const grips = N.grips.map(([left, top, w, h]): SheetBox => ({ left, top, w, h }))
  const grow = RING.halo + RING.lead + N.apart
  // A ring's drawn edge: the outer edge of its lead.
  const edge = (o: SheetPlace): readonly [number, number] => [o.oval[0] + RING.lead / 2, o.oval[1] + RING.lead / 2]
  const placed: NamePlace[] = []
  places.forEach((place, i) => {
    c.save()
    c.font = N.font
    const w = Math.ceil(c.measureText(place.name).width) + 2 * N.pad
    c.restore()
    const h = N.height
    const [x, y] = place.at
    const [rx, ry] = edge(place)
    const box = (cx: number, cy: number): SheetBox => ({ left: Math.min(W - w - 1, Math.max(1, Math.round(cx - w / 2))), top: Math.min(H - h - 1, Math.max(1, Math.round(cy - h / 2))), w, h })
    const others = places.filter((_, j) => j !== i)
    // What a plate may never lie on: a plate placed before it, a grip. What it keeps off if it can: another ring.
    const under = (p: SheetBox): number => [...placed.map((q) => q.plate), ...grips].reduce((sum, q) => sum + overlap(p, q), 0)
    const covers = (p: SheetBox): number => others.reduce((sum, o) => sum + inOval(p, o.at, o.oval[0] + grow, o.oval[1] + grow), 0)
    /** The eight places `d` off the ring as drawn, each with its stroke to the ring past the first, and what it lies on. */
    const around = (k: number) => {
      const d = N.clear + k * N.tie
      // Over, under, either side, then a corner over or under: the plate's nearest edge `d` off the ring as drawn; the
      // point of its ring the same way, where a stroke ties it.
      const ways: readonly (readonly [number, number, readonly [number, number]])[] = [
        [x, y - ry - h / 2 - d, [x, y - ry]],
        [x, y + ry + h / 2 + d, [x, y + ry]],
        [x + rx + w / 2 + d, y, [x + rx, y]],
        [x - rx - w / 2 - d, y, [x - rx, y]],
        [x + w / 2, y - ry - h / 2 - d, [x, y - ry]],
        [x - w / 2, y - ry - h / 2 - d, [x, y - ry]],
        [x + w / 2, y + ry + h / 2 + d, [x, y + ry]],
        [x - w / 2, y + ry + h / 2 + d, [x, y + ry]],
      ]
      return ways.map(([px, py, onRing]) => {
        const plate = box(px, py)
        // The stroke from the plate's edge point nearest its ring's point to that point.
        const near: [number, number] = [Math.min(plate.left + plate.w, Math.max(plate.left, onRing[0])), Math.min(plate.top + plate.h, Math.max(plate.top, onRing[1]))]
        const tie = k === 0 ? null : ([near, onRing] as const)
        const crossed = tie !== null && others.some((o) => strokeInOval(tie[0], tie[1], o.at, o.oval[0] + RING.halo, o.oval[1] + RING.halo))
        return { place: { plate, tie }, under: under(plate), covers: covers(plate) + (crossed ? w * h : 0) }
      })
    }
    const near = Array.from({ length: N.ties + 1 }, (_, k) => around(k)).flat()
    const least = (some: readonly ReturnType<typeof around>[number][]) => some.reduce((a, b) => (b.under < a.under || (b.under === a.under && b.covers < a.covers) ? b : a))
    // Map night round five (the parks' names over the 63 way parks: on crowded sheets a plate went on another plate or
    // under a hand): the nearest place clear of everything; else the nearest clear of the plates and the grips, covering
    // least of the other rings; else further out, up to `farTies` steps; else the one that lies on least.
    const clear = near.find((n) => n.under === 0 && n.covers === 0) ?? (near.some((n) => n.under === 0) ? least(near.filter((n) => n.under === 0)) : undefined)
    const far = clear ?? Array.from({ length: N.farTies - N.ties }, (_, k) => around(N.ties + 1 + k)).flat().find((n) => n.under === 0)
    placed.push((far ?? least(near)).place)
  })
  return placed
}

/** home/rooms: each loop's tag: of the places along its line, the one that covers least of the plates, the rings, the other loops and the marks. */
function tagsOn(c: CanvasRenderingContext2D, loops: readonly SheetPlace[], plates: readonly SheetBox[], rings: readonly SheetPlace[], keepOff: readonly (readonly [number, number])[]): readonly SheetBox[] {
  const N = PENCIL.name
  const { width: W, height: H } = c.canvas
  const taken: SheetBox[] = [...plates, ...N.grips.map(([left, top, w, h]): SheetBox => ({ left, top, w, h }))]
  const inside = (p: SheetBox, [x, y]: readonly [number, number], by: number): boolean => x > p.left - by && x < p.left + p.w + by && y > p.top - by && y < p.top + p.h + by
  const dense = (line: readonly (readonly [number, number])[]): (readonly [number, number])[] =>
    line.flatMap((a, i) => {
      const b = line[(i + 1) % line.length]!
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
      return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as const)
    })
  const lines = loops.map((l) => dense(l.line!))
  return loops.map((loop, i) => {
    c.save()
    c.font = N.font
    const w = Math.ceil(c.measureText(loop.name).width) + 2 * N.pad
    c.restore()
    const h = N.height
    let best: { box: SheetBox; cost: number } | null = null
    for (const [x, y] of lines[i]!) {
      const box: SheetBox = { left: Math.round(x - w / 2), top: Math.round(y - h / 2), w, h }
      if (box.left < 1 || box.top < 1 || box.left + w > W - 1 || box.top + h > H - 1) continue
      const cost =
        taken.reduce((s, t) => s + overlap(box, t) * 4, 0) +
        rings.reduce((s, r) => s + inOval(box, r.at, r.oval[0] + 2, r.oval[1] + 2), 0) +
        keepOff.filter((m) => inside(box, m, 4)).length * 90 +
        lines.reduce((s, other, j) => s + (j === i ? 0 : other.filter((p) => inside(box, p, 2)).length * 12), 0)
      if (best === null || cost < best.cost) best = { box, cost }
    }
    const box = best?.box ?? { left: Math.max(1, Math.round(loop.at[0] - w / 2)), top: Math.max(1, Math.round(loop.at[1] - h / 2)), w, h }
    taken.push(box)
    return box
  })
}

/**
 * Map night round five (the cold check of round four, frame 534: compact's airfield and its first sensor, on the airfield's
 * apron, printed as one ring with two names; R211 had drawn the one at 0.6 of its size inside the other, and at the paper's
 * size the two leads ran together into one thick ring): rings whose middles stand nearer than a ring's half width
 * (PENCIL.name.side of it) are drawn side by side, each its full size, pushed apart across the paper about their middle
 * until that far apart, the earlier place to the left where they stand at one point. Each place stays inside its own ring.
 */
export function sideBySide(places: readonly SheetPlace[]): readonly SheetPlace[] {
  const out = places.map((p) => ({ ...p }))
  places.forEach((p, i) =>
    places.forEach((o, j) => {
      if (j <= i || p.round === true || o.round === true) return
      const apart = PENCIL.name.side * Math.max(p.oval[0], o.oval[0])
      if (Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) >= apart) return
      const middle = (p.at[0] + o.at[0]) / 2
      const s = o.at[0] >= p.at[0] ? 1 : -1
      out[i] = { ...out[i]!, at: [middle - (s * apart) / 2, p.at[1]] }
      out[j] = { ...out[j]!, at: [middle + (s * apart) / 2, o.at[1]] }
    }),
  )
  return out
}

/**
 * The night's places on the sheet as the paper draws them (rings side by side where they would stand on one another,
 * sideBySide) and where each one's name stands for the night (namePlaces), through `at` (world metres to its pixels): the
 * places MapNightView.places gives, then any named ring the night draws that they do not hold (none in the game). `placeOf`:
 * the place a ring stands for, or -1.
 */
export function namesForTheNight(c: CanvasRenderingContext2D, at: Projection, night: Pick<MapNightView, 'places' | 'rings' | 'hatches'>, metres: number): { readonly places: readonly SheetPlace[]; readonly names: readonly NamePlace[]; placeOf(r: MapNightView['rings'][number]): number } {
  const same = (p: { readonly x: number; readonly y: number; readonly name?: string }, r: { readonly x: number; readonly y: number; readonly name?: string }) => p.name === r.name && Math.abs(p.x - r.x) < 1e-6 && Math.abs(p.y - r.y) < 1e-6
  const known = night.places ?? []
  const all = [...known, ...night.rings.flatMap((r) => (r.name === undefined || known.some((p) => same(p, r)) ? [] : [{ x: r.x, y: r.y, name: r.name, ...(r.radius === undefined ? {} : { radius: r.radius }), ...(r.loop === undefined ? {} : { loop: r.loop }) }]))]
  const places = sideBySide(
    all.map((p): SheetPlace => {
      if (p.loop !== undefined) {
        const pts = p.loop.map((q) => at(q.x * metres, q.y * metres))
        const [l, r] = [Math.min(...pts.map(([u]) => u)), Math.max(...pts.map(([u]) => u))]
        const [t, b] = [Math.min(...pts.map(([, v]) => v)), Math.max(...pts.map(([, v]) => v))]
        return { at: [(l + r) / 2, (t + b) / 2], oval: [(r - l) / 2, (b - t) / 2], name: p.name, round: true, line: pts }
      }
      const [x, y] = at(p.x * metres, p.y * metres)
      return { at: [x, y], oval: p.radius === undefined ? [PENCIL.name.ringHalf, PENCIL.name.ringHalf] : ovalOf(at, p.x * metres, p.y * metres, p.radius * metres), name: p.name }
    }),
  )
  return { places, names: namePlaces(c, places, (night.hatches ?? []).map((h) => at(h.x * metres, h.y * metres))), placeOf: (r) => (r.name === undefined ? -1 : all.findIndex((p) => same(p, r))) }
}

/** A place's name printed on the paper at `plate` (namePlaces): the words in the map's line ink on a paper plate edged in the same ink, on whole pixels; `tie`, the stroke to its ring. */
export function printName(c: CanvasRenderingContext2D, plate: SheetBox, text: string, tie: NamePlace['tie'] = null): SheetBox {
  c.save()
  if (tie !== null) {
    c.strokeStyle = F.line
    c.lineWidth = PENCIL.name.tieWidth
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(...tie[0])
    c.lineTo(...tie[1])
    c.stroke()
  }
  c.font = PENCIL.name.font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = F.paper
  c.fillRect(plate.left, plate.top, plate.w, plate.h)
  c.strokeStyle = F.line
  c.lineWidth = 1
  c.strokeRect(plate.left + 0.5, plate.top + 0.5, plate.w - 1, plate.h - 1)
  c.fillStyle = F.line
  c.fillText(text, plate.left + plate.w / 2, plate.top + plate.h / 2 + 0.5)
  c.restore()
  return plate
}

/**
 * Map night round five (the cold check of round four, frames 560 to 564: settled over a "Sensor" plate, your mark showed only
 * as a pale arc on the plate's top edge; R210's letters printed again over it, each edged in the paper's colour, wiped its
 * shading out inside the plate): where your mark lies over a plate, inside the plate it is a light wash of its own ink
 * (MARK_TINT) inside its own edge, and the plate's words are printed whole over it in the map's ink, so the mark is found
 * at a glance and every letter reads. `mark` lays your mark's outline as a path (disc and band).
 */
function markOverPlate(c: CanvasRenderingContext2D, plate: SheetBox, text: string, mark: () => void): void {
  const [x, y, w, h] = [plate.left + 1, plate.top + 1, plate.w - 2, plate.h - 2]
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = F.paper
  c.fillRect(x, y, w, h)
  mark()
  c.fillStyle = MARK_TINT
  c.fill()
  c.strokeStyle = MARK_INK
  c.lineWidth = 1
  c.stroke()
  c.font = PENCIL.name.font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = F.line
  c.fillText(text, plate.left + plate.w / 2, plate.top + plate.h / 2 + 0.5)
  c.restore()
}

/**
 * Look round thirty-two (R199, MAP_FACE.block): each line that stops a walk as the park was built (MapNightView.blocks,
 * site cells), printed on the sheet through `at` (world metres to its pixels) in the map's fence ink.
 */
export function blockLines(c: CanvasRenderingContext2D, at: Projection, blocks: MapNightView['blocks'], metres: number): void {
  if (F.blockWidth <= 0 || blocks.length === 0) return
  const path = new Path2D()
  for (const { a, b } of blocks) {
    path.moveTo(...at(a.x * metres, a.y * metres))
    path.lineTo(...at(b.x * metres, b.y * metres))
  }
  c.save()
  c.strokeStyle = F.block
  c.lineWidth = F.blockWidth
  c.lineCap = 'round'
  c.stroke(path)
  c.restore()
}

/**
 * home/rooms (R234): each pen's hatch as the park's own map prints it (MapNightView.hatches): its wheel, a small ring with a
 * cross-bar, on the paper's own colour; and the keeper's gate it is reached by, a gap in the fence with its two posts.
 */
export function hatchMarks(c: CanvasRenderingContext2D, at: Projection, hatches: NonNullable<MapNightView['hatches']>, metres: number): void {
  if (hatches.length === 0) return
  c.save()
  c.lineCap = 'butt'
  for (const h of hatches) {
    const [x, y] = at(h.x * metres, h.y * metres).map(Math.round) as [number, number]
    const [gx, gy] = at(h.gate.x * metres, h.gate.y * metres).map(Math.round) as [number, number]
    c.fillStyle = F.block
    c.fillRect(gx - 2, gy - 1, 4, 3)
    c.fillStyle = MAP_HATCH.paper
    c.fillRect(gx - 1, gy - 1, 2, 3)
    c.beginPath()
    c.arc(x + 0.5, y + 0.5, MAP_HATCH.radius, 0, 2 * Math.PI)
    c.fillStyle = MAP_HATCH.paper
    c.fill()
    c.strokeStyle = F.line
    c.lineWidth = 1.1
    c.stroke()
    c.fillStyle = F.line
    c.fillRect(x, y, 1, 1)
  }
  c.restore()
}
const MAP_HATCH = { radius: 2.4, paper: '#f4ecd0' } as const

/** Look round thirty, step 4 (art/post-scene's handoff): how far a ring's pencil has gone on, 0 to 1, from its `since`. */
function drawnOf(since: number): number {
  return Math.min(1, Math.max(0, since / PENCIL.drawSeconds))
}

/**
 * Look round twenty-nine: what the pencil draws, as the face's cache key: a change in any of it redraws the paper. A ring's
 * bounded progress is in it, so the face redraws while a stroke goes on and stops when it is down.
 */
function pencilKey(map: MapView, night: MapNightView): unknown {
  const r2 = (n: number) => Math.round(n * 100) / 100
  return [
    map.circle && [r2(map.circle.x), r2(map.circle.y), r2(map.circle.radius)],
    [r2(night.fan.x), r2(night.fan.y), r2(night.fan.yaw), r2(night.fan.halfAngle)],
    night.rings.map((r) => [r.kind, r2(r.x), r2(r.y), r.crossed, r2(drawnOf(r.since)), r.name ?? null, r.radius ?? null]),
    night.points?.map((p) => [r2(p.x), r2(p.y), p.emptied]) ?? null,
  ]
}

/**
 * Look round twenty-nine (08 sections 2.3 and 2.4, R174, R179 (3)): the pencil on the final paper with the artist's marks
 * (art/checkpoint, brochure pencil.ts), through `at` (world metres to its pixels): the rings round the places to go, a
 * cross through each one done, the racks while asked for (one drawn dry crossed), and under them the circle and the fan
 * where the rules put them (MapView.circle, MapNightView.fan), as they lie on the ground.
 *
 * Look round thirty, step 4 (art/post-scene 60e157ba, accepted 2026-12-20 01:44Z): the circle and the fan go to the kit at
 * their true size. Each ring goes on over PENCIL.drawSeconds from its `since`; a new cross is drawn over the whole ring
 * until the cross is down.
 *
 * Map night round three (the coordinating session's rulings I, J, K and L, R202 to R205): each ring as wide on the paper
 * as on the ground (`radius`, PLACE_SIGNS.ringMetres; the kit's pencilRing), "Sensor" by each job's ring as the first
 * places' names are printed by theirs, the names placed by the rings alone (printName) and your mark drawn over them where
 * they meet; your mark is the kit's wash and band (pencilBearing).
 *
* Map night round four (the coordinating session's rulings Q and R, R210 and R211): the names placed once for the night
 * against every place it will ring (MapNightView.places), each touching its ring or tied to it; your mark over all of it,
 * rings, crosses and plates, haloed in the paper's colour.
 *
 * Map night round five (the cold check of round four): two rings on one spot side by side (sideBySide); under your mark a
 * ring's lead and its cross show through it, and inside a plate your mark is solid with the words in the paper's colour
 * (markOverPlate).
 */
export function drawPencil(c: CanvasRenderingContext2D, at: Projection, map: MapView, night: MapNightView, metres: number): void {
  const bearing = map.circle ? { x: night.fan.x * metres, z: night.fan.y * metres, yaw: night.fan.yaw, radius: map.circle.radius * metres, halfAngle: (night.fan.halfAngle * 180) / Math.PI } : null
  // Map night round four (the coordinating session's ruling R, R211): every place the night will ring by name, on the
  // sheet, its name placed once for the night against all of them, drawn or not.
  const { places, names, placeOf } = namesForTheNight(c, at, night, metres)
  const rings = night.rings.map((r) => {
    const i = placeOf(r)
    const [x, y] = i >= 0 ? places[i]!.at : at(r.x * metres, r.y * metres)
    const oval = i >= 0 ? places[i]!.oval : r.radius === undefined ? null : ovalOf(at, r.x * metres, r.y * metres, r.radius * metres)
    return { r, at: [x, y] as const, drawn: drawnOf(r.since), oval, place: i }
  })
  const ring = (x: number, y: number, oval: readonly [number, number] | null, mark: 'go' | 'done', drawn = 1, halo: number = RING.halo) =>
    oval === null ? pencilPlace(c, x, y, mark, 16, drawn) : pencilRing(c, x, y, oval, mark, drawn, halo)
  // Look round thirty-two (the lockdown's frame, look-shots r1/065: a job's ring drawn after the airfield's cross covered
  // it, and the airfield read as ringed again): the rings first, then each cross over them all.
  const laps = (some: typeof rings, halo?: number) => {
    for (const { r, at: [x, y], drawn, oval } of some) {
      if (r.loop !== undefined) {
        pencilLoop(c, r.loop.map((p) => at(p.x * metres, p.y * metres)), r.crossed ? 1 : drawn, halo)
        continue
      }
      if (!r.crossed) ring(x, y, oval, 'go', drawn, halo)
      else if (drawn < 1) ring(x, y, oval, 'go', 1, halo)
    }
    for (const { r, at: [x, y], drawn, oval } of some) if (r.crossed) ring(x, y, r.loop === undefined || r.radius === undefined ? oval : ovalOf(at, r.x * metres, r.y * metres, r.radius * metres), 'done', drawn, halo)
  }
  laps(rings)
  // Look round thirty-one, step 5: the airfield's ring and the town's read apart at the paper's size (PENCIL.sign).
  // Look round thirty-two (R194): by their printed names where the rules give them (PENCIL.name), else by the drawings.
  // Map night round four (R211): each name where namePlaces put it for the night, with its stroke to its ring.
  const plates: { readonly plate: SheetBox; readonly text: string }[] = []
  for (const { r, at: [x, y], drawn, place } of rings) {
    if (r.name !== undefined && place >= 0) {
      const { plate, tie } = names[place]!
      plates.push({ plate: printName(c, plate, r.name, tie), text: r.name })
    } else if (r.name === undefined && r.kind !== 'job') pencilSign(c, x, y < PENCIL.sign.above + 2 ? y + PENCIL.sign.above : y - PENCIL.sign.above, r.kind === 'airfield' ? 'air' : 'town', PENCIL.sign.pixels, drawn)
  }
  for (const p of night.points ?? []) {
    const [x, y] = at(p.x * metres, p.y * metres)
    pencilPlace(c, x, y, 'ammo', PENCIL.rackPixels)
    if (p.emptied) pencilPlace(c, x, y, 'done')
  }
  // Map night round four (the coordinating session's ruling Q, R210; the cold check: settled at a lit sensor sign your
  // mark lay under the ring and its cross and all but vanished, on compact and exposed the first raise put it blue on the
  // blue river, and over "Sensor" it left "Sens"): your mark goes over everything, the paper's own colour round each of
  // its strokes (the kit's pencilBearing), so it is found at a glance on water, on a ring, on a cross, on a name and at a
  // sign.
  if (bearing) {
    pencilBearing(c, at, bearing)
    const { disc, beam } = bearingShapes(at, bearing)
    const mark = () => {
      c.beginPath()
      for (const shape of [disc, beam]) {
        for (const [k, [x, y]] of shape.entries()) (k === 0 ? c.moveTo : c.lineTo).call(c, x, y)
        c.closePath()
      }
    }
    const pts = [...disc, ...beam]
    const [x0, x1] = [Math.min(...pts.map(([x]) => x)) - 2, Math.max(...pts.map(([x]) => x)) + 2]
    const [y0, y1] = [Math.min(...pts.map(([, y]) => y)) - 2, Math.max(...pts.map(([, y]) => y)) + 2]
    const under: SheetBox = { left: x0, top: y0, w: x1 - x0, h: y1 - y0 }
    // Map night round five (the cold check of round four, frame 544: settled 1.5 m from a lit sensor sign your mark covered
    // the place's ring and its cross whole, the mark as large as the ring): the rings' and the crosses' lead again over your
    // mark, inside it, with no halo, so the place's ring or its cross is made out through it and the mark's own ink between.
    const covered = rings.filter(({ at: [x, y], oval }) => oval !== null && overlap({ left: x - oval[0] - 1, top: y - oval[1] - 1, w: 2 * oval[0] + 2, h: 2 * oval[1] + 2 }, under) > 0)
    if (covered.length > 0) {
      c.save()
      mark()
      c.clip()
      laps(covered, 0)
      c.restore()
    }
    for (const { plate, text } of plates) if (overlap(plate, under) > 0) markOverPlate(c, plate, text, mark)
  }
}

/** Map night round three (R203): a ground circle `radius` metres round (`x`, `z`) on the sheet, its half width and half height there. */
export function ovalOf(at: Projection, x: number, z: number, radius: number): readonly [number, number] {
  const [u, v] = at(x, z)
  const [ex, ey] = at(x + 1, z)
  const [sx, sy] = at(x, z + 1)
  return [radius * Math.hypot(ex - u, sx - u), radius * Math.hypot(ey - v, sy - v)]
}
