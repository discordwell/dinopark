/**
 * Unit `fp-view`. The map in your hands (R42, R56): the builder's own picture of the park by day
 * (src/game/builder/parkPicture.ts, its isometric camera and day inks) on map paper, on the face of
 * the held `fp.map`; what differs from the park as built in blue ink; held a while, a circle grows
 * over where you are and shows it larger as it closes. No typed text. Drawn from the HUD's
 * `MapView`, numbers in MAP_FACE (src/core/data/look.ts). Without the builder's picture (a scenery
 * with no plan) the ground is drawn cell by cell in the same inks.
 */
import * as T from 'three'
import type { MapNoteKind } from '../../contract/breach.ts'
import type { FirstPersonView, JobsView, MapGround, MapView, PlaceShape } from '../../contract/view.ts'
import { PLACE_HEIGHT, PLACE_WIDTH, placeRuns } from '../../assets/firstperson/places.ts'
import { jobInk, jobShapes, type JobShape } from '../../assets/looks/brochure/jobs.ts'
import { MAP } from '../../core/data/breach.ts'
import { MAP_FACE, ONE_LEAD, SOCKETS } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { forward } from '../../core/geom/vec2.ts'

const F = MAP_FACE
const INK: Readonly<Record<MapGround, string>> = F.ground

/** The builder's picture of the park and where a ground point in world metres lies on it, 0 to 1 from the top left. */
export interface Picture {
  readonly canvas: HTMLCanvasElement
  toPicture(x: number, z: number): { u: number; v: number }
}

export interface MapFace {
  /** Puts the map's picture on the `face` mesh of an `fp.map` instance. */
  attach(root: T.Object3D): void
  /** Draws `map` on the face; cheap when nothing shown has changed. */
  draw(map: MapView): void
  /**
   * R95(d): the places a refused press waits for (site cells) pulse once, the next time the map is up. R126 (b):
   * from a dead station, a line is inked from it to each, there until that relay is on.
   */
  ask(refused: NonNullable<FirstPersonView['refused']>): void
  /** The face as drawn, before the coarser sheet, for the look tools. */
  readonly canvas: HTMLCanvasElement
  /** Round twelve: what the last draw put within the grown circle's radius of you on the paper (`knotOf`), for the look tools. */
  knot(): readonly KnotItem[]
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
    draw(map) {
      if (pic === undefined) {
        pic = picture()
        if (pic) crop = fitted(pic, map, metres, (W - 2 * margin) / (H - 2 * margin))
      }
      const grow = map.circle ? Math.min(1, Math.max(0, (map.raisedSeconds - MAP.circleAfterSeconds) / F.circleGrowSeconds)) : 0
      const me = map.markers.find((m) => m.kind === 'player')
      // The pulse runs once over F.pulseSeconds of the map being up; lowered part way, it starts again next time.
      if (asked && map.raisedSeconds > 0 && (asked.from === null || map.raisedSeconds < asked.from)) asked.from = map.raisedSeconds
      const beat = asked?.from != null ? (map.raisedSeconds - asked.from) / F.pulseSeconds : null
      if (beat !== null && beat >= 1) asked = null
      const pulsing = asked && beat !== null && beat < 1 ? { cells: asked.cells, k: beat } : null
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
      inkLayers(ctx, map, at, ink, F.noteLine, inked, pulsing, open, undefined, lead, me ?? null)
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
        inkLayers(ctx, map, at, ink / near, F.noteLine / near, inked, pulsing, held, blot / near, lead, me ?? null)
        if (map.refuge) refugeLamp(ctx, ...at(map.refuge.x, map.refuge.y), (ink * F.refugeCells) / near, F.noteLine / near)
        ctx.restore()
        ctx.lineWidth = 3
        ctx.strokeStyle = F.line
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
        // R88: a stop of the man's route that the circle covers on the paper but cannot show (it hid the
        // first leg, round five's replay) shows on the circle's rim in its direction, as its own mark.
        for (const m of rimStops(map.route, at, { r, near, px0, py0, cx, cy })) rimMark(ctx, m.kind, m.x, m.y, m.ux, m.uy, ink * F.rimShare, F.noteLine)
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
        for (const m of rim) {
          const [nx, ny] = [cx + Math.cos(m.a) * r, cy + Math.sin(m.a) * r]
          if (kitShape(m.shape)) {
            jobInk(ctx, m.shape, nx, ny, w)
            continue
          }
          ctx.fillStyle = F.paper
          inkShape(ctx, m.shape, nx, ny, w, F.noteLine * F.routeLine * F.routeHalo)
          ctx.fillStyle = F.blue
          inkShape(ctx, m.shape, nx, ny, w, 0)
        }
        // Round fifteen: the station the big one's call lights, when the circle covers it and cannot show it, astride the
        // rim the way it lies, over the rim's other marks (the route's own station's among them).
        const lit = map.refuge && rimPlace(map.refuge, at, { r, near, px0, py0, cx, cy })
        if (lit) refugeLamp(ctx, lit.x + lit.ux * ink * F.refugeCells * 0.3, lit.y + lit.uy * ink * F.refugeCells * 0.3, ink * F.refugeCells, F.noteLine)
        const door = map.shelter && doorOverCircle(map.shelter, at, { r, near, px0, py0, cx, cy })
        if (door) shelterDoor(ctx, map.shelter!.jobs, door.x, door.y, ink * F.shapeCells * F.doorShapes, F.noteLine)
      }
      sheetCtx.drawImage(canvas, 0, 0, sheet.width, sheet.height)
      texture.needsUpdate = true
    },
    ask({ waitingFor, station }) {
      if (waitingFor.length > 0) asked = { cells: waitingFor, from: null }
      if (station) for (const to of waitingFor) if (!links.some((l) => same(l.from, station) && same(l.to, to))) links.push({ from: station, to })
    },
    canvas,
    knot: () => knot,
    dispose() {
      texture.dispose()
      material.dispose()
    },
  }
}

