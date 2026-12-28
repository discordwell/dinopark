/** The colours under the survey. The shoreline belongs to this island, including
 * the two inlets either side of the neck of land where the town gate stands. */
import type { IslePaper } from '../../contract/paper.ts'
import { drawBanks } from './brochure/ground.ts'
import { INK, type Ctx } from './brochure/ink.ts'
import { outline, stand } from './brochure/marks.ts'
import { scatter, type SheetContext } from './sheet.ts'

type Point = readonly [number, number]
type Land = IslePaper['areas'][number]['land']
const SAND = '#f9df98'
const PLAIN = '#efce7e'
const HILL = '#9dbc73'
const LEAF = '#83b771'

const COAST: readonly Point[] = [
  [79, 231], [108, 206], [96, 181], [117, 168], [102, 142], [129, 127], [108, 99],
  [161, 83], [171, 57], [224, 68], [244, 53], [280, 81], [305, 76], [339, 114],
  [375, 82], [458, 62], [489, 81], [495, 115], [518, 124], [554, 78], [585, 84],
  [609, 58], [632, 69], [672, 46], [703, 81], [756, 76], [743, 111], [772, 143],
  [748, 171], [766, 197], [737, 209], [707, 200], [679, 225], [695, 261], [724, 258],
  [747, 269], [775, 237], [826, 249], [816, 265], [846, 288], [834, 310], [854, 342],
  [824, 387], [784, 400], [746, 374], [726, 386], [747, 420], [729, 459], [750, 475],
  [699, 503], [688, 547], [656, 535], [615, 556], [593, 538], [533, 523], [528, 536],
  [493, 550], [477, 572], [421, 558], [401, 575], [363, 539], [312, 539], [291, 518],
  [275, 546], [227, 536], [186, 564], [142, 542], [112, 550], [101, 518], [74, 501],
  [101, 466], [92, 447], [126, 419], [115, 385], [72, 387], [79, 354], [46, 338],
  [67, 303], [52, 267], [77, 257],
]

function loop(ctx: Ctx, p: readonly Point[]): void {
  const last = p[p.length - 1]!,
    first = p[0]!
  ctx.beginPath()
  ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2)
  p.forEach(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length]!
    ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2)
  })
  ctx.closePath()
}
function fill(ctx: Ctx, colour: string): void {
  ctx.fillStyle = colour
  ctx.fill()
}
function stroke(ctx: Ctx, colour: string, width: number): void {
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.stroke()
}
function patch(ctx: Ctx, p: readonly Point[], ink: string): void {
  loop(ctx, p)
  fill(ctx, ink)
}
// Offset the bends out to sea. Three closed washes are cheaper than
// stroking the entire coast repeatedly with a very broad round nib.
function shallows(d: number): Point[] {
  return COAST.map(([x, y], i) => {
    const [a, b] = COAST[(i + COAST.length - 1) % COAST.length]!
    const [u, v] = COAST[(i + 1) % COAST.length]!
    const k = d / Math.hypot(u - a, v - b)
    return [x + (v - b) * k, y - (u - a) * k]
  })
}
const REEF = shallows(42),
  SHELF = shallows(24),
  SHORE = shallows(12)

function sea(ctx: Ctx): void {
  ctx.fillStyle = '#68bdc4'
  ctx.fillRect(26, 30, 840, 560)
  patch(ctx, REEF, INK.water)
  patch(ctx, SHELF, '#a7dfd4')
  patch(ctx, SHORE, INK.waterLight)
  const pick = scatter(2106)
  ctx.beginPath()
  for (let y = 38; y < 590; y += 16)
    for (let x = 30 + pick() * 40; x < 866; x += 31 + pick() * 34) {
      if (x > 145 && x < 655 && y > 123 && y < 492) continue
      const b = y + pick() * 7
      ctx.moveTo(x, b)
      ctx.quadraticCurveTo(x + 4, b - 4, x + 8, b)
      ctx.quadraticCurveTo(x + 11, b + 2, x + 15, b - 1)
    }
  stroke(ctx, '#c4efe0', 1.4)
  loop(ctx, COAST)
  fill(ctx, INK.grassDark)
}

