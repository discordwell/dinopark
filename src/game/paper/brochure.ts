/**
 * home/paper-map, 2026-12-22 (R240): how the sheet is drawn, the park's own brochure map. The ground lies in plan with north up,
 * so a way on the paper is the way on foot; what stands on it is the kit's own models printed larger than life, as pictorial
 * park maps do. Three sizes of thing for three distances: the animals, their names and the great places read at arm's
 * length; what each building is, the gates and the kinds of animal read at the face.
 */
import { drawnScale } from '../../core/data/genes.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { PaperBuildingKind, PaperPen, PaperPlace } from '../../contract/paper.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { SPECIES } from '../../core/data/species.ts'
import { FONT } from './fonts/faces.ts'
import { around, between, boxesOf, grown, overlap, placeWords, plainly, roomsIn, type Ground, type Wish } from './labels.ts'
import type { Box, SheetDrawing, PrintedThing, PrintedWord, SheetContext } from './sheet.ts'
import { animalOf, nthOfKind } from './brochure/animal.ts'
import { INK, LEAST_TYPE, TYPE, linesOf, say, sizeOf, type Set as Setting } from './brochure/ink.ts'
import { drawGround, WAY } from './brochure/ground.ts'
import { cross, deck, fence, gallery, gate, hatch, markOn, MOAT, nthMark, outline, shapeOf, stairs, stand, wayMark } from './brochure/marks.ts'
import { drawPanel, frame } from './brochure/panel.ts'
import { drawCable, drawGlass, drawStation, drawStop, drawTrack, wayStation } from './brochure/rides.ts'
import { wear } from './brochure/wear.ts'

export const SHEET_SHAPE = { width: 1060, height: 620, map: { x: 26, y: 30, w: 840, h: 560 } } as const

/** Folded four across and two down, as it came off the wall (held.ts bends it there). */
export const FOLDS = { across: [265, 530, 795], down: [310] } as const

export const hunts = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')

/** What each building is called, and how wide its picture is printed. */
export const BUILDING: Readonly<Record<PaperBuildingKind, { readonly asset: AssetName; readonly name: string; readonly width: number }>> = {
  visitorCenter: { asset: 'building.visitor-center', name: 'Visitor center', width: 45 },
  laboratory: { asset: 'building.lab', name: 'Laboratory', width: 44 },
  yard: { asset: 'building.yard', name: "Keepers' yard", width: 36 },
  controlRoom: { asset: 'building.bunker', name: 'Control room', width: 30 },
  shelter: { asset: 'building.strongpoint', name: 'Staff shelter', width: 27 },
  station: { asset: 'station.security', name: 'Security', width: 17.5 },
  // Each its own, by its record (PaperBuilding.heart).
  heart: { asset: 'building.heart', name: '', width: 0 },
}
const PLACE: Readonly<Record<PaperPlace['kind'], string>> = { townGate: 'Town gate', airfield: 'Airfield', guardPost: 'Guard post' }

type Point = readonly [number, number]

/** A pen that lies against the park's wall has its fence printed this far inside the wall, so that side is seen to be fenced. */
const BY_THE_WALL = 4.6
const insideTheWall = ([x, y]: Point): Point => [clampTo(x, SHEET_SHAPE.map.x, SHEET_SHAPE.map.w), clampTo(y, SHEET_SHAPE.map.y, SHEET_SHAPE.map.h)]
const clampTo = (v: number, from: number, span: number): number => Math.min(from + span - BY_THE_WALL, Math.max(from + BY_THE_WALL, v))

/** The navy round a great place's name. */
const PLATE = 3

const strong = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

