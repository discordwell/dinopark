/**
 * home/paper-map, 2026-12-22 (R240): this lane's sheet, the park's own brochure map. The ground lies in plan with north up,
 * so a way on the paper is the way on foot; what stands on it is the kit's own models printed larger than life, as pictorial
 * park maps do. Three sizes of thing for three distances: the animals, their names and the great places read at arm's
 * length; what each building is, the gates and the kinds of animal read at the face.
 */
import type { AssetName } from '../../../contract/asset-names.ts'
import type { PaperBuildingKind, PaperPen, PaperPlace } from '../../../contract/paper.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { FB_SPECIES } from '../../../core/data/frontBack.ts'
import { SPECIES } from '../../../core/data/species.ts'
import { FONT } from '../fonts/faces.ts'
import { around, boxesOf, grown, placeWords, roomsIn, type Ground, type Wish } from '../labels.ts'
import type { Box, PaperHand, PrintedThing, PrintedWord, SheetContext } from '../sheet.ts'
import { INK, TYPE, say, sizeOf, type Set as Setting } from './a/ink.ts'
import { drawGround, WAY } from './a/ground.ts'
import { cross, deck, fence, gate, hatch, MOAT, outline, shapeOf, stand } from './a/marks.ts'
import { drawPanel, frame } from './a/panel.ts'

export const SHAPE_A = { width: 1060, height: 620, map: { x: 26, y: 30, w: 840, h: 560 } } as const

/** Each animal as it stands in its pen on the sheet: from its side, its head to the right. */
export const ANIMAL: Readonly<Record<SpeciesId, AssetName>> = {
  gallimimus: 'animal.gallimimus',
  stegosaurus: 'animal.stegosaurus',
  triceratops: 'animal.triceratops',
  diplodocus: 'animal.diplodocus',
  dilophosaurus: 'animal.dilophosaurus',
  velociraptor: 'animal.velociraptor',
  tyrannosaurus: 'animal.apex',
}
export const hunts = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')

/** What each building is called, and how wide its picture is printed. */
export const BUILDING: Readonly<Record<PaperBuildingKind, { readonly asset: AssetName; readonly name: string; readonly width: number }>> = {
  visitorCenter: { asset: 'building.visitor-center', name: 'Visitor center', width: 50 },
  laboratory: { asset: 'building.lab', name: 'Laboratory', width: 44 },
  controlRoom: { asset: 'building.bunker', name: 'Control room', width: 32 },
  shelter: { asset: 'building.strongpoint', name: 'Staff shelter', width: 27 },
  station: { asset: 'station.security', name: 'Security', width: 17.5 },
}
const PLACE: Readonly<Record<PaperPlace['kind'], string>> = { townGate: 'Town gate', airfield: 'Airfield', guardPost: 'Guard post' }

type Point = readonly [number, number]

const strong = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