function base(ctx: Ctx, land: Land): void {
  switch (land) {
    case 'shore':
      patch(ctx, [[-2, 38], [26, -12], [98, 14], [144, -12], [185, 21], [166, 79], [179, 114], [104, 108], [37, 131], [2, 90]], INK.grazer)
      patch(ctx, [[22, 21], [91, 0], [157, 13], [180, 67], [125, 114], [43, 119], [54, 81], [10, 74]], INK.grassLight)
      break
    case 'meadow':
      patch(ctx, [[-3, 37], [39, -15], [97, 8], [155, -7], [189, 52], [166, 88], [167, 136], [82, 109], [13, 124]], INK.grassLight)
      break
    case 'cliff':
      patch(ctx, [[-8, 90], [23, 30], [5, 6], [68, -24], [159, -5], [192, 44], [145, 103], [35, 120]], INK.rock[0])
      break
    case 'high':
      patch(ctx, [[-10, 86], [12, 9], [47, -26], [124, -37], [200, 32], [154, 111], [70, 126]], HILL)
      break
    case 'plain':
      patch(ctx, [[-1, 67], [39, -12], [109, 17], [156, -4], [201, 54], [151, 121], [95, 107], [34, 132], [-13, 100]], PLAIN)
      patch(ctx, [[24, 32], [99, 3], [146, 37], [186, 42], [159, 93], [117, 119], [80, 86], [13, 106]], INK.grazer)
      break
    case 'forest':
      patch(ctx, [[-12, 47], [8, -26], [47, 2], [100, -40], [170, -6], [204, 44], [136, 82], [155, 115], [80, 104], [9, 123]], LEAF)
      break
  }
}

function facet(ctx: Ctx, p: readonly Point[], ink: string, edge?: string): void {
  outline(ctx, p)
  fill(ctx, ink)
  if (edge) stroke(ctx, edge, 1.1)
}

function oval(ctx: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  fill(ctx, ink)
}

/** A block of basalt, split along the grain. Several make a ledge. */
function crag(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 28, h / 29)
  const edge = '#605441'
  const top: Point[] = [[-13, -22], [-4, -28], [6, -29], [12, -23], [5, -18], [-6, -17]]
  const face: Point[] = [...top.slice(0, 4), [14, -6], [6, -1], [-8, -3], [-14, -9]]
  facet(ctx, face, INK.rock[1], edge)
  facet(ctx, [[5, -18], [12, -23], [14, -6], [6, -1]], INK.rock[2])
  facet(ctx, [[-12, -21], [-7, -17], [-9, -7], [-13, -10]], INK.rock[0])
  facet(ctx, top, '#f3dfad', edge)
  facet(ctx, [[-12, -22], [-4, -27], [4, -28], [9, -23], [1, -25]], INK.cream)
  ctx.beginPath()
  ctx.moveTo(-6, -17)
  ctx.lineTo(-4, -9)
  ctx.lineTo(-5, -3)
  ctx.moveTo(0, -18)
  ctx.lineTo(2, -13)
  ctx.moveTo(7, -1)
  ctx.lineTo(5, -18)
  stroke(ctx, edge, 1)
  ctx.restore()
}

/** The old cone. A hollow rim and the folds of its two flanks, lit as the
 * boulders on the other side of the paper are, from the upper left. */
function caldera(ctx: Ctx): void {
  ctx.save()
  ctx.translate(64, -48)
  const side = '#6f8051'
  facet(
    ctx,
    [
      [-99, 87], [-72, 56], [-58, 51], [-39, 32], [-25, 5], [-12, 1], [8, 2],
      [23, 7], [35, 27], [53, 39], [66, 56], [98, 70], [61, 65], [24, 78],
      [-11, 68], [-44, 78], [-73, 70],
    ],
    INK.bank,
    side,
  )
  facet(ctx, [[-99, 87], [-72, 56], [-58, 51], [-39, 32], [-25, 5], [-9, 10], [-44, 52], [-65, 60]], '#d9d691')
  facet(ctx, [[-48, 76], [-31, 49], [-17, 33], [-9, 11], [3, 10], [-10, 48]], '#e6dc99')
  facet(ctx, [[-34, 72], [-13, 51], [5, 15], [9, 33], [6, 41], [25, 61], [1, 51]], '#8ca465')
  facet(ctx, [[7, 11], [23, 6], [35, 27], [53, 39], [66, 56], [95, 69], [58, 60], [26, 34], [34, 51]], '#708e58')
  facet(ctx, [[23, 60], [6, 12], [32, 50], [58, 65], [38, 63]], '#879956')
  facet(
    ctx,
    [
      [-50, 49], [-39, 32], [-25, 5], [-12, 1], [8, 2], [23, 7], [34, 25],
      [52, 39], [19, 24], [24, 34], [7, 19], [-4, 34], [-5, 23], [-20, 38],
      [-15, 24],
    ],
    INK.rock[1],
    side,
  )
  facet(ctx, [[-48, 47], [-25, 5], [-10, 10], [-24, 26], [-20, 18]], INK.rock[0])
  facet(ctx, [[3, 9], [22, 7], [33, 25], [43, 33], [20, 21], [13, 14], [14, 22]], INK.rock[2])
  facet(ctx, [[-26, 6], [-15, 0], [8, -1], [24, 7], [13, 12], [-3, 14], [-20, 11]], INK.rock[0], INK.navy)
  facet(ctx, [[-20, 6], [-11, 3], [8, 3], [17, 7], [6, 10], [-8, 10]], '#664a3e')
  facet(ctx, [[-15, 8], [-5, 6], [9, 7], [12, 8], [4, 10], [-8, 10]], INK.rock[2])
  ctx.restore()
}