export const brochure: SheetDrawing = {
  shape: SHEET_SHAPE,
  faces: [
    { family: 'Dinopark Name', url: FONT.url('LilitaOne') },
    { family: 'Dinopark Label', url: FONT.url('BarlowSemiCondensed-SemiBold') },
    { family: 'Dinopark Slant', url: FONT.url('BarlowSemiCondensed-MediumItalic') },
  ],
  draw(c) {
    const { ctx, paper, at, k } = c
    const words: PrintedWord[] = []
    const things: PrintedThing[] = []
    const thing = (key: string, what: PrintedThing['what'], box: Box): Box => {
      things.push({ key, what, box })
      return box
    }
    ctx.fillStyle = INK.paper
    ctx.fillRect(0, 0, SHEET_SHAPE.width, SHEET_SHAPE.height)
    ctx.save()
    ctx.beginPath()
    ctx.rect(SHEET_SHAPE.map.x, SHEET_SHAPE.map.y, SHEET_SHAPE.map.w, SHEET_SHAPE.map.h)
    ctx.clip()
    drawGround(c)
    for (const p of paper.pens) penGround(c, p)

    // Trees, clear of the ways, the pens and whatever stands near.
    drawTrees(c)

    for (const p of paper.pens) {
      fence(ctx, p.outline.map(at).map(insideTheWall), p.fence)
      for (const g of p.gates) {
        // An open ground's gate is drawn on its own side of a fence it shares with a pen, so it is read as the ground's.
        const [gx, gy] = at(g.at)
        const inside = p.kind === 'ground' ? 3.2 : 0
        thing(`pen:${p.id}`, 'gate', gate(ctx, [gx - g.out.x * inside, gy - g.out.z * inside], [g.out.x, g.out.z], g.for))
      }
      if (p.hatch) thing(`pen:${p.id}`, 'hatch', hatch(ctx, at(p.hatch)))
      if (p.front) {
        // The deck stands against the fence, before the cell guests stand on.
        const [fx, fy] = at(p.front.at)
        const half = (paper.site.cell * k) / 2
        const { to } = p.front
        const spot: Point = [fx + to.x * half, fy + to.z * half]
        // Where a gate stands in the same stretch of fence the two are drawn side by side.
        const by = p.gates.map((g) => at(g.at)).find((g) => Math.abs((g[0] - spot[0]) * to.x + (g[1] - spot[1]) * to.z) < 3 && Math.hypot(g[0] - spot[0], g[1] - spot[1]) < 21)
        const aside = by === undefined ? 0 : (21.5 - Math.hypot(by[0] - spot[0], by[1] - spot[1])) * ((spot[0] - by[0]) * to.z + (spot[1] - by[1]) * to.x >= 0 ? 1 : -1)
        thing(`pen:${p.id}`, 'front', deck(ctx, [spot[0] + Math.abs(to.z) * aside, spot[1] + Math.abs(to.x) * aside], [-to.x, -to.z], p.front.tower))
      }
    }

    // The ways up out of the keepers' cuts, each at the wall it goes up from.
    paper.lines.forEach((l, i) => {
      if (l.kind !== 'steps') return
      const [foot, head] = [at(l.at[0]!), at(l.at[l.at.length - 1]!)]
      const long = Math.hypot(head[0] - foot[0], head[1] - foot[1])
      thing(`up:${i}`, 'stairs', stairs(ctx, foot, [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long]))
    })

    // R402: an area's own way to its hall runs under whatever stands there.
    for (const b of paper.buildings) if (b.own !== undefined) gallery(ctx, b.own.runs.map(at))
    // What stands on the ground, from the north down so that the nearer covers the farther.
    interface Standing { readonly key: string; readonly y: number; draw(): Box }
    const standing: Standing[] = [
      ...paper.buildings.map((b): Standing => {
        const [x, y] = at(b.at)
        const { asset, width } = BUILDING[b.kind]
        const { heart } = b
        if (heart !== undefined) return {
          key: b.key,
          // A yard lies under everything that stands on it.
          y: heart.flat ? y - 1000 : y + (b.size.z * k) / 2,
          draw: () => {
            const box = stand(c, { asset, variant: heart.variant, turn: heart.flat ? 0 : (Math.atan2(b.door.x, b.door.z) * 180) / Math.PI, pitch: heart.flat ? 90 : 52 }, [x, y], b.size.x * k * (heart.flat ? 0.98 : 0.86))
            if (b.hatch === undefined) return box
            // Its hatch is under its roof (far-5, 454 to 480 and 1650 to 1770: at the picture's corner, wherever it lay, it was looked for in the pen beside it and in a heap of straw).
            return boxesOf([box, b.own === undefined ? hatch(ctx, markOn(at(b.hatch), box)) : wayMark(ctx, markOn(at(b.hatch), box), b.own.way)])
          },
        }
        return {
          key: b.key,
          y,
          draw: () => {
            const box = stand(c, { asset, turn: 0, pitch: 40, ...(b.kind === 'station' ? { clip: 'staffed' as const } : b.kind === 'visitorCenter' || b.kind === 'laboratory' || b.kind === 'yard' ? {} : { clip: 'closed' as const }) }, [x, y + (b.kind === 'station' ? 3 : 0)], width)
            if (b.aid !== true) return box
            const mark: Point = [box.x + box.w - 1.5, box.y + 2.5]
            cross(ctx, mark, 4)
            return boxesOf([box, { x: mark[0] - 5, y: mark[1] - 5, w: 10, h: 10 }])
          },
        }
      }),
      ...paper.places.map((p): Standing => {
        const [x, y] = at(p.at)
        return {
          key: p.kind,
          // The apron lies flat under everything; the guard post stands before the control room's door, never behind the dome.
          y: p.kind === 'airfield' ? y - 40 : p.kind === 'guardPost' ? y + 12 : y,
          draw: () => {
            if (p.kind === 'townGate') return stand(c, { asset: 'gate.containment', turn: 180, pitch: 35, clip: 'closed' }, [x, y], 31)
            if (p.kind === 'guardPost') return stand(c, { asset: 'station.checkpoint', turn: 0, pitch: 35 }, [x + 1.5, y + 3], 15)
            // The whole apron, moved toward the shelter until it stands clear of every pen's fence.
            const { front } = p
            let [ax, ay] = [x, y]
            const cells = paper.pens.flatMap((q) => q.cells.map((v) => cellBox(c, v)))
            for (let i = 0; i < 12 && cells.some((q) => overlap(q, { x: ax - APRON, y: ay - APRON, w: 2 * APRON, h: 2 * APRON }) > 0); i++) [ax, ay] = [ax - front.x * 1.5, ay - front.z * 1.5]
            return airfield(c, [ax, ay])
          },
        }
      }),
    ].sort((a, b) => a.y - b.y)
    const rides = (paper.rides ?? []).flatMap((ride, r) => ride.posts.flatMap((p, i) => (p.station ? [{ key: `ride:${r}:${i}`, name: ride.name, draw: () => (p.way ? wayStation(c, ride, i) : drawStation(c, ride, i)) }] : [])))
    // R326: his coasters' rails under the cables, which hang over them; names keep off both.
    const tracks = paper.tracks ?? [], halls = (paper.glass ?? []).flatMap((g) => drawGlass(c, g)), run = [...halls, ...tracks.flatMap((t) => drawTrack(c, t))]
    for (const [t, track] of tracks.entries()) rides.push({ key: `track:${t}`, name: track.name, draw: () => drawStop(c, track) })
    for (const ride of paper.rides ?? []) drawCable(c, ride)
    const boxes = new Map<string, Box>()
    for (const s of rides) boxes.set(s.key, thing(s.key, 'building', s.draw()))
    for (const s of standing) boxes.set(s.key, thing(s.key, s.key in PLACE ? 'place' : 'building', s.draw()))

    // The animals and their names, each in its own pen's free room.
    for (const p of paper.pens) {
      const solid = things.filter((t) => t.what !== 'animal').map((t) => t.box), beside = fillPen(c, p, [...solid, ...run])
      // Where his own rails or his glass leave no room beside them, the animal and its name are printed over them: a pen with neither does not tell him what lives in it.
      const put = beside.animal === null && beside.words.length === 0 && run.length > 0 ? fillPen(c, p, solid) : beside
      if (put.animal) thing(`pen:${p.id}`, 'animal', put.animal)
      words.push(...put.words)
    }

    // The places' and the buildings' names, all placed at once.
    const ground: Ground[] = [
      ...things.map((t) => ({ box: t.box, cost: Infinity })),
      ...words.map((w) => ({ box: grown(w.box, 1), cost: Infinity })),
      ...paper.pens.flatMap((p) => p.cells.map((q) => ({ box: cellBox(c, q), cost: Infinity }))),
      ...paper.paths.map((r) => ({ box: grown(boxesOf([point(at(r.a)), point(at(r.b))]), WAY.path / 2), cost: 0.22 })),
      ...paper.lanes.map((r) => ({ box: grown(boxesOf([point(at(r.a)), point(at(r.b))]), WAY.lane / 2), cost: 0.1 })),
      ...paper.rock.map((q) => ({ box: cellBox(c, q), cost: 0.02 })),
      ...run.map((box) => ({ box, cost: 0.6 })),
    ]
    const names: { readonly id: string; readonly of: string; readonly set: Setting; readonly plate: boolean }[] = [
      ...paper.places.map((p) => ({ id: p.kind, of: p.kind, plate: p.kind !== 'guardPost', set: p.kind === 'guardPost' ? { text: p.name ?? PLACE[p.kind], font: TYPE.name, size: 12.5 } : { text: p.name ?? PLACE[p.kind], font: TYPE.name, size: 14.5, ink: INK.cream } })),
      ...paper.buildings.map((b) => ({ id: b.key, of: b.key, plate: false, set: b.kind === 'station' ? { text: BUILDING.station.name, font: TYPE.label, size: LEAST_TYPE } : b.heart !== undefined ? { text: b.heart.name, font: TYPE.name, size: 11 } : { text: BUILDING[b.kind].name, font: TYPE.name, size: b.kind === 'controlRoom' ? 12.5 : 11 } })),
      // The high land's old lift has no name (R402).
      ...rides.filter((s) => s.name !== '').map((s) => ({ id: s.key, of: s.key, plate: false, set: { text: s.name, font: TYPE.name, size: LEAST_TYPE } })),
    ]
    const wishes = names.map(({ id, of, set, plate }): Wish => {
      const m = sizeOf(ctx, set)
      const pad = plate ? PLATE : 0
      const [w, h] = [m.w + 2 * pad, m.h + 2 * pad]
      const own = boxes.get(of)!
      const others = [...boxes].filter(([key]) => key !== of).map(([, box]) => box)
      return { id, w, h, spots: plainly(around(own, w, h, 1.4, { rings: plate ? 14 : 8, step: 2.4, order: plate ? 'above' : id === 'guardPost' ? 'right' : 'below' }), w, h, own, others) }
    })
    const field = grown(SHEET_SHAPE.map, -3)
    const placed = placeWords(wishes, ground, field)
    for (const n of names) {
      const where = placed.get(n.id)!.box
      const own = boxes.get(n.of)!
      const off = between(where, own)
      const tied = off > 9 || [...boxes].some(([key, box]) => key !== n.of && between(where, box) + 1 < off)
      if (tied) {
        // Moved off by a crowd, or nearer to a neighbour: a line ties it to its thing.
        const near = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))
        const [ox, oy] = [own.x + own.w / 2, own.y + own.h / 2]
        ctx.beginPath()
        ctx.moveTo(near(ox, where.x, where.x + where.w), near(oy, where.y, where.y + where.h))
        ctx.lineTo(near(where.x + where.w / 2, own.x + 2, own.x + own.w - 2), near(where.y + where.h / 2, own.y + 2, own.y + own.h - 2))
        ctx.strokeStyle = INK.cream
        ctx.lineWidth = 3.6
        ctx.stroke()
        ctx.strokeStyle = INK.navy
        ctx.lineWidth = 1.7
        ctx.stroke()
      }
      if (n.plate) {
        ctx.beginPath()
        ctx.roundRect(where.x, where.y, where.w, where.h, 2.6)
        ctx.fillStyle = INK.navy
        ctx.fill()
        ctx.strokeStyle = INK.cream
        ctx.lineWidth = 0.7
        ctx.beginPath()
        ctx.roundRect(where.x + 1.1, where.y + 1.1, where.w - 2.2, where.h - 2.2, 1.8)
        ctx.stroke()
        say(ctx, n.set, where.x + PLATE, where.y + PLATE)
      } else say(ctx, { ...n.set, halo: INK.cream }, where.x, where.y)
      words.push({ text: n.set.text, of: n.of, box: where, ...(tied ? { tied } : {}) })
    }
    ctx.restore()

    frame(c, SHEET_SHAPE.map)
    drawPanel(c, { x: SHEET_SHAPE.map.x + SHEET_SHAPE.map.w + 16, y: 18, w: SHEET_SHAPE.width - SHEET_SHAPE.map.x - SHEET_SHAPE.map.w - 34, h: SHEET_SHAPE.height - 36 })
    wear(ctx, SHEET_SHAPE.width, SHEET_SHAPE.height, FOLDS, { x: 902, y: 556, r: 36 })
    const busy = [...paper.rock.map((q) => cellBox(c, q)), ...paper.pens.flatMap((p) => p.cells.map((q) => cellBox(c, q))), ...[...paper.paths, ...paper.lanes].map((r) => grown(boxesOf([point(at(r.a)), point(at(r.b))]), WAY.lane / 2))]
    return { words, things, busy }
  },
}