export const handA: PaperHand = {
  id: 'a',
  shape: SHAPE_A,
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
    ctx.fillRect(0, 0, SHAPE_A.width, SHAPE_A.height)
    ctx.save()
    ctx.beginPath()
    ctx.rect(SHAPE_A.map.x, SHAPE_A.map.y, SHAPE_A.map.w, SHAPE_A.map.h)
    ctx.clip()
    drawGround(c)
    for (const p of paper.pens) penGround(c, p)

    // Trees, clear of the ways, the pens and whatever stands near.
    drawTrees(c)

    for (const p of paper.pens) {
      fence(ctx, p.outline.map(at), p.fence)
      for (const g of p.gates) thing(`pen:${p.id}`, 'gate', gate(ctx, at(g.at), [g.out.x, g.out.z], g.for))
      if (p.hatch) thing(`pen:${p.id}`, 'hatch', hatch(ctx, at(p.hatch)))
      if (p.front) {
        // The deck stands against the fence, before the cell guests stand on.
        const [fx, fy] = at(p.front.at)
        const half = (paper.site.cell * k) / 2
        thing(`pen:${p.id}`, 'front', deck(ctx, [fx + p.front.to.x * half, fy + p.front.to.z * half], [-p.front.to.x, -p.front.to.z], p.front.tower))
      }
    }

    // What stands on the ground, from the north down so that the nearer covers the farther.
    interface Standing { readonly key: string; readonly y: number; draw(): Box }
    const standing: Standing[] = [
      ...paper.buildings.map((b): Standing => {
        const [x, y] = at(b.at)
        const { asset, width } = BUILDING[b.kind]
        return {
          key: b.key,
          y,
          draw: () => {
            const box = stand(c, { asset, turn: 0, pitch: 40, ...(b.kind === 'station' ? { clip: 'staffed' as const } : b.kind === 'visitorCenter' || b.kind === 'laboratory' ? {} : { clip: 'closed' as const }) }, [x, y + (b.kind === 'station' ? 3 : 0)], width)
            if (b.kind !== 'station') return box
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
          y: p.kind === 'airfield' ? y - 40 : y + 0.1,
          draw: () => {
            if (p.kind === 'townGate') return stand(c, { asset: 'gate.containment', turn: 180, pitch: 35, clip: 'closed' }, [x, y], 40)
            if (p.kind === 'guardPost') return stand(c, { asset: 'station.checkpoint', turn: 0, pitch: 35 }, [x, y + 3], 14)
            return airfield(c, [x, y])
          },
        }
      }),
    ].sort((a, b) => a.y - b.y)
    const boxes = new Map<string, Box>()
    for (const s of standing) boxes.set(s.key, thing(s.key, s.key in PLACE ? 'place' : 'building', s.draw()))

    // The animals and their names, each in its own pen's free room.
    for (const p of paper.pens) {
      const own = things.filter((t) => t.what !== 'animal').map((t) => t.box)
      const put = fillPen(c, p, own)
      if (put.animal) thing(`pen:${p.id}`, 'animal', put.animal)
      words.push(...put.words)
    }

    // The places' and the buildings' names, all placed at once.
    const ground: Ground[] = [
      ...things.map((t) => ({ box: t.box, cost: Infinity })),
      ...words.map((w) => ({ box: grown(w.box, 1), cost: Infinity })),
      ...paper.pens.flatMap((p) => p.cells.map((q) => ({ box: cellBox(c, q), cost: Infinity }))),
      ...paper.paths.map((r) => ({ box: grown(boxesOf([point(at(r.a)), point(at(r.b))]), WAY.path / 2), cost: 0.05 })),
      ...paper.lanes.map((r) => ({ box: grown(boxesOf([point(at(r.a)), point(at(r.b))]), WAY.lane / 2), cost: 0.03 })),
      ...paper.rock.map((q) => ({ box: cellBox(c, q), cost: 0.02 })),
    ]
    const names: { readonly id: string; readonly of: string; readonly set: Setting; readonly plate: boolean }[] = [
      ...paper.places.map((p) => ({ id: p.kind, of: p.kind, plate: p.kind !== 'guardPost', set: p.kind === 'guardPost' ? { text: PLACE[p.kind], font: TYPE.name, size: 9 } : { text: PLACE[p.kind], font: TYPE.name, size: 13, ink: INK.cream } })),
      ...paper.buildings.map((b) => ({ id: b.key, of: b.key, plate: false, set: b.kind === 'station' ? { text: BUILDING.station.name, font: TYPE.label, size: 6.4 } : { text: BUILDING[b.kind].name, font: TYPE.name, size: 8.6 } })),
    ]
    const wishes = names.map(({ id, of, set, plate }): Wish => {
      const m = sizeOf(ctx, set)
      const pad = plate ? 3.4 : 0
      return { id, w: m.w + 2 * pad, h: m.h + 2 * pad, spots: around(boxes.get(of)!, m.w + 2 * pad, m.h + 2 * pad, 1.6, { rings: plate ? 9 : 6, step: 2.6 }) }
    })
    const field = grown(SHAPE_A.map, -3)
    const placed = placeWords(wishes, ground, field)
    for (const n of names) {
      const where = placed.get(n.id)!.box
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
        say(ctx, n.set, where.x + 3.4, where.y + 3.4)
      } else say(ctx, { ...n.set, halo: INK.cream }, where.x, where.y)
      words.push({ text: n.set.text, of: n.of, box: where })
    }
    ctx.restore()

    frame(c, SHAPE_A.map)
    drawPanel(c, { x: SHAPE_A.map.x + SHAPE_A.map.w + 16, y: 18, w: SHAPE_A.width - SHAPE_A.map.x - SHAPE_A.map.w - 34, h: SHAPE_A.height - 36 })
    return { words, things }
  },
}

const point = (p: Point): Box => ({ x: p[0], y: p[1], w: 0, h: 0 })
function cellBox({ at, k, paper }: SheetContext, corner: { readonly x: number; readonly z: number }): Box {
  const [x, y] = at(corner)
  return { x, y, w: paper.site.cell * k, h: paper.site.cell * k }
}

/** A pen's floor: sand for the animals that graze, clay for the ones that hunt. */
function penGround(c: SheetContext, p: PaperPen): void {
  outline(c.ctx, p.outline.map(c.at))
  c.ctx.fillStyle = hunts(p.species) ? INK.hunter : INK.grazer
  c.ctx.fill()
}