/** Short stretches of the surveyor's hatching. The points run along the
 * foot of the slope, grass on the left, as on the area sheet. */
function bank(ctx: Ctx, p: readonly Point[]): void {
  const path = new Path2D()
  p.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
  path.closePath()
  drawBanks(ctx, path, [p])
}

function water(ctx: Ctx, p: readonly Point[]): void {
  loop(ctx, p)
  fill(ctx, INK.water)
  stroke(ctx, INK.waterLine, 1.7)
  ctx.save()
  ctx.clip()
  stroke(ctx, INK.waterLight, 8)
  stroke(ctx, INK.waterLine, 2.4)
  ctx.restore()
}
function lake(ctx: Ctx): void {
  const shore: Point[] = [
    [1, 58], [26, 31], [20, 21], [51, 11], [92, 30], [123, 9], [163, 17],
    [179, 33], [142, 43], [165, 82], [132, 74], [113, 108], [65, 90], [18, 100],
    [36, 79],
  ]
  loop(ctx, shore)
  stroke(ctx, INK.bankEdge, 12)
  stroke(ctx, INK.bank, 10)
  water(ctx, shore)
  ctx.beginPath()
  for (const [x, y] of [[53, 54], [75, 40], [36, 65], [110, 63], [128, 31], [120, 49], [68, 61]] as const) {
    ctx.moveTo(x - 6, y)
    ctx.quadraticCurveTo(x - 3, y - 2.8, x, y)
    ctx.quadraticCurveTo(x + 3, y + 2.8, x + 6, y)
  }
  stroke(ctx, INK.waterLine, 1)
  oval(ctx, 97, 52, 16, 6, INK.waterLight)
  oval(ctx, 97, 51, 13, 4, INK.bank)
  stroke(ctx, INK.bankEdge, 1)
}

function brook(ctx: Ctx, points: readonly Point[]): void {
  ctx.beginPath()
  ctx.moveTo(...points[0]!)
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!,
      [a, b] = points[i + 1]!
    ctx.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2)
  }
  ctx.lineTo(...points[points.length - 1]!)
  for (const [width, ink] of [
    [10, INK.bank],
    [7, INK.waterLine],
    [5, INK.water],
    [1.2, INK.waterLight],
  ] as const)
    stroke(ctx, ink, width)
}

/** A thicket reuses the same two small pictures. Print each with its
 * twelve outline impressions just once per album, at stand's full resolution. */
const trees = new WeakMap<SheetContext['pictures'], Map<boolean, HTMLCanvasElement>>()
function grove(c: SheetContext, places: readonly Point[], palm = false): void {
  const { ctx, pictures } = c
  const stamp = (sheet: SheetContext, p: Point): void => {
    oval(sheet.ctx, p[0] + 2, p[1] + 6, 7, 2.3, 'rgba(49,81,34,.24)')
    stand(sheet, { asset: palm ? 'plant.areca' : 'plant.sea-almond', pitch: 35 }, p, palm ? 11 : 13, { middle: true, line: 0.75 })
  }
  const book = trees.get(pictures) ?? new Map<boolean, HTMLCanvasElement>()
  let tree = book.get(palm)
  if (!tree && typeof document !== 'undefined') {
    const leaf = document.createElement('canvas')
    leaf.width = 80
    leaf.height = 112
    const g = leaf.getContext('2d')
    if (g) {
      g.scale(4, 4)
      stamp({ ...c, ctx: g }, [10, 14])
      book.set(palm, leaf)
      trees.set(pictures, book)
      tree = leaf
    }
  }
  for (const p of places) {
    if (tree) ctx.drawImage(tree, p[0] - 10, p[1] - 14, 20, 28)
    else stamp(c, p)
  }
}