const point = (p: Point): Box => ({ x: p[0], y: p[1], w: 0, h: 0 })
function cellBox({ at, k, paper }: SheetContext, corner: { readonly x: number; readonly z: number }): Box {
  const [x, y] = at(corner)
  return { x, y, w: paper.site.cell * k, h: paper.site.cell * k }
}

/** A pen's floor: sand for the animals that graze, clay for the ones that hunt. */
function penGround(c: SheetContext, p: PaperPen): void {
  outline(c.ctx, p.outline.map(c.at).map(insideTheWall))
  c.ctx.fillStyle = hunts(p.species) ? INK.hunter : INK.grazer
  c.ctx.fill()
}

/** Half the apron's width. */
const APRON = 13.6

/** The apron where the park's helicopters stand. */
function airfield(c: SheetContext, [x, y]: Point): Box {
  const { ctx } = c
  const r = APRON - 1.4
  ctx.beginPath()
  ctx.ellipse(x, y, r + 1.4, r + 1.4, 0, 0, Math.PI * 2)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(x, y, r, r, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#b9c4c0'
  ctx.fill()
  ctx.strokeStyle = INK.cream
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.ellipse(x, y, r - 2.4, r - 2.4, 0, 0, Math.PI * 2)
  ctx.stroke()
  const flying = stand(c, { asset: 'vehicle.helicopter', turn: 70, pitch: 30 }, [x, y - 1], 25, { middle: true, line: 0.9 })
  return boxesOf([{ x: x - r - 1.4, y: y - r - 1.4, w: 2 * r + 2.8, h: 2 * r + 2.8 }, flying])
}

function drawTrees(c: SheetContext): void {
  const { paper, k } = c
  const side = paper.site.cell
  const cell = side * k
  // By the map's own seed-free rule: each wood cell has its trees where the cell's own number puts them.
  const busy: Box[] = [
    ...paper.pens.flatMap((p) => p.cells.map((q) => cellBox(c, q))),
    ...[...paper.paths, ...paper.lanes].map((r) => grown(boxesOf([point(c.at(r.a)), point(c.at(r.b))]), 7)),
    ...paper.buildings.map((b) => (b.heart !== undefined ? { x: c.at(b.at)[0] - (b.size.x * c.k) / 2, y: c.at(b.at)[1] - (b.size.z * c.k) / 2, w: b.size.x * c.k, h: b.size.z * c.k } : { x: c.at(b.at)[0] - BUILDING[b.kind].width / 2, y: c.at(b.at)[1] - 24, w: BUILDING[b.kind].width, h: 34 })),
  ]
  const trees = paper.trees.flatMap((t) => {
    const [x, y] = c.at(t)
    const n = Math.round(t.x / side) * 31 + Math.round(t.z / side) * 17
    return [[0.27, 0.42], [0.74, 0.5], [0.46, 0.92]].map(([fx, fy], i) => ({ x: x + (fx! + (((n * (i + 3)) % 11) - 5) * 0.02) * cell, y: y + (fy! + (((n * (i + 5)) % 7) - 3) * 0.02) * cell, palm: (n + i) % 4 === 0 }))
  })
  for (const t of trees.sort((a, b) => a.y - b.y)) {
    if (busy.some((b) => t.x > b.x - 5 && t.x < b.x + b.w + 5 && t.y > b.y - 1 && t.y < b.y + b.h + 10)) continue
    stand(c, { asset: t.palm ? 'plant.areca' : 'plant.sea-almond', pitch: 35 }, [t.x, t.y], t.palm ? 10 : 12.5, { line: 0.7 })
  }
}

/**
 * An animal and its name in its pen: the largest picture and the largest name its free ground holds, the words under the
 * animal, or beside it where the ground is long and low; in a ground of odd shape, each in the best room of its own.
 */
function fillPen(c: SheetContext, p: PaperPen, near: readonly Box[]): { readonly animal: Box | null; readonly words: readonly PrintedWord[] } {
  const { ctx } = c
  const of = animalOf(p)
  const tall = shapeOf(c, of)
  let kinds = p.kind === 'ground' ? [`${p.head} ${((s) => (s.endsWith('s') || p.head === 1 ? s : `${s}s`))(SPECIES[p.species].name.toLowerCase())}`] : [p.breed === undefined ? SPECIES[p.species].name : `${p.breed} ${SPECIES[p.species].name.toLowerCase()}`]
  const cells = p.cells.map((q) => cellBox(c, q))
  const edge = p.fence === 'moat' ? MOAT + 3 : 4.2
  // The fence's own line, along every side of a cell that is the pen's edge.
  const line = cells.flatMap((q) => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).flatMap(([dx, dy]) => (cells.some((o) => Math.abs(o.x - q.x - dx * q.w) < 1 && Math.abs(o.y - q.y - dy * q.h) < 1) ? [] : [dx !== 0 ? { x: dx > 0 ? q.x + q.w - edge : q.x, y: q.y, w: edge, h: q.h } : { x: q.x, y: dy > 0 ? q.y + q.h - edge : q.y, w: q.w, h: edge }])))
  const { map } = SHEET_SHAPE
  const wall = BY_THE_WALL + edge
  const walls: Box[] = [{ x: map.x, y: map.y, w: map.w, h: wall }, { x: map.x, y: map.y + map.h - wall, w: map.w, h: wall }, { x: map.x, y: map.y, w: wall, h: map.h }, { x: map.x + map.w - wall, y: map.y, w: wall, h: map.h }]
  const keepOff = [...line, ...walls, ...near.map((n) => grown(n, 1.4))]
  const rooms = roomsIn(cells, keepOff, { w: 24, h: 14 })

  /** The words as set at `size` on `lines`, their box's size and each line's place in it. */
  interface Block { readonly w: number; readonly h: number; readonly size: number; readonly rows: readonly { readonly set: Setting; readonly x: number; readonly y: number }[] }
  const block = (size: number, lines: readonly string[]): Block => {
    const sets: Setting[] = [...lines.map((text) => ({ text, font: TYPE.name, size })), ...kinds.map((text) => ({ text, font: TYPE.label, size: LEAST_TYPE }))]
    const sizes = sets.map((s) => sizeOf(ctx, s))
    const w = Math.max(...sizes.map((s) => s.w))
    let y = 0
    const rows = sets.map((set, i) => {
      const row = { set, x: (w - sizes[i]!.w) / 2, y }
      y += sizes[i]!.h + 2.2
      return row
    })
    return { w, h: y - 2.2, size, rows }
  }
  interface Fit { readonly score: number; readonly animal: Box | null; readonly words: Box; readonly block: Block }
  let best: Fit | null = null
  const offer = (f: Fit): void => void (best = best === null || f.score > best.score ? f : best)
  const worth = (w: number, size: number): number => Math.min(w, 96) * 1.5 + size * 9
  const inRoom = (r: Box, w: number): Box => ({ x: r.x + (r.w - w) / 2, y: r.y + (r.h - w * tall) / 2, w, h: w * tall })
  // Those with a name on a range may stand one under another (R425).
  const names = p.name === null ? [[]] : [...linesOf(strong(p.name)), ...(p.named && p.named.length > 1 ? [p.named.slice(0, 4).map((n) => strong(n.name))] : [])]
  const search = (): void => {
  for (const lines of names)
    for (const size of p.name === null ? [0] : [15, 14, 13, 12, 11, 10, 9, 8]) {
      const b = block(size, lines)
      for (const r of rooms) {
        if (b.w > r.w || b.h > r.h) continue
        if (b.h + 17 <= r.h) {
          const h = Math.min(r.h - b.h - 3, r.w * tall, 64)
          const w = h / tall
          const top = r.y + (r.h - h - 3 - b.h) / 2
          offer({ score: worth(w, size) - lines.length * 4, block: b, animal: { x: r.x + (r.w - w) / 2, y: top, w, h }, words: { x: r.x + (r.w - b.w) / 2, y: top + h + 3, w: b.w, h: b.h } })
        }
        if (b.w + 29 <= r.w) {
          const w = Math.min(r.w - b.w - 5, r.h / tall, 92)
          const left = r.x + (r.w - w - 5 - b.w) / 2
          offer({ score: worth(w, size) - 6 - lines.length * 4, block: b, animal: { x: left, y: r.y + (r.h - w * tall) / 2, w, h: w * tall }, words: { x: left + w + 5, y: r.y + (r.h - b.h) / 2, w: b.w, h: b.h } })
        }
      }
    }
  // Nowhere holds the two together well: the words in one room, the animal in what is left.
  if (best === null || (best as Fit).block.size < 11 || (best as Fit).animal!.w < 34)
    for (const lines of names)
      for (const size of [13, 11, 9, 8]) {
        const b = block(size, lines)
        for (const r of rooms.slice(0, 10)) {
          if (b.w > r.w || b.h > r.h) continue
          for (const y of [r.y + r.h - b.h, r.y]) {
            const words = { x: r.x + (r.w - b.w) / 2, y, w: b.w, h: b.h }
            const left = roomsIn(cells, [...keepOff, grown(words, 3)], { w: 20, h: 12 }).map((q) => inRoom(q, Math.min(q.w, q.h / tall, 92)))
            const animal = left.reduce<Box | null>((a, q) => (a === null || q.w > a.w ? q : a), null)
            offer({ score: worth(animal?.w ?? 0, size) - 14 - lines.length * 4, block: b, animal, words })
          }
        }
      }
  }
  search()
  // A strip of ground too narrow for the word of their kind has their names all the same, and their picture says the rest.
  if (best === null && p.named) { kinds = []; search() }
  const fit = best as Fit | null
  if (fit === null) return { animal: null, words: [] }
  let animal: Box | null = null
  if (fit.animal !== null) {
    // The shadow it stands on.
    ctx.beginPath()
    ctx.ellipse(fit.animal.x + fit.animal.w * 0.5, fit.animal.y + fit.animal.h - 0.8, fit.animal.w * 0.4, 2, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(90,50,20,.28)'
    ctx.fill()
    animal = stand(c, of, [fit.animal.x + fit.animal.w / 2, fit.animal.y + fit.animal.h / 2], fit.animal.w * Math.min(1, drawnScale(p.genes)), { middle: true, line: 0.9 })
    // Over the end of its tail, inside its own box.
    const nth = nthOfKind(c.paper.pens, p)
    if (nth !== null) nthMark(ctx, [fit.animal.x + 6.8, fit.animal.y + 6.8], nth)
  }
  return { animal, words: fit.block.rows.map((row) => ({ text: row.set.text, of: `pen:${p.id}`, box: say(ctx, c.paper.rides === undefined && c.paper.tracks === undefined ? row.set : { ...row.set, halo: hunts(p.species) ? INK.hunter : INK.grazer }, fit.words.x + row.x, fit.words.y + row.y) })) }
}
