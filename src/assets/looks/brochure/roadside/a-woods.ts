import { arc, type Cut, HOLDS, loft, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, type Rand, type SetOfCuts, sides, sky, tape, tar, tin } from './a-common.ts'

const moss = '#779331', blaze = '#bfd33e', bark = '#453124', sap = '#e9b569', wood = ['#37271e', '#614636', '#785137', '#4f3727']

function log(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  const x = r() * .993 - .385
  m.at([0, .443, 0], PI / 2, () => {
    loft(m, [[-2.235, 0, .438, .443], [x - .032, 0, .413, .44], [x + .029, 0, .413, .44], [2.182, 0, .407, .421]], (i, j) => i === 1 && (j < 2 || j > 5) ? tar : wood[j % 4]!, 8)
    for (const s of sides) m.at([0, 0, s < 0 ? -2.24 : 2.188], 0, () => {
      m.disc(sap, 0, 0, 0, .378, .376, 8)
      m.disc('#b17a3e', 0, .005 * s, 0, .262, .266, 8)
      m.disc(sap, 0, .01 * s, 0, .22, .217, 8)
    }, 1, 0, PI / 2)
  })
  for (const s of sides) {
    m.tri(sap, [-1.849, .638, s * .342], [-.492, .653, s * .34], [-1.24, .795, s * .221])
    m.tri(moss, [.62, .863, s * .131], [1.823, .805, s * .147], [1.488, .628, s * .359])
  }
  m.surface = tile.enamel
  // One end of the crosscut saw is down in the kerf. Its free grip sticks out towards the road.
  m.at([x, 0, 0], 0, () => {
    m.quad(tin, [-.023, .701, -.256], [-.023, .491, .399], [-.023, .798, .399], [-.023, .969, -.256])
    for (let i = 0; i < 6; i++) {
      const z = i * .093 - .162, y = .673 - i * .031
      m.tri(tin, [-.023, y, z], [-.023, y - .076, z + .03], [-.023, y - .023, z + .095])
    }
    m.quad(tin, [-.013, .57, .399], [.693, .804, .38], [.599, .956, .378], [-.023, .815, .4])
    for (let i = 0; i < 7; i++) {
      const x = i * .089, y = .576 + x * .332
      m.tri(tin, [x, y, .404], [x + .063, y - .054, .402], [x + .111, y + .034, .4])
    }
    m.beam(tar, [-.06, .81, .374], [.61, .931, .379], .073)
    m.beam(blaze, [.456, .807, .379], [.909, .943, .379], .13)
    m.box(blaze, -.006, .84, -.283, .383, .111, .092)
  })
}

function stack(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  for (const s of sides) m.box(bark, s * 1.772, .669, .213, .154, 1.338, .33)
  m.box(bark, 0, .539, 0, 3.368, 1.078, 1.008)
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .667 + (r() - .5) * .073, y = j ? .948 : .331, z = .561 + r() * .124
    // Only the exposed shoulders need bark. The heart of the pile closes the gaps.
    const p = (k: number, depth: number): V => {
      const [a, b] = arc(k, 6)
      return [x + .372 * a, y + .331 * b, depth]
    }
    for (const k of [0, 1, 2, 4, 5]) m.quad(wood[(k + i) % 4]!, p(k, -.628), p(k, z), p(k + 1, z), p(k + 1, -.628))
    for (const depth of [-.628, z]) {
      for (let k = 1; k < 5; k++) m.tri(bark, p(0, depth), p(k, depth), p(k + 1, depth))
      m.at([x, y, depth + Math.sign(depth) * .007], 0, () => {
        for (let k = 1; k < 5; k++) {
          const end = (n: number): V => [.28 * Math.sin(n * PI / 3), .274 * Math.cos(n * PI / 3), 0]
          m.tri(i % 3 ? sap : '#bc854e', end(0), end(k + 1), end(k))
        }
      })
    }
  }
  m.surface = tile.enamel
  for (const s of sides) m.panel(blaze, 1.777 * s, 1.164, .386, .151, .131)
}

function stump(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  m.lathe((i, j) => j === 2 ? sap : wood[i % 4]!, [[0, 1.091, 1.068], [.556, .869, .896], [1.467, .803, .831], [1.527, .741, .78]], 11)
  for (let i = 0; i < 8; i++) {
    const [s, c] = arc(i, 8)
    const root: V = [s * 1.141, 0, c * 1.141], ridge: V = [s * .952, .704 + r() * .511, c * .951]
    for (const t of sides) {
      const a: V = [s * .81 + t * c * .39, 0, c * .81 - t * s * .39]
      m.tri(wood[(i + 1) % 4]!, root, a, ridge)
      m.tri(t < 0 ? bark : '#865d3e', ridge, a, [s * .768, 1.446, c * .773])
    }
    if (i % 3) m.tri(moss, [s * .8 - c * .141, 1.394, c * .829 + s * .141], [s * .76 + c * .141, 1.421, c * .793 - s * .141], [s * .772, 1.567 + r() * .18, c * .819])
  }
  m.disc('#ad7243', 0, 1.536, 0, .607, .676, 11, .055)
  m.disc(sap, 0, 1.547, 0, .517, .584, 11, .082)
  m.disc(bark, 0, 1.558, 0, .289, .31, 9, .19)
  // A broken axe haft wedged in on the far side.
  m.surface = tile.enamel
  m.box(tar, -.515, 1.561, -.339, .238, .25, .123)
  m.beam(blaze, [-.537, 1.61, -.339], [.508, 1.667, -.43], .104)
  for (const [i, y] of [.545, .806, .971].entries()) {
    m.post(i === 2 ? moss : chalk, .216 * i - .361, y, .808, .228, .083, .124, 6)
  }
}