function plain(ctx: Ctx, seed: number, amount: number, ink: string): void {
  const pick = scatter(seed)
  ctx.beginPath()
  for (let i = 0; i < amount; i++) {
    const x = pick() * 166 + 7,
      y = pick() * 101 + 7
    ctx.moveTo(x - 3, y - 2)
    ctx.lineTo(x, y)
    ctx.lineTo(x + 1, y - 4)
    ctx.moveTo(x + 2, y)
    ctx.lineTo(x + 4, y - 2)
  }
  stroke(ctx, ink, 1.1)
}

function relief(c: SheetContext, a: IslePaper['areas'][number]): void {
  const { ctx } = c
  if (a.kind === 'lake') {
    bank(ctx, [[-25, 72], [-4, 99], [42, 113], [58, 107], [23, 92], [7, 68], [-6, 63]])
    bank(ctx, [[118, 107], [159, 95], [188, 73], [189, 54], [168, 60], [154, 78], [116, 93]])
    lake(ctx)
    grove(c, [[101, 39], [93, 43]])
    grove(c, [[29, 19], [16, 25], [9, 36], [174, 61], [163, 77], [176, 79], [158, 91], [147, 95], [33, 97], [47, 104]])
    return
  }
  switch (a.land) {
    case 'high':
      for (const d of [0, 10, 18]) {
        ctx.beginPath()
        ctx.moveTo(-6, 52 + d)
        ctx.bezierCurveTo(38, 3 + d, 55, 57 + d, 92, 35 + d)
        ctx.bezierCurveTo(124, 12 + d, 150, 26 + d, 180, 57 + d)
        stroke(ctx, '#799454', 1)
      }
      bank(ctx, [[-15, 39], [13, 29], [31, 12], [32, 5], [8, 12], [-7, 24]])
      bank(ctx, [[89, -2], [119, 6], [152, -1], [146, -13], [123, -23], [77, -20]])
      caldera(ctx)
      if (!a.hall) {
        grove(c, [[134, 37], [110, 47], [123, 51], [144, 56]])
      }
      crag(ctx, 47, 68, 23, 23)
      crag(ctx, 65, 71, 18, 17)
      crag(ctx, 36, 72, 13, 12)
      grove(c, [[12, 12], [-4, 22], [3, 30], [184, 18], [193, 21], [182, 32]])
      break
    case 'cliff':
      bank(ctx, [[62, -7], [80, 0], [106, 5], [119, 0], [124, -13], [97, -18], [75, -15]])
      bank(ctx, [[-7, 100], [10, 111], [43, 118], [50, 112], [21, 100], [6, 78]])
      for (const [x, y, w, h] of [
        [-1, 20, 20, 20], [19, 24, 26, 34], [45, 7, 30, 26], [64, 1, 19, 24], [136, 1, 28, 20], [158, 5, 20, 18], [11, 39, 22, 20],
        [-4, 65, 22, 32], [-15, 78, 17, 21], [8, 96, 17, 21], [33, 74, 20, 26], [45, 77, 14, 18], [156, 59, 14, 16], [180, 96, 23, 19],
        [164, 110, 20, 20], [148, 117, 15, 14],
      ] as const)
        crag(ctx, x, y, w, h)
      if (!a.own) {
        crag(ctx, 68, 54, 28, 38)
        crag(ctx, 122, 54, 22, 35)
        crag(ctx, 106, 56, 15, 18)
      }
      if (!a.hall && a.own) {
        crag(ctx, 144, 49, 18, 26)
        crag(ctx, 128, 53, 16, 21)
      }
      grove(c, [[85, -10], [95, -4], [120, -3], [102, -2]])
      break
    case 'forest': {
      bank(ctx, [[12, -1], [73, -3], [98, -12], [150, 1], [168, 1], [148, -11], [101, -21], [62, -11], [25, -10]])
      brook(ctx, [[111, 26], [149, 20], [133, 52], [116, 49], [107, 65], [170, 68], [207, 56]])
      water(ctx, [[92, 17], [130, 18], [114, 34], [76, 40]])
      const wood: Point[] = []
      const next = scatter(713)
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 13; i++) {
          const x = i * 14 + next() * 8 - 3,
            y = j * 12 + next() * 6 - 17
          if ((y < 0 && x < 65) || (y > 62 && x > 15 && x < 164) || (a.hall && Math.hypot(x - 59, y - 46) < 35) || (x > 147 && y < 7)) continue
          if (x > 82 && x < 120 && y > 18 && y < 36) continue
          if (a.own && ((y < 23 && y > -4) || (x < 26 && x > 2) || (x > 151 && y > 12))) continue
          if (next() < 0.72) wood.push([x, y])
        }
      // A second row at the woodland edge, outside the wall.
      if (a.own) wood.push([177, 24], [187, 35], [175, 45])
      grove(c, wood.sort((a, b) => a[1] - b[1]))
      break
    }
    case 'shore':
      if (a.kind === 'landing') {
        grove(c, [[60, -1], [77, 3], [159, 28], [159, 50], [45, 119], [60, 122]], true)
        if (a.own) {
          ctx.fillStyle = INK.navy
          ctx.fillRect(24, 19, 12, 51)
          ctx.fillStyle = INK.cream
          for (let k = 0; k < 4; k++) ctx.fillRect(29.5, 30 + 9 * k, 1.2, 5)
          for (const y of [21, 64]) for (let k = 0; k < 4; k++) ctx.fillRect(26 + 2.3 * k, y, 1.3, 4)
        }
      } else {
        bank(ctx, [[-12, 99], [2, 110], [27, 123], [58, 124], [77, 120], [69, 115], [30, 112], [9, 102], [0, 89]])
        water(ctx, [[13, 41], [43, 23], [80, 29], [59, 42], [60, 61], [42, 61]])
        grove(c, [[46, 22], [30, 30], [74, 46], [21, 49], [34, 55], [147, 47], [155, 56], [59, 97], [73, 97], [87, 97]], true)
        grove(c, [[180, 18], [169, 26], [183, 34], [193, 47]])
      }
      break
    case 'meadow':
      plain(ctx, a.kind === 'stables' ? 73 : 240, 40, '#90b65d')
      if (a.kind === 'stables') {
        brook(ctx, [[48, -49], [35, -20], [-4, -8], [-3, 29], [-2, 82], [4, 112], [86, 115], [44, 152], [66, 169], [61, 196]])
        water(ctx, [[33, -62], [61, -62], [70, -55], [55, -42], [28, -45]])
        grove(c, [[130, -2], [155, -1], [142, 3], [179, 86], [9, 109], [18, 116], [35, 118]])
      } else {
        bank(ctx, [[14, 115], [27, 120], [62, 121], [88, 115], [81, 111], [45, 108], [17, 108]])
        water(ctx, [[34, 12], [64, 9], [91, 23], [73, 27], [57, 22], [47, 33], [24, 30]])
        grove(c, [[52, 18], [39, 22], [155, 40], [155, 57], [172, 83], [22, 112], [48, 114], [35, 117]])
      }
      break
    case 'plain':
      plain(ctx, 317, 63, '#be944a')
      bank(ctx, [[43, 123], [81, 130], [116, 125], [121, 114], [87, 110], [65, 112]])
      water(ctx, [[148, 24], [166, 40], [153, 64], [143, 61], [150, 43]])
      grove(c, [[20, 57], [31, 60], [153, 26], [155, 44], [83, 120], [96, 118]])
      break
  }
}