/**
 * The man's ink on the paper and you over it: the notes faint and first, the man's plan, the inked links, a pulse, then
 * you whole on top (`you`, null before you are on the map). Look round seventeen (stranger K, x-027 and x-089: "the red
 * arrowhead for me showed in two zooms of four"; a dark-blue claw where it should be): your red fill was drawn under the
 * plan, so wherever the plan's rings and blots met you (by the door, a station, a job) only your outline showed. Now
 * the fill and the outline are drawn last, the fill see-through (MAP_FACE.wedgeAlpha) so the route still shows in it.
 */
export function inkLayers(
  ctx: CanvasRenderingContext2D,
  map: MapView,
  at: (x: number, y: number) => readonly [number, number],
  s: number,
  note: number,
  inked: Parameters<typeof line>[1],
  pulsing: { readonly cells: Parameters<typeof pulse>[1]; readonly k: number } | null,
  you: ((part: 'under' | 'over') => void) | null,
  blot?: number,
  lead: { readonly x: number; readonly y: number } | null = null,
  me: { readonly x: number; readonly y: number } | null = null,
): void {
  notes(ctx, map, at, s, note)
  plan(ctx, map, at, s, note, blot)
  line(ctx, inked, at, s, note)
  if (pulsing) pulse(ctx, pulsing.cells, pulsing.k, at, s, note)
  const mark = lead && at(lead.x, lead.y)
  if (map.shelter) {
    // Look round twenty (stranger O: the H card "sits on the map and covers the place I stand and the line I was meant
    // to follow"): the door stands aside, on a blue lead to its place, from you and from the next job (doorAside).
    const w = s * F.shapeCells * F.doorShapes
    const place = at(map.shelter.x, map.shelter.y)
    const keep = [...(me ? [at(me.x, me.y)] : []), ...(mark ? [mark] : [])]
    const door = doorAside(place, w, doorHeight(map.shelter.jobs, w), keep, s * F.shapeCells * F.doorKeep)
    if (door[0] !== place[0] || door[1] !== place[1]) {
      ctx.strokeStyle = F.blue
      ctx.lineWidth = note
      ctx.beginPath()
      ctx.moveTo(place[0], place[1])
      ctx.lineTo(door[0], door[1])
      ctx.stroke()
    }
    shelterDoor(ctx, map.shelter.jobs, door[0], door[1], w, note)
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

/**
 * Look round seventeen (stranger K: the H "read as a helipad"; the corner's door and the map's must agree): the shelter
 * on the paper is the corner's door (sockets.ts), `w` wide at `x, y`, on a paper halo: its K sockets red until filled,
 * paper once filled in the order pulled, then a hollow grey slot for each job it does not need.
 */
/** The shelter's door's height on the paper at width `w` (shelterDoor's own layout). */
export function doorHeight(jobs: JobsView, w: number): number {
  const slots = jobs.sockets
  const cols = Math.min(SOCKETS.columns, Math.max(1, slots))
  const cell = w / (cols + 1)
  return Math.ceil(slots / cols) * cell + cell + cell * 0.6
}

export function shelterDoor(ctx: CanvasRenderingContext2D, jobs: JobsView, x: number, y: number, w: number, line: number): void {
  // Look round twenty: the sockets the door needs, as the corner's door (sockets.ts), no spare grey slots.
  const slots = jobs.sockets
  const shapes = jobs.jobs.filter((j) => j.done).slice(0, jobs.sockets).map((j) => j.shape)
  const filled = shapes.length
  const cols = Math.min(SOCKETS.columns, Math.max(1, slots))
  const rows = Math.ceil(slots / cols)
  const cell = w / (cols + 1)
  const pad = cell / 2
  const h = rows * cell + 2 * pad + cell * 0.6
  const [left, top] = [x - w / 2, y - h / 2]
  ctx.save()
  ctx.fillStyle = F.paper
  ctx.fillRect(left - line * 2, top - line * 2, w + line * 4, h + line * 4)
  ctx.fillStyle = SOCKETS.door
  ctx.fillRect(left, top, w, h)
  for (let i = 0; i < slots; i++) {
    const cx = left + pad + (i % cols) * cell
    const cy = top + pad + cell * 0.6 + Math.floor(i / cols) * cell
    const inset = cell * 0.12
    ctx.fillStyle = i < filled ? SOCKETS.lit : SOCKETS.emptyGlow
    ctx.fillRect(cx + inset, cy + inset, cell - 2 * inset, cell - 2 * inset)
    // Round eighteen (round seventeen's own finding: "the first socket filling reads only if you look for it"): a filled
    // socket carries its job's shape as the corner's does, and the one filled last is ringed red, as the corner rings it.
    const shape = i < filled ? shapes[i] : undefined
    if (kitShape(shape)) jobInk(ctx, shape, cx + cell / 2, cy + cell / 2, (cell - 2 * inset) * F.doorShapeFill)
    if (i === filled - 1) {
      ctx.strokeStyle = SOCKETS.fresh
      ctx.lineWidth = line
      ctx.strokeRect(cx + inset - line, cy + inset - line, cell - 2 * inset + 2 * line, cell - 2 * inset + 2 * line)
    }
  }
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
  for (const n of inkedNotes(map)) put(`note:${n.kind}`, n)
  for (const stop of map.route) {
    put(`route:${stop.kind}${stop.done ? ':done' : ''}`, stop)
    for (const v of stop.via) put(`route:bend`, v)
    for (const p of stop.shuns) put('route:claws', p)
  }
  for (const m of map.markers) if (m.board !== undefined) put(`errand:${m.board}${m.kind === 'relayOn' ? ':done' : ''}`, m)
  if (map.wake) put('wake', map.wake)
  for (const p of map.supplied) put('supplied', p)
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

function pulse(ctx: CanvasRenderingContext2D, cells: readonly { readonly x: number; readonly y: number }[], k: number, at: (x: number, y: number) => readonly [number, number], s: number, note: number): void {
  ctx.save()
  ctx.strokeStyle = F.blue
  ctx.lineWidth = note * F.routeLine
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
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + 1 + pad, Math.min(...ys) - pad, Math.max(...ys) + 1 + pad]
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
 * R79, R88: the man's plan, drawn on the map before you pick it up, in the same blue ink and with no
 * word: his route. A blot at the relay to throw first, a line from it to the station it wakes, a ring
 * round that station, and the line on to a double ring round the strongpoint, where you are going.
 * Each line stops at the marks it joins, so the rings stay whole.
 */
function plan(ctx: CanvasRenderingContext2D, map: MapView, at: (x: number, y: number) => readonly [number, number], s: number, note: number, blot = s * F.relayMark): void {
  const line = note * F.routeLine
  const halo = line * (1 + 2 * F.routeHalo)
  const reach = (kind: MapView['route'][number]['kind']) => (kind === 'relay' ? blot : s * (kind === 'station' ? F.stationRing : F.goalRing + F.ringGap))
  const stops = map.route.map((stop) => ({ kind: stop.kind, done: stop.done, at: at(stop.x, stop.y), via: stop.via.map((p) => at(p.x, p.y)) }))
  // R114, round ten: every errand (a relay the board numbers), its blot hollow once thrown, and its number.
  // Round fifteen (05 section 2): each job inked with its place's shape, no number; crossed once pulled.
  const jobs = map.markers.flatMap((m) => (m.board === undefined ? [] : [{ board: m.board, done: m.kind === 'relayOn', where: at(m.x, m.y), shape: m.shape ?? 'lever' }]))
  // Shapes that would lie on one another step aside (the coordinator's look at candidate 9a5c0cb8: five round the lab
  // in one heap could not be counted), each on a short blue lead from where its job is.
  const apart = stepAside(jobs.map((j) => j.where), s * F.shapeCells * F.shapeApart)
  const errands = jobs.map((j, i) => ({ ...j, at: apart[i]! }))
  const errand = (s * F.shapeCells) / 2
  // Round ten: where you will wake, a station's ring and tick, when the route does not ring it already.
  const wake = map.wake && !map.route.some((stop) => stop.kind === 'station' && stop.done) ? at(map.wake.x, map.wake.y) : null
  // The shapes, filled, grown by `grow` all round (the paper halo under them).
  // Round sixteen: a shape the kit inks (jobInk: its own pale outline, its blue, its cross once pulled) is the kit's;
  // only one it has not (a bare lever) is my own grid on the paper halo, crossed below.
  const shapes = (grow: number): void => {
    for (const e of errands) {
      if (!kitShape(e.shape)) inkShape(ctx, e.shape, e.at[0], e.at[1], s * F.shapeCells, grow)
      else if (grow === 0) jobInk(ctx, e.shape, e.at[0], e.at[1], s * F.shapeCells, e.done)
    }
  }
  // The lines and rings as one path; the relay's blot filled apart.
  const path = (): void => {
    ctx.beginPath()
    stops.forEach((stop, i) => {
      const [x, y] = stop.at
      const rings = stop.kind === 'goal' ? [F.goalRing, F.goalRing + F.ringGap] : stop.kind === 'station' ? [F.stationRing] : []
      for (const r of rings) {
        ctx.moveTo(x + s * r, y)
        ctx.arc(x, y, s * r, 0, Math.PI * 2)
      }
      // Round eleven (stranger F: "draw where the night ends on the map so the errands lead somewhere"): the way out
      // is the strongpoint's H, the letter on its pad, inside its double ring.
      if (stop.kind === 'goal') {
        const [hw, hh] = [s * F.goalRing * F.goalH * DIGIT_WIDTH, s * F.goalRing * F.goalH]
        ctx.moveTo(x - hw / 2, y - hh / 2)
        ctx.lineTo(x - hw / 2, y + hh / 2)
        ctx.moveTo(x + hw / 2, y - hh / 2)
        ctx.lineTo(x + hw / 2, y + hh / 2)
        ctx.moveTo(x - hw / 2, y)
        ctx.lineTo(x + hw / 2, y)
      }
      // A relay already woken is its blot's ring, hollow: in round eight's play its solid blot read as one still to wake.
      if (stop.kind === 'relay' && stop.done) {
        ctx.moveTo(x + reach('relay'), y)
        ctx.arc(x, y, reach('relay'), 0, Math.PI * 2)
      }
      const next = stops[i + 1]
      if (next) leg(ctx, [stop.at, ...next.via, next.at], reach(stop.kind), reach(next.kind))
    })
  }
  // Round eight: why the line bends (claw marks at each pack it bends round) and what is done (a tick at the stop).
  const packs = (): void => {
    ctx.beginPath()
    for (const stop of map.route) for (const p of stop.shuns) claws(ctx, ...at(p.x, p.y), s * F.clawCells)
  }
  const ticked = (x: number, y: number, kind: MapView['route'][number]['kind']) => {
    const d = reach(kind) * Math.SQRT1_2 + s * F.tickGap
    tick(ctx, x + d, y - d, s * F.tickCells)
  }
  const asides = (): void => {
    ctx.beginPath()
    for (const stop of map.route) if (stop.done) ticked(...at(stop.x, stop.y), stop.kind)

  }
  // Round eleven (04 section 7): what the night supplied, which the player did not build, a hut in the same ink:
  // a square under a roof.
  const supplied = (): void => {
    ctx.beginPath()
    const h = s * F.suppliedCells
    for (const p of map.supplied) {
      const [x, y] = at(p.x, p.y)
      ctx.rect(x - h / 2, y - h / 4, h, (h * 3) / 4)
      ctx.moveTo(x - (h * 2) / 3, y - h / 4)
      ctx.lineTo(x, y - (h * 3) / 4)
      ctx.lineTo(x + (h * 2) / 3, y - h / 4)
    }
  }
  // Over the blots, so a station beside an errand still shows its ring and tick.
  const woken = (): void => {
    ctx.beginPath()
    if (!wake) return
    const r = reach('station')
    ctx.moveTo(wake[0] + r, wake[1])
    ctx.arc(wake[0], wake[1], r, 0, Math.PI * 2)
    ticked(...wake, 'station')
  }
  const blots = (grow: number): void => {
    ctx.beginPath()
    const dark = stops.filter((stop) => stop.kind === 'relay' && !stop.done).map((stop) => [stop.at, reach('relay')] as const)
    for (const [[x, y], r] of dark) {
      ctx.moveTo(x + r + grow, y)
      ctx.arc(x, y, r + grow, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // A paper halo under all of it, so the route reads over a red roof, a dark wood and the notes.
  ctx.strokeStyle = F.paper
  ctx.fillStyle = F.paper
  ctx.lineWidth = halo
  path()
  ctx.stroke()
  asides()
  ctx.stroke()
  shapes((halo - line) / 2)
  ctx.lineWidth = halo
  blots((halo - line) / 2)
  woken()
  ctx.stroke()
  ctx.lineWidth = line * F.clawLine + (halo - line)
  packs()
  ctx.stroke()
  ctx.strokeStyle = F.blue
  ctx.fillStyle = F.blue
  ctx.lineWidth = line
  path()
  ctx.stroke()
  asides()
  ctx.stroke()
  ctx.beginPath()
  for (const e of errands) {
    if (Math.hypot(e.at[0] - e.where[0], e.at[1] - e.where[1]) <= errand) continue
    ctx.moveTo(e.where[0], e.where[1])
    ctx.lineTo(e.at[0], e.at[1])
  }
  ctx.lineWidth = line / 2
  ctx.stroke()
  ctx.lineWidth = line
  shapes(0)
  blots(0)
  woken()
  ctx.stroke()
  // The cross over a pulled job's shape, on top of it.
  ctx.lineWidth = line
  ctx.beginPath()
  for (const e of errands.filter((x) => x.done && !kitShape(x.shape))) {
    const d = errand * F.crossOut
    const [x, y] = e.at
    ctx.moveTo(x - d, y - d)
    ctx.lineTo(x + d, y + d)
    ctx.moveTo(x + d, y - d)
    ctx.lineTo(x - d, y + d)
  }
  ctx.strokeStyle = F.paper
  ctx.lineWidth = halo
  ctx.stroke()
  ctx.strokeStyle = F.blue
  ctx.lineWidth = line
  ctx.stroke()
  ctx.lineWidth = line * F.clawLine
  packs()
  ctx.stroke()
  ctx.lineWidth = line
  supplied()
  ctx.stroke()
  ctx.restore()
}

/** A pack the man's line keeps clear of: three claw strokes `s` tall, slanting, about `x, y` (added to the open path). */
function claws(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  for (const k of [-1, 0, 1]) {
    const ox = x + k * s * 0.42
    ctx.moveTo(ox - s * 0.22, y + s * 0.5)
    ctx.quadraticCurveTo(ox - s * 0.02, y, ox + s * 0.22, y - s * 0.5)
  }
}

/** A digit's width, a share of its height. */
const DIGIT_WIDTH = 0.6

/** Done: a tick `s` wide with its corner at `x, y` (added to the open path). */
function tick(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.moveTo(x - s * 0.45, y - s * 0.05)
  ctx.lineTo(x - s * 0.1, y + s * 0.3)
  ctx.lineTo(x + s * 0.5, y - s * 0.4)
}

/**
 * A leg of the route through `points` (paper pixels), starting `from` pixels after the first point and
 * ending `to` pixels before the last, so the line stops at the marks it joins and their rings stay whole.
 */
function leg(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], from: number, to: number): void {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]))
  const total = lengths.reduce((a, b) => a + b, 0)
  if (total <= from + to) return
  /** The point `d` pixels along the leg. */
  const along = (d: number): readonly [number, number] => {
    let left = d
    for (let i = 0; i < lengths.length; i++) {
      const l = lengths[i]!
      if (left <= l || i === lengths.length - 1) {
        const k = l > 0 ? Math.min(1, left / l) : 0
        const [ax, ay] = points[i]!
        const [bx, by] = points[i + 1]!
        return [ax + (bx - ax) * k, ay + (by - ay) * k]
      }
      left -= l
    }
    return points.at(-1)!
  }
  ctx.moveTo(...along(from))
  let run = 0
  for (let i = 0; i < lengths.length - 1; i++) {
    run += lengths[i]!
    if (run > from && run < total - to) ctx.lineTo(...points[i + 1]!)
  }
  ctx.lineTo(...along(total - to))
}

/** The notes, thin and faint under the plan (`MAP_FACE.noteThin`, `noteAlpha`): his jottings, not his route. */
function notes(ctx: CanvasRenderingContext2D, map: MapView, at: (x: number, y: number) => readonly [number, number], s: number, line: number): void {
  ctx.save()
  ctx.globalAlpha = F.noteAlpha
  for (const n of inkedNotes(map)) note(ctx, n.kind, ...at(n.x, n.y), s, line * F.noteThin)
  ctx.restore()
}

/**
 * Round twelve (round eleven's report: "the map round the player is a knot"): the notes the map draws. A relay's
 * "still off" note is not drawn where the plan already puts a blot on that relay (an errand by number, or a stop of
 * the route still to do): the same relay said twice, the second time fainter, at the door where everything is.
 */
export function inkedNotes(map: MapView): MapView['notes'] {
  const blots = [...map.markers.filter((m) => m.board !== undefined), ...map.route.filter((s) => s.kind === 'relay' && !s.done)]
  return map.notes.filter((n) => n.kind !== 'relayDead' || !blots.some((b) => Math.hypot(b.x - n.x, b.y - n.y) < 1))
}

/**
 * R88: the stops of the man's route that the circle covers on the paper but cannot show, each with its
 * place on the rim in its direction and that direction (`ux`, `uy`, out of the circle). A stop already done is not among them: its rim mark was the same
 * solid blot as a relay still to wake, and in round eight's thrill play it sent me back from the
 * station to the relay I had already woken.
 */
export function rimStops(
  route: MapView['route'],
  at: (x: number, y: number) => readonly [number, number],
  c: Pick<ReturnType<typeof circleOf>, 'r' | 'near' | 'px0' | 'py0' | 'cx' | 'cy'>,
): { kind: MapView['route'][number]['kind']; x: number; y: number; ux: number; uy: number }[] {
  const out: { kind: MapView['route'][number]['kind']; x: number; y: number; ux: number; uy: number }[] = []
  for (const stop of route) {
    if (stop.done) continue
    const [sx, sy] = at(stop.x, stop.y)
    const dx = (sx - c.px0) * c.near
    const dy = (sy - c.py0) * c.near
    const d = Math.hypot(dx, dy)
    const covered = Math.hypot(sx - c.cx, sy - c.cy) <= c.r
    if (d <= c.r || !covered) continue
    out.push({ kind: stop.kind, x: c.cx + (dx / d) * c.r, y: c.cy + (dy / d) * c.r, ux: dx / d, uy: dy / d })
  }
  return out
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
 * show inside it, each with its number, its place on the rim in its direction and that direction, as `rimStops`.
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
 * A stop of the man's route as a small copy of its own mark on the circle's rim, on paper so it reads
 * over the line, behind an ink arrowhead on the rim pointing out of the circle (`ux`, `uy`) the way the
 * stop lies: round nine's strangers read the bare rim mark as a place to walk to.
 */
function rimMark(ctx: CanvasRenderingContext2D, kind: MapView['route'][number]['kind'], x: number, y: number, ux: number, uy: number, s: number, line: number): void {
  const rings = kind === 'goal' ? [F.goalRing, F.goalRing + F.ringGap] : kind === 'station' ? [F.stationRing] : []
  const outer = s * (rings.at(-1) ?? F.relayMark)
  // The mark just inside the rim, the arrowhead's base on the rim and its point beyond it.
  const head = outer * F.rimArrow
  const [mx, my] = [x - ux * (outer + line), y - uy * (outer + line)]
  const arrow = () => {
    ctx.beginPath()
    ctx.moveTo(x + ux * head, y + uy * head)
    ctx.lineTo(x - uy * outer, y + ux * outer)
    ctx.lineTo(x + uy * outer, y - ux * outer)
    ctx.closePath()
  }
  ctx.fillStyle = F.paper
  ctx.strokeStyle = F.paper
  ctx.lineWidth = line * 1.1
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(mx, my, outer + line, 0, Math.PI * 2)
  ctx.fill()
  arrow()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = F.blue
  arrow()
  ctx.fill()
  x = mx
  y = my
  ctx.strokeStyle = F.blue
  ctx.fillStyle = F.blue
  ctx.lineWidth = line
  ctx.beginPath()
  if (kind === 'relay') {
    ctx.arc(x, y, s * F.relayMark, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  for (const r of rings) {
    ctx.moveTo(x + s * r, y)
    ctx.arc(x, y, s * r, 0, Math.PI * 2)
  }
  ctx.stroke()
}

/** One note in blue ink, `s` across, its strokes `line` wide: bold enough to survive the night's print of the map in your hands. */
function note(ctx: CanvasRenderingContext2D, kind: MapNoteKind, x: number, y: number, s: number, line: number): void {
  ctx.strokeStyle = F.blue
  ctx.lineWidth = line
  ctx.lineCap = 'round'
  ctx.beginPath()
  switch (kind) {
    case 'fenceDown':
      // A zigzag across the broken fence.
      ctx.moveTo(x - s, y - s * 0.3)
      for (let k = 1; k <= 4; k++) ctx.lineTo(x - s + (k * s) / 2, y + (k % 2 ? s * 0.3 : -s * 0.3))
      break
    case 'relayDead':
      ctx.arc(x, y, s * 0.6, 0, Math.PI * 2)
      break
    case 'relayRestored':
      ctx.arc(x, y, s * 0.6, 0, Math.PI * 2)
      ctx.moveTo(x - s * 0.3, y)
      ctx.lineTo(x - s * 0.05, y + s * 0.3)
      ctx.lineTo(x + s * 0.35, y - s * 0.3)
      break
    case 'body':
      ctx.moveTo(x - s * 0.5, y - s * 0.5)
      ctx.lineTo(x + s * 0.5, y + s * 0.5)
      ctx.moveTo(x + s * 0.5, y - s * 0.5)
      ctx.lineTo(x - s * 0.5, y + s * 0.5)
      break
    case 'brokenIn':
      // Ringed and hatched over the building: the ring reads on the grass round a building drawn in blue.
      ctx.moveTo(x + s, y)
      ctx.arc(x, y, s, 0, Math.PI * 2)
      for (let k = -1; k <= 1; k++) {
        ctx.moveTo(x - s * 0.6 + k * s * 0.5, y + s * 0.6)
        ctx.lineTo(x + s * 0.6 + k * s * 0.5, y - s * 0.6)
      }
      break
    case 'wreck':
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4
        ctx.moveTo(x - Math.cos(a) * s * 0.6, y - Math.sin(a) * s * 0.6)
        ctx.lineTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6)
      }
      break
  }
  ctx.stroke()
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

/** Round fifteen: a place's shape (src/assets/firstperson/places.ts) filled in the current fill, `w` wide, centred on `x, y`, each run grown by `grow`. */
/** Round sixteen: a place the kit's ten shapes draw (src/assets/looks/brochure/jobs.ts jobShapes). */
function kitShape(shape: PlaceShape | undefined): shape is JobShape {
  return shape !== undefined && (jobShapes as readonly string[]).includes(shape)
}

function inkShape(ctx: CanvasRenderingContext2D, shape: PlaceShape, x: number, y: number, w: number, grow: number): void {
  const p = w / PLACE_WIDTH
  const [x0, y0] = [x - w / 2, y - (p * PLACE_HEIGHT) / 2]
  for (const r of placeRuns(shape)) ctx.fillRect(x0 + r.x * p - grow, y0 + r.y * p - grow, r.w * p + 2 * grow, p + 2 * grow)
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