// Windthrow. A slab of dark earth on edge with the torn roots still in it.
function roots(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  crag(m, r, [[0, 1.136, .989], [.811, 1.071, .87], [1.463, .726, .64, -.198, -.113]], 8, wood, bark)
  for (let i = 0; i < 7; i++) {
    const [s, c] = arc(i, 7), y = 1.385 + r() * .351
    const fork: V = [s * .867, y - .269, c * .714]
    const a: V = [s * .621, .512, c * .542], b: V = [s * .422, .647, c * .416]
    const tip: V = [s * 1.107, y, c * 1.066]
    for (const t of sides) {
      const k: V = [s * .836 + t * .14 * c, y - .396, c * .751 - t * .14 * s]
      m.tri(t < 0 ? bark : '#8a6940', k, a, fork)
      m.tri('#846040', k, b, fork)
      m.tri('#af8246', k, fork, tip)
      m.tri(moss, a, k, [s * .976, .369, c * .879])
    }
    const stub: V = [s * .712 + c * .655, y - .143, c * .661 - s * .622]
    m.tri(moss, fork, [s * .721, y - .456, c * .627], stub)
    m.tri(wood[1]!, a, fork, stub)
    m.tri(sap, stub, fork, [s * .995, y - .197, c * .718])
    m.tri(blaze, stub, [stub[0] * .566, y, stub[2] * .631], [stub[0] * .658, y - .296, stub[2] * .626])
  }
}

function ropeWalk(m: Cut, r: Rand) {
  const x = -.646
  m.surface = tile.outcrop + HOLDS
  m.lathe(j => wood[j % 4]!, [[0, 1.417, 1.416, x], [.822, .89, .908, x], [3, .754, .744, x]], 10)
  m.surface = tile.wicket
  m.lathe(j => j % 2 ? sky : black, [[3, .754, .744, x], [5.833, .684, .718, x], [7.341, .478, .521, x - .196]], 10)
  for (let i = 0; i < 6; i++) {
    const [s, c] = arc(i, 6)
    m.tri(edge, [x - .193 + .512 * s, 7.198, .52 * c], [x - .134 + .411 * s - .366 * c, 7.167, .411 * c + .366 * s], [x - .36 + .604 * s, 7.47 + .51 * r(), .632 * c])
  }
  m.beam(black, [x - .374, 6.214, .16], [-2.663, 7.066, .028], .329)
  m.beam(sky, [-2.126, 6.852, .068], [-2.332, 7.69, .194], .18)
  m.beam(sky, [x, 6.421, 0], [.533, 7.791, -.885], .319)
  // Octagonal deck on knees, with a break in the rail for the bridge.
  m.post(sky, x, 4.751, 0, 1.687, .337, 2.129, 8)
  const rim = (i: number, h: number): V => {
    const [s, c] = arc(i + .5, 8)
    return [x + 1.966 * s, h, 1.966 * c]
  }
  for (let i = 0; i < 8; i++) {
    m.beam(black, rim(i, 4.863), rim(i, 6.084), .178)
    if (i !== 1) {
      m.beam(edge, rim(i, 6.015), rim(i + 1, 6.015), .178)
      m.beam(sky, rim(i, 5.522), rim(i + 1, 5.522), .064)
    }
    if (i % 2 === 0) m.beam(black, [x, 3.202, 0], rim(i, 4.784), .188)
  }
  // Planks follow the loose rope down in a curve. Two have been lost.
  const board = (i: number, s: number): V => [1.14 + .429 * Math.min(i, 3) + .043 * i, 4.921 - .191 * Math.min(i, 3) - .45 * Math.max(0, i - 3), s * .702]
  const gap = 5 + Math.floor(r() * 3)
  for (let i = 0; i <= 11; i++) {
    const [u, h] = board(i, 0)
    m.surface = h > 3 ? tile.wicket : held
    if (i !== gap && i !== 9) m.at([u, h, 0], 0, () => {
      m.box(h > 3 ? edge : i % 3 ? '#a07747' : blaze, 0, 0, 0, .395, .218, 1.608)
    }, 1, i < 3 ? -.39 : -1.421)
    if (i === 11) break
    for (const s of sides) {
      if (i === 6) m.surface = held
      if (i < 3) m.beam(sky, board(i, s), board(i + 1, s), .093)
      else tape(m, i < 6 ? sky : '#ac9156', board(i, s), board(i + 1, s), .168)
    }
  }
  m.surface = tile.wicket
  for (const s of sides) m.beam(edge, rim(s === 1 ? 1 : 2, 6.013), board(4, s), .078)
  m.surface = held
  for (const s of sides) {
    m.box(blaze, x, 1.768, s * .758, .983, .136, .115)
    m.surface = tile.outcrop + HOLDS
    const foot: V = [x - 1.778, 0, s * 1.486], crest: V = [x - .535, 1.343, s * .42]
    for (const t of sides) m.tri(t < 0 ? bark : wood[1]!, [x - .66 + t * .591, 0, s * .954], foot, crest)
    m.surface = held
  }
}

export const woods: SetOfCuts = {
  long: log, block: stack, round: stump, wild: roots, mark: ropeWalk,
  lamp(m, r) {
    hang(m, r, blaze, () => {
      for (const s of sides) {
        const lobes = [[0, -.174], [.26, -.288], [.189, -.483], [.365, -.459], [.298, -.774], [.182, -.796], [.249, -.922], [0, -1.263]] as const
        for (let i = 1; i < lobes.length; i++) {
          const [x, y] = lobes[i - 1]!, [u, v] = lobes[i]!
          m.tri(s < 0 ? moss : blaze, [s * x, y, 0], [s * u, v, 0], [0, -.642, .116])
        }
      }
      m.beam(chalk, [0, 0, 0], [0, -1.142, .104], .051)
    })
  },
}