export function landscape(c: SheetContext, isle: IslePaper, at: SheetContext['at']): void {
  const { ctx } = c
  sea(ctx)
  offshore(c)
  ctx.save()
  loop(ctx, COAST)
  ctx.clip()
  for (const a of isle.areas) {
    ctx.save()
    ctx.translate(...at(a.at))
    base(ctx, a.land)
    ctx.restore()
  }
  loop(ctx, COAST)
  stroke(ctx, SAND, 24)
  ctx.restore()
  turf(ctx)
  // Small woods in the saddles between sites, outside any park wall.
  grove(c, [[541, 116], [522, 193], [538, 194], [525, 206], [542, 213]])
  grove(c, [[275, 218], [309, 444], [316, 457], [303, 465]])
  grove(c, [[738, 357], [721, 363], [733, 371]], true)
  loop(ctx, COAST)
  stroke(ctx, INK.cream, 6)
  stroke(ctx, INK.navy, 1.65)
  for (const a of isle.areas) {
    ctx.save()

    ctx.translate(...at(a.at))
    relief(c, a)
    ctx.restore()
  }
}

export function symbol(c: SheetContext, p: Point, land: Land | 'wild'): void {
  const { ctx } = c
  ctx.translate(...p)
  ctx.lineJoin = 'round'
  if (land === 'wild') {
    patch(ctx, [[-18, 1], [-10, -10], [4, -6], [19, -8], [15, 6], [0, 10], [-15, 6]], INK.grassDark)
    grove(c, [[-5, -1]])
    ctx.beginPath()
    ctx.moveTo(5, 0)
    ctx.lineTo(8, 3)
    ctx.lineTo(10, -3)
    stroke(ctx, INK.bankEdge, 1.2)
    return
  }
  ctx.fillStyle = { plain: PLAIN, cliff: INK.rock[0], high: HILL, forest: LEAF, meadow: INK.grassLight, shore: SAND }[land]
  ctx.fillRect(-16, -7, 32, 14)
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 1.2
  ctx.strokeRect(-16, -7, 32, 14)
  switch (land) {
    case 'cliff':
      crag(ctx, -4, 8, 16, 18)
      crag(ctx, 7, 8, 11, 11)
      break
    case 'high':
      facet(ctx, [[-15, 6], [-5, -6], [5, -6], [15, 6]], INK.bank, INK.navy)
      facet(ctx, [[-8, -1], [-5, -6], [5, -6], [10, 1], [4, -1], [2, 3], [0, -1], [-2, 1], [-3, -2]], INK.rock[0])
      oval(ctx, 0, -6, 6, 2, INK.rock[2])
      stroke(ctx, INK.navy, 1.1)
      break
    case 'forest':
      grove(c, [[-6, -1], [5, 0]])
      break
    case 'plain':
    case 'meadow':
      ctx.beginPath()
      for (const x of [-9, 0, 9]) {
        ctx.moveTo(x - 3, -1)
        ctx.lineTo(x, 3)
        ctx.lineTo(x, -3)
        ctx.moveTo(x, 3)
        ctx.lineTo(x + 3, -1)
      }
      stroke(ctx, land === 'plain' ? INK.track : INK.bankEdge, 1.2)
      break
    case 'shore':
      facet(ctx, [[-15, -6], [-3, -6], [0, 6], [-15, 6]], INK.water)
      grove(c, [[5, 0]], true)
      break
  }
}

