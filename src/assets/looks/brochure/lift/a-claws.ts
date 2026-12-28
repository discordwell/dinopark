import { ring, tile, type Cut, type V } from '../ink.ts'
import { jaws, spikes, whip } from './a-strikes.ts'

const black = '#10161a', slate = '#263235', wet = '#91afb0', horn = '#726452', bone = '#ddcca4'

// A sliver of sky on the edge AB of a wet facet, just clear of the hide.
function glint(m: Cut, col: string, a: V, b: V, c: V, width: number) {
  const up = ([x, y, z]: V): V => [x, y + .0015, z + .001]
  m.tri(col, up(a), up(b), up([b[0] + (c[0] - b[0]) * width, b[1] + (c[1] - b[1]) * width, b[2] + (c[2] - b[2]) * width]))
}

// From the tendons on the back of the hand, over the knuckle to the cutting
// edge. The ridge turns from up to in as the claw curls round the rail.
type Joint = [x: number, y: number, z: number, width: number, dy: number, dz: number]
function section([x, y, z, w, dy, dz]: Joint, j: number): V[] {
  const roll = j < 4 ? -.33 : -.55
  return [[x + roll * w, y + dy, z + dz], [x + w, y, z], [x, y - dy, z - dz], [x - w, y, z]]
}

type Digit = [x: number, spread: number, height: number, width: number, depth: number, curl: number]
const raptor: Digit[] = [[-.09, -.06, .086, .049, .094, -.014], [0, .034, .12, .061, .12, -.049], [.086, .091, .077, .053, .073, -.054]]
const crest: Digit[] = [[-.119, -.076, .074, .061, .073, .04], [0, -.041, .09, .079, .12, .016], [.13, .017, .108, .077, .094, -.022]]

function finger(m: Cut, crested: boolean, [x, shift, h, w, reach, curl]: Digit) {
  const knuckle = crested ? .07 : .039
  const joints: Joint[] = [
    [x * .56, .071, -.101, w, .048, -.012],
    [x * .81, h + .015, -.051, w * 1.1, w * .74, -.006],
    [x, h + .004, .005, w * .9, w * .74, .001],
    [x + shift * .36, h, knuckle, w, w * .84, .014],
    [x + shift * .66, h - .014, knuckle + .04, w * .77, w * .59, .028],
    [x + shift * .92, h * .57, .124, w * .49, .022, .034],
  ]
  const hide = crested ? '#3f291c' : '#112930', ridge = crested ? '#785236' : '#34525c'
  const rings = joints.map(section)
  m.surface = tile.hide
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j]!, b = rings[j + 1]!
    const top = [slate, hide, ridge, hide, '#443f3a'][j]!
    const shade = [hide, black, hide, slate, black][j]!
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4
      m.quad([shade, black, slate, top][i]!, a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  // Down to a triangular blade. The inner edge bites first.
  const root = rings[5]!, at = x + shift
  const bend: V[] = [[at - .21 * w, .001, .159], [at + .35 * w, .007, .136], [at - .29 * w, .01, .117]]
  const v = at + .26 * curl, drop = -.54 * reach
  const end: V[] = [[v - .08 * w, drop, .136], [v + .16 * w, drop + .003, .131], [v - .1 * w, drop + .009, .118]]
  const tip: V = [at + curl, -reach, .074]
  m.tri(slate, root[2]!, root[3]!, bend[2]!)
  for (let i = 0; i < 3; i++) {
    const k = (i + 1) % 3
    m.quad([slate, black, '#93876d'][i]!, root[i === 2 ? 3 : i]!, bend[i]!, bend[k]!, root[k]!)
    m.quad([horn, black, '#93876d'][i]!, bend[i]!, end[i]!, end[k]!, bend[k]!)
    m.tri([slate, black, '#554f46'][i]!, end[i]!, end[k]!, tip)
  }
  // The ridge of each scale and the wet line down the back of the hook.
  m.surface = tile.lip
  glint(m, wet, rings[2]![0]!, rings[3]![0]!, rings[3]![1]!, .28)
  glint(m, crested ? '#d7b382' : '#a2c3c0', rings[3]![1]!, rings[3]![0]!, rings[4]![1]!, .26)
  if (crested) glint(m, '#b5804b', rings[1]![3]!, rings[1]![0]!, rings[2]![0]!, .44)
  m.surface = tile.tooth
  glint(m, bone, root[0]!, bend[0]!, bend[1]!, .5)
  if (x === 0) glint(m, bone, end[0]!, bend[0]!, end[1]!, .52)
  m.surface = tile.enamel
  m.tri('#492e1d', [tip[0], -reach, .083], [tip[0] - .012, -reach + .018, .084], [tip[0] + .017, -reach + .009, .084])
}

function hand(m: Cut, crested: boolean) {
  m.surface = tile.joint
  const size = crested ? 1.32 : 1
  m.lathe((i, j) => i === 1 ? black : i === 4 ? crested ? '#8a562b' : '#2e6772' : j === 1 ? black : slate,
    [[-.9, .135 * size, .136, -.23, -.36],
      [-.131, .069 * size, .078, .022, -.15], [.052, .148 * size, .111, 0, -.115],
      [.148, .101 * size, .06, crested ? .047 : -.016, -.101]], 5)
  if (!crested) for (let i = 0; i < 3; i++) {
    const x = .039 + i * .032
    m.tri(i === 1 ? '#427578' : slate, [x, .074, -.114], [x + .129, .146 - i * .02, -.345], [x - .046, .132, -.135])
  }
  for (const digit of crested ? crest : raptor) finger(m, crested, digit)
}

