import { arc, Cut, course, define, gold, green, ink, instance, lime, orange, paper, red, sea, tile, type V } from '../kit.ts'
import { wornDress, type Dress } from '../corner/index.ts'

function kerb(m: Cut) {
  // The earth also backs the open joints between stones, right down the bank.
  m.surface = tile.outcrop
  m.box('#392c24', 0, -.04, 0, 4.76, 1.12, 1.56)
  for (let side = 0; side < 4; side++) {
    const end = side % 2, span = end ? 1.7 : 4.9, depth = end ? 2.45 : .85, n = end ? 2 : 6
    m.at([0, 0, 0], side * Math.PI / 2, () => {
      m.surface = tile.outcrop
      m.box('#a09b84', 0, .47, depth - .12, span - (end ? .42 : .06), .14, .18)
      for (let i = 0; i < n; i++) {
        const x = span * (i / n - .5), a = x + (i ? .018 : .06), b = x + span / n - (i === n - 1 ? .06 : .018)
        const z = depth - .06
        m.surface = tile.outcrop
        m.panel(i % 3 === 1 ? '#827e6c' : '#696c60', (a + b) / 2, -.107, z, b - a, .986)
        // A projecting lip with a sloping, sky-facing arris.
        const l = x + (i ? .018 : 0), r = x + span / n - (i === n - 1 ? 0 : .018)
        m.surface = tile.leaflet
        m.panel(i % 3 ? '#d1c7ac' : '#bcbca7', (l + r) / 2, .446, depth, r - l, .092)
        m.quad(paper, [l, .492, depth], [r, .492, depth],
          [Math.min(r, span / 2 - .03), .54, depth - .03], [Math.max(l, .03 - span / 2), .54, depth - .03])
      }
    })
  }
}

// Split each leaf on the midrib. The outside leaves curl down and the
// narrow inside ones keep their points clear of the flowers.
function leaves(m: Cut, x: number, z: number, height: number, turn: number) {
  const base: V = [x, .515, z]
  for (let i = 0; i < 6; i++) {
    const [u, v] = arc(i + turn, 6)
    const p = (d: number, h: number, w = 0): V => [x + d * u + w * v, .52 + h, z + d * v - w * u]
    const tall = i === 1 || i === 4, reach = tall ? .19 : .29 + .035 * (i % 3)
    const h = height * (i === 1 ? 1 : i === 4 ? .73 : .38 + .13 * (i % 3))
    const arch = h * (tall ? .62 : 1)
    const bend = p(reach * .38, arch)
    const tip = p(reach, tall ? h : h - (i % 2 ? .125 : .054), .04)
    for (const sign of [-1, 1]) {
      const edge = p(reach * .48, arch - .06, sign * (tall ? .061 : .088))
      m.surface = sign > 0 && i % 2 ? tile.leaflet : tile.outcrop
      m.tri(sign < 0 ? '#245033' : '#548738', base, bend, edge)
      m.tri(sign < 0 ? '#50843a' : '#a9c860', bend, edge, tip)
    }
  }
}

function bloom(m: Cut, colour: string, x: number, z: number, h: number, yaw: number, nod: number) {
  m.at([x, .52, z], yaw, () => {
    m.surface = tile.leaflet
    m.lathe('#8ca444', [[0, .041, .041], [h - .085, .036, .036, .038, .045], [h, .027, .027, .03, .139]], 3, false)
    m.at([.03, h, .139], 0, () => {
      const p = (i: number, radius: number, lift: number): V => {
        const [u, v] = arc(i, 5)
        return [u * radius, lift, v * radius]
      }
      // The eye and the petals share an edge, so the colour shows on the back too.
      for (let i = 0; i < 5; i++) {
        const a = p(i - .5, .061, 0), b = p(i + .5, .061, 0), tip = p(i, .145, .032)
        m.tri(colour === gold ? paper : gold, a, b, [0, .022, 0])
        m.tri(colour, a, p(i - .39, .108, .018), tip)
        m.quad(colour, a, tip, p(i + .39, .108, .018), b)
      }
    }, 1, 0, nod)
  })
}