/** The port is drawn in perspective like the kit pieces. The clock tower
 * rises behind the cottages on the quay, with the gate to their west. */
export function village(ctx: Ctx, [x, y]: Point): void {
  ctx.save()
  ctx.translate(x + 21, y)
  ctx.lineJoin = 'round'
  patch(ctx, [[-38, -11], [-20, -37], [21, -39], [37, -5], [31, 25], [-11, 20], [-36, 16]], INK.grazer)
  oval(ctx, 1, 12, 33, 6, 'rgba(89,77,38,.24)')
  const house = (u: number, v: number, w: number, roof: string): void => {
    ctx.save()
    ctx.translate(u, v)
    ctx.scale(w / 20, w / 20)
    facet(ctx, [[-10, -11], [9, -10], [9, 0], [-10, 0]], INK.cream, INK.navy)
    facet(ctx, [[-10, -10], [-6, -15], [-2, -10], [-2, 0], [-10, 0]], '#efbf76', INK.navy)
    facet(ctx, [[-12, -9], [-6, -16], [5, -16], [11, -9], [-2, -9], [-6, -14], [-9, -9]], roof, INK.navy)
    ctx.fillStyle = INK.navy
    ctx.fillRect(-7.4, -6, 2.8, 6)
    ctx.fillRect(0.5, -6, 2.1, 3.2)
    ctx.fillRect(5, -6, 2.1, 3.2)
    ctx.restore()
  }
  house(-17, -7, 19, INK.red)
  house(21, -8, 17, '#fb8a35')
  // Clock, belfry and the little park pennant.
  facet(ctx, [[-9, -36], [9, -36], [9, 2], [-9, 2]], INK.cream, INK.navy)
  ctx.fillStyle = '#d5a96a'
  ctx.fillRect(5, -35, 3.5, 36)
  facet(ctx, [[-11, -35], [-6, -43], [0, -59], [6, -43], [11, -35]], '#13918a', INK.navy)
  facet(ctx, [[0, -57], [6, -42], [10, -36], [3, -36]], '#1e615e')
  ctx.fillStyle = INK.navy
  ctx.fillRect(-0.8, -68, 1.6, 13)
  facet(ctx, [[1, -68], [14, -65], [1, -61]], INK.red, INK.navy)
  ctx.fillStyle = INK.navy
  ctx.fillRect(-10, -20, 20, 2)
  oval(ctx, -1.5, -27.5, 5, 5, INK.cream)
  stroke(ctx, INK.navy, 1.3)
  ctx.beginPath()
  ctx.moveTo(-4, -29)
  ctx.lineTo(-1.5, -27.5)
  ctx.lineTo(-0.5, -31)
  stroke(ctx, INK.navy, 1.2)
  house(-20, 6, 21, '#f48631')
  house(19, 6, 22, INK.red)
  house(1, 13, 25, INK.red)
  ctx.restore()
}