// The upper bill is hollow underneath. The black rim turns under at the
// corners of the mouth, leaving only the very point across the wood.
function bill(m: Cut) {
  const root: V[] = [[-.302, .077, -.115], [-.181, .124, -.014], [.018, .182, .053], [.191, .133, -.038], [.216, .012, -.138]]
  const lip: V[] = [[-.272, -.064, -.066], [-.107, .061, .084], [.094, .11, .129], [.202, .071, .044], [.231, -.092, -.087]]
  const edge: V[] = [[-.244, -.092, -.08], [-.063, .052, .097], [.127, .021, .159], [.219, .032, .051], [.194, -.114, -.098]]
  const tip: V = [.041, -.12, .076]
  m.surface = tile.hide
  for (let i = 0; i < 4; i++) {
    const n = i + 1
    m.quad([black, '#383531', '#252323', black][i]!, root[i]!, root[n]!, lip[n]!, lip[i]!)
    m.quad(i === 1 ? '#766249' : '#534737', lip[i]!, lip[n]!, edge[n]!, edge[i]!)
    if (i !== 1) m.tri(black, edge[i]!, edge[n]!, tip)
  }
  const hook: V = [.08, -.053, .136]
  m.tri('#292426', edge[1]!, edge[2]!, hook)
  m.tri('#17171b', edge[1]!, hook, tip)
  m.tri(horn, hook, edge[2]!, tip)
  m.surface = tile.lip
  glint(m, '#af926d', lip[1]!, lip[2]!, edge[2]!, .12)
  glint(m, '#baa67c', hook, edge[2]!, edge[1]!, .19)
  glint(m, wet, root[1]!, root[2]!, lip[2]!, .14)
  glint(m, '#4e4234', root[1]!, lip[2]!, lip[1]!, .21)
}

function nose(m: Cut) {
  m.surface = tile.joint
  m.lathe((i, j) => i === 0 ? slate : i === 7 ? j === 3 ? '#283934' : '#233537' : i === 6 ? '#152c2b' : black,
    [[-.9, .37, .245, -.235, -.411], [-.51, .412, .3, -.178, -.377],
      [-.128, .36, .255, -.106, -.318], [.044, .314, .264, -.065, -.243],
      [.183, .256, .219, -.045, -.195], [.238, .132, .148, -.012, -.206]], 8)
  // A nostril pulled wide behind the beak, the far one lost round the curve.
  const rim = ring(8, (s, c) => [-.199 + .068 * s, .124 + .032 * c - .016 * s, .004 + .04 * s - .012 * c])
  const back = ([x, y, z]: V): V => [x * 1.41 + .081, y * 1.73 - .082, z - .064]
  for (let i = 0; i < 8; i++) {
    const a = rim[i]!, b = rim[(i + 1) % 8]!
    m.tri(i === 3 || i === 4 ? '#101f20' : '#010507', a, b, [-.21, .114, -.025])
    m.quad(i === 0 || i === 7 ? '#293e3e' : i === 6 ? slate : black, a, b, back(b), back(a))
  }
  m.surface = tile.lip
  glint(m, wet, rim[7]!, rim[0]!, back(rim[0]!), .24)
  // The little bosses in line behind it.
  for (let i = 0; i < 3; i++) {
    const x = -.134 - .051 * i, y = .23 - .018 * i, z = -.158 - .015 * i
    const p: V = [x, y + .052 - i * .014, z], q: V = [x + .041, y - .039, z + .063]
    m.tri('#365054', p, q, [x - .048, y - .068, z + .031])
    m.tri(slate, p, q, [x, y - .059, z - .064])
    m.tri(i === 1 ? wet : '#547978', p, [x - .019, y + .025 - i * .014, z + .015], [x - .014, y + .007 - i * .014, z + .025])
  }
  bill(m)

  // The worn nasal horn reaches up past the brow of the muzzle.
  m.surface = tile.hide
  m.lathe((i, j) => j === 0 ? i === 5 ? '#253331' : slate : ['#15181a', '#544a3e', '#352e28', '#73624f'][j - 1]!,
    [[.148, .15, .156, .008, -.079], [.209, .137, .132, .018, -.07],
      [.238, .117, .113, .022, -.062], [.244, .105, .104, .024, -.062],
      [.271, .097, .1, .032, -.058], [.371, .043, .046, .087, -.037]], 6, false)
  const point: V = [.158, .458, .021]
  const cut = ring(6, (s, c) => [.087 + .043 * s, .371, -.037 + .046 * c])
  for (let i = 0; i < 6; i++) m.tri(i === 5 ? bone : horn, cut[i]!, cut[(i + 1) % 6]!, point)
  m.surface = tile.lip
  glint(m, bone, cut[0]!, [.032, .271, .042], [-.052, .271, -.008], .18)
  glint(m, wet, point, cut[0]!, cut[5]!, .3)
}

export function claws(m: Cut, kind: number) {
  const large = [nose, spikes, jaws, whip][kind - 2]
  if (large === undefined) hand(m, kind === 1)
  else large(m)
  m.surface = tile.enamel
}