function nightBed(m: Cut, worn: Dress | null) {
  kerb(m)
  // Stagger both rows, leaving the same passage through each.
  for (const [x, z, height, turn] of [
    [-2.02, .3, .4, .3], [-1.87, -.34, .58, 2], [-1.34, .24, .5, 1.4], [-1.22, -.28, .43, .9],
    [-.78, .36, .41, 3.5], [-.59, -.31, .48, .5], [-.24, .11, .41, 2.8],
    [.82, -.22, .5, 1.1], [1.06, .34, .58, .05], [1.43, -.37, .37, 2.1],
    [1.82, .25, .49, 3.3], [2.03, -.29, .58, 1.6],
  ] as const) leaves(m, x, z, height, turn)
  // A few sword blades break the skyline between the blooms.
  m.surface = tile.outcrop
  for (const [x, z, lean, h] of [[-1.62, .11, .16, 1.12], [-.91, -.13, -.23, 1.05], [1.53, .33, -.08, 1.1]] as const) {
    m.tri('#527736', [x - .06, .52, z], [x + .058, .52, z + .06], [x + lean, h, z + .07])
    m.tri('#7a9a3e', [x, .52, z - .085], [x + .086, .52, z], [x - lean, h - .11, z - .18])
  }
  for (const [x, z, h, yaw, nod] of [
    [-2.02, .3, .45, -.58, 1.22], [-1.87, -.34, .38, -1.98, 1.67], [-1.34, .24, .41, .47, .95],
    [-.59, -.31, .45, -2.73, 1.49], [-.24, .11, .375, .34, 1.82],
    [.82, -.22, .445, -.69, 1.49], [1.82, .25, .45, 1.09, 1.08],
  ] as const) {
    const colour = Math.abs(x) < 1 ? worn?.flower ?? gold : worn?.cloth[0] ?? (Math.abs(x) > 1.8 ? orange : red)
    bloom(m, colour, x, z, h, yaw, nod)
  }
  // Crushed stems, still attached at the crease.
  m.surface = tile.outcrop
  for (const s of [-1, 1]) {
    const a: V = [.29 + s * .11, .52, s * .11], b: V = [a[0] + .04, .65, s * .18]
    m.lathe('#97a65b', [[a[1], .033, .033, a[0], a[2]], [b[1], .021, .021, b[0], b[2]],
      [.53, .018, .018, a[0] - .08, s * .55]], 3, false)
    m.tri('#627a39', b, [a[0] + .14, .59, s * .3], [a[0] + .22, .53, s * .46])
  }
}

export default define('prop.flowerbed', (press, variant) => {
  const m = new Cut(press), worn = wornDress(variant)
  if (m.night) {
    nightBed(m, worn)
    m.shadowShape(a => a.box(ink, 0, .42, 0, 4.75, .84, 1.54))
    return instance(m.finish())
  }
  course(m, sea, 0, .38, 4.87, 1.66, .42)
  course(m, paper, .36, .13, 5, 1.8, .45)
  course(m, green, .48, .21, 4.78, 1.58, .45)
  // Plant in swathes. The large heads form one band of colour at map size.
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const x = i * .652 + s * .061, z = s * (i % 3 ? .35 : .235)
      const height = .9 + .077 * Math.sin(i * 4 + s) - (m.night ? .18 : 0)
      const col = worn ? (Math.abs(i) < 2 ? worn.flower : worn.cloth[0]) : Math.abs(i) < 2 ? gold : s < 0 ? orange : red
      m.lathe((_, j) => j ? col : i % 2 ? lime : green,
        [[.565, .29, .33, x, z], [height, .398, .386, x, z], [height + .18, .219, .244, x, z]], 5, false)
      m.surface = m.night ? tile.leaflet : tile.enamel
      m.disc(col === gold ? paper : gold, x, height + .18, z, .219, .244, 5)
      m.surface = tile.enamel
    }
  }
  m.shadowShape(a => a.box(ink, 0, .42, 0, 4.75, .84, 1.54))
  return instance(m.finish())
})