/** Islets on the reef, the birds above them and two crested flyers on the
 * windward face of the cliffs. */
function offshore(c: SheetContext): void {
  const { ctx } = c
  for (const [x, y, r] of [[70, 521, 13], [775, 499, 15], [808, 479, 7], [783, 521, 5], [76, 183, 9], [59, 195, 5], [809, 111, 11]] as const) {
    oval(ctx, x, y, r + 7, r * 0.58 + 7, INK.waterLight)
    oval(ctx, x, y, r, r * 0.58, SAND)
    stroke(ctx, INK.navy, 1.2)
    if (r < 12) crag(ctx, x, y + 1, r * 1.24, r)
    else
      grove(
        c,
        [
          [x + 4, y - 10],
          [x - 4, y - 7],
        ],
        true,
      )
  }
  for (const [x, y, s] of [[86, 79, 0.99], [62, 139, 0.63]] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.rotate(-0.22)
    facet(ctx, [[-8, 0], [-15, -19], [-34, -29], [-8, -23], [5, -4], [11, -6], [6, 1], [11, 6], [2, 5], [-10, 17], [-36, 24], [-15, 12]], '#c45b31', INK.navy)
    facet(ctx, [[-8, 0], [-15, -19], [-30, -27], [-13, -21], [1, -2], [-12, 13], [-33, 22], [-15, 12]], '#f6aa52')
    facet(ctx, [[-15, -3], [-4, -3], [2, -7], [8, -7], [17, -11], [14, -5], [27, -1], [12, 0], [5, 4], [-5, 3]], '#ef9c30', INK.navy)
    facet(ctx, [[10, -4], [27, -1], [12, 0], [6, 2]], INK.cream)
    oval(ctx, 9, -4, 1.4, 1.4, INK.navy)
    ctx.restore()
  }
  ctx.beginPath()
  for (const [x, y, r] of [[788, 71, 8], [811, 62, 11], [831, 82, 7], [793, 440, 7], [814, 431, 10], [823, 450, 5], [59, 421, 9], [77, 409, 6]] as const) {
    ctx.moveTo(x - r, y - r * 0.35)
    ctx.quadraticCurveTo(x - r * 0.3, y - r * 0.4, x, y + r * 0.3)
    ctx.quadraticCurveTo(x + r * 0.3, y - r * 0.6, x + r, y - r * 0.6)
  }
  stroke(ctx, INK.waterLine, 3.4)
  stroke(ctx, INK.cream, 1.7)
}

/** Small changes of ink where one flat colour would show the folds. */
function turf(ctx: Ctx): void {
  const next = scatter(317)
  for (const tone of ['rgba(88,115,35,.05)', 'rgba(255,251,183,.16)']) {
    ctx.beginPath()
    for (let i = 0; i < 117; i++) {
      const x = 134 + 504 * next(),
        y = 141 + 331 * next()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 10 + next() * 27, y + next() * 17 - 10)
      ctx.lineTo(x + next() * 15, y + next() * 22 + 6)
      ctx.closePath()
    }
    fill(ctx, tone)
  }
}