/** The apron where the park's helicopters stand. */
function airfield(c: SheetContext, [x, y]: Point): Box {
  const { ctx } = c
  const r = 14.5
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
  const flying = stand(c, { asset: 'vehicle.helicopter', turn: 70, pitch: 30 }, [x, y - 1], 27, { middle: true, line: 0.9 })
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
    ...paper.buildings.map((b) => ({ x: c.at(b.at)[0] - BUILDING[b.kind].width / 2, y: c.at(b.at)[1] - 24, w: BUILDING[b.kind].width, h: 34 })),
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

/** An animal and its name in its pen: the largest picture and the largest name its free ground holds, one above the other or side by side. */
function fillPen(c: SheetContext, p: PaperPen, near: readonly Box[]): { readonly animal: Box | null; readonly words: readonly PrintedWord[] } {
  const { ctx } = c
  const of = { asset: ANIMAL[p.species], turn: 90, pitch: 0, clip: 'idle' as const, ...(p.coat === undefined ? {} : { coat: p.coat }) }
  const tall = shapeOf(c, of)
  const kind = p.kind === 'ground' ? `${SPECIES[p.species].name}, ${p.head} animals` : SPECIES[p.species].name
  const cells = p.cells.map((q) => cellBox(c, q))
  const edge = p.fence === 'moat' ? MOAT + 3 : 4.2
  // The fence's own line, along every side of a cell that is the pen's edge.
  const line = cells.flatMap((q) => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).flatMap(([dx, dy]) => (cells.some((o) => Math.abs(o.x - q.x - dx * q.w) < 1 && Math.abs(o.y - q.y - dy * q.h) < 1) ? [] : [dx !== 0 ? { x: dx > 0 ? q.x + q.w - edge : q.x, y: q.y, w: edge, h: q.h } : { x: q.x, y: dy > 0 ? q.y + q.h - edge : q.y, w: q.w, h: edge }])))
  const rooms = roomsIn(cells, [...line, ...near], { w: 34, h: 18 })
  interface Fit { readonly score: number; readonly animal: Box; readonly name: Box; readonly kind: Box; readonly size: number }
  let best: Fit | null = null
  for (const size of [15, 14, 13, 12, 11, 10, 9]) {
    const name = p.name === null ? null : sizeOf(ctx, { text: strong(p.name), font: TYPE.name, size })
    const small = sizeOf(ctx, { text: kind, font: TYPE.slant, size: 6.4 })
    const [tw, th] = [Math.max(name?.w ?? 0, small.w), (name ? name.h + 2 : 0) + small.h]
    for (const r of rooms) {
      // The words under the animal.
      if (tw <= r.w && th + 14 <= r.h) {
        const h = Math.min(r.h - th - 3, r.w * tall, 62)
        const w = h / tall
        const top = r.y + (r.h - h - 3 - th) / 2
        const mid = r.x + r.w / 2
        const score = w * h * 1 + size * size * 9
        if (!best || score > best.score) best = { score, size, animal: { x: mid - w / 2, y: top, w, h }, name: { x: mid - (name?.w ?? 0) / 2, y: top + h + 3, w: name?.w ?? 0, h: name?.h ?? 0 }, kind: { x: mid - small.w / 2, y: top + h + 3 + (name ? name.h + 2 : 0), w: small.w, h: small.h } }
      }
      // Beside it, where the ground is long and low.
      if (th <= r.h && tw + 24 <= r.w) {
        const w = Math.min(r.w - tw - 5, r.h / tall, 92)
        const h = w * tall
        const left = r.x + (r.w - w - 5 - tw) / 2
        const top = r.y + (r.h - th) / 2
        const score = w * h * 0.9 + size * size * 8
        if (!best || score > best.score) best = { score, size, animal: { x: left, y: r.y + (r.h - h) / 2, w, h }, name: { x: left + w + 5, y: top, w: name?.w ?? 0, h: name?.h ?? 0 }, kind: { x: left + w + 5, y: top + (name ? name.h + 2 : 0), w: small.w, h: small.h } }
      }
    }
    // The first size at which anything fits a fair animal is the one a reader is served by.
    if (best && best.animal.w >= 38) break
  }
  if (!best) return { animal: null, words: [] }
  // The shadow it stands on.
  ctx.beginPath()
  ctx.ellipse(best.animal.x + best.animal.w * 0.5, best.animal.y + best.animal.h - 0.8, best.animal.w * 0.4, 2, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(90,50,20,.28)'
  ctx.fill()
  const animal = stand(c, of, [best.animal.x + best.animal.w / 2, best.animal.y + best.animal.h / 2], best.animal.w, { middle: true, line: 0.9 })
  const words: PrintedWord[] = []
  if (p.name !== null) words.push({ text: strong(p.name), of: `pen:${p.id}`, box: say(ctx, { text: strong(p.name), font: TYPE.name, size: best.size }, best.name.x, best.name.y) })
  words.push({ text: kind, of: `pen:${p.id}`, box: say(ctx, { text: kind, font: TYPE.slant, size: 6.4 }, best.kind.x, best.kind.y) })
  return { animal, words }
}
