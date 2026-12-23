import { Group, Mesh, Vector3 } from 'three'
import { Cut, instance, loft, paper, tau, type V } from '../../ink.ts'
import type { CliffHand } from './seam.ts'

const coal = '#281935', bib = '#fff6dd', amber = '#ffb120', sunset = '#ef562b'
function tint(a: string, b: string, f: number) {
  const rgb = (s: string, n: number) => parseInt(s.slice(n, n + 2), 16)
  return '#' + [1, 3, 5].map(i => Math.round(rgb(a, i) * (1 - f) + rgb(b, i) * f).toString(16).padStart(2, '0')).join('')
}

// Sections across the span, at the shoulder, elbow, wrist and out to the
// tip. The long fourth finger carries the front edge of the membrane.
type Rib = [x: number, rise: number, front: number, back: number, camber: number]
const wrist: V = [1.39, 0.035, .42]
const arm: Rib[] = [
  [0, 0, .21, -1.19, .18], [.62, .07, .09, -.97, .15],
  [.81, .07, .15, -.91, .14], [1.27, .05, .44, -.81, .1], [...wrist, -.78, 0],
]
const finger: Rib[] = [
  [0, 0, 0, -1.2, 0], [.42, .02, -.03, -1.17, .095],
  [.92, .04, -.18, -1.04, .078], [1.11, .05, -.27, -1.08, .06],
  [1.26, .065, -.35, -1.06, .047], [1.66, .086, -.65, -1.13, .025],
  [1.94, .17, -1.18, -1.18, 0],
]
function sail(m: Cut, s: number, ribs: Rib[], hide: string) {
  const blush = tint(hide, paper, .29), shade = tint(hide, coal, .29)
  const sections = ribs.map(([x, y, a, b, h], i) => {
    const sweep = ribs === finger && i === 2 ? .135 : 0
    const p = (u: number, v: number): V => [x * s, y + v * h, a + u * (b - a - sweep)]
    return [p(0, 0), p(.13, 1), p(.63, .65), p(.88, -.06), p(1, -.42)]
  })
  for (let i = 1; i < ribs.length; i++) {
    const a = sections[i - 1]!, b = sections[i]!
    const colours = ribs === arm ? [blush, hide, hide, shade]
      : i === 3 ? [bib, bib, bib, coal] : i >= 5 ? [shade, coal, coal, coal] : [blush, hide, hide, shade]
    for (let k = 0; k < 4; k++) {
      if (i === ribs.length - 1 && ribs === finger) m.tri(colours[k]!, a[k]!, b[k]!, a[k + 1]!)
      else m.quad(colours[k]!, a[k]!, b[k]!, b[k + 1]!, a[k + 1]!)
    }
  }
}

export function bill(m: Cut, hide: string) {
  // A flexible-looking throat between the chest and the turning skull.
  loft(m, [[-.46, -.155, .12, .1, -.13], [-.09, .074, .18, .204], [.23, .37, .175, .18]],
    (_, i) => i === 0 || i === 4 ? hide : bib, 5)
  // Long triangular occipital crest and a white cheek below the eye stripe.
  loft(m, [
    [-1.17, .85, .01, .018], [-.85, .79, .083, .105], [-.7, .74, .098, .131],
    [-.26, .58, .147, .186], [.09, .44, .253, .26], [.36, .41, .245, .255], [.54, .37, .158, .169],
  ], (j, i) => j === 0 ? coal : j === 1 ? bib : j > 2 && i >= 2 && i <= 5 ? bib : hide)
  loft(m, [[.35, .36, .207, .194], [.67, .342, .16, .151], [1.52, .325, .064, .079], [1.84, .384, .006, .012]],
    (j, i) => i === 3 || i === 4 ? sunset : i === 2 || i === 5 ? coal : j === 2 ? '#ffc430' : amber)
  for (const s of [-1, 1]) {
    m.at([s * .226, .45, .294], s * 1.31, () => {
      m.tri(coal, [-s * .14, -.084, .01], [s * .36, .1, -.097], [-s * .092, .096, .012])
      for (const [r, z, col] of [[.139, .018, coal], [.099, .024, '#ffda38'], [.061, .032, coal]] as const)
        m.at([0, 0, z], 0, () => m.disc(col, 0, 0, 0, r, r, 9), 1, 0, Math.PI / 2)
      m.panel('#ffffff', -.019, .038, .04, .042, .042)
    })
  }
}

export const flyer: CliffHand['flyer'] = (press, ink) => {
  const hide = ink ?? '#ff1772', root = new Group(), body = new Group()
  root.add(body)
  function part(draw: (m: Cut) => void, x = 0, y = 0, z = 0): Mesh {
    const m = new Cut(press)
    draw(m)
    const mesh = m.finish()
    mesh.position.set(x, y, z)
    body.add(mesh)
    return mesh
  }
  part(m => {
    loft(m, [[-.88, .29, .072, .069], [-.46, .29, .216, .207], [.04, .33, .327, .33],
      [.31, .38, .278, .31], [.53, .5, .169, .194], [.61, .71, .155, .159]],
      (j, i) => i >= 2 && i <= 5 ? bib : j === 3 ? coal : hide)
  })
  const head = part(m => bill(m, hide), 0, .38, .38)
  const feet = part(m => {
    for (const s of [-1, 1]) {
      loft(m, [[-.56, -.09, .038, .046, s * .265], [-.25, -.026, .076, .08, s * .24], [.08, 0, .113, .113, s * .125]], coal, 5)
      loft(m, [[-.77, -.115, .104, .026, s * .274], [-.515, -.09, .051, .048, s * .263]], amber, 4)
    }
  }, 0, .285, -.437)
  const wings = [-1, 1].map(s => {
    const upper = part(m => {
      sail(m, s, arm, hide)
      m.beam(amber, [s * 1.34, 0, .35], [s * 1.34, -.027, .525], .075)
    }, s * .17, .355, .148)
    const tip = part(m => sail(m, s, finger, hide))
    return { s, upper, tip, joint: new Vector3(s * wrist[0], wrist[1], wrist[2]) }
  })

  function pose(clip: string, t: number) {
    const stand = clip === 'stand', hang = clip === 'hang', dive = clip === 'dive', flap = clip === 'flap'
    const beat = t * tau, lift = Math.cos(beat), idle = Math.sin(beat / (stand || hang ? 3 : 4))
    body.position.y = stand ? .46 : hang ? 2.12 : flap ? -.077 * lift : 0
    // Roll onto the back to grip the wall. Turn the head out from under the folded wings.
    body.rotation.z = hang ? Math.PI : 0
    body.rotation.x = stand ? -.18 : hang ? 1.58 : dive ? .12 : flap ? .066 * Math.sin(beat) : -.046
    feet.rotation.x = stand ? -1.83 : hang ? 1.11 : -.082
    const glance = stand ? .98 * Math.sin(beat / 2 + .87) : hang ? -1.18 + .20 * idle : flap || dive ? 0 : .087 * idle
    const nod = stand ? .23 + idle * .09 : hang ? .87 : dive ? -.21 : flap ? .04 * lift : .047 * idle
    head.rotation.set(nod, glance, stand ? idle * .09 : hang ? .25 : 0, 'YXZ')
    if (hang) {
      head.position.set(.13, .24, .46).applyQuaternion(head.quaternion)
      head.position.y += .32
      head.position.z += .52
    } else head.position.set(stand ? .31 * Math.sin(glance) : 0, .38, .38)
    for (const { s, upper, tip, joint } of wings) {
      // The wrist leads the change of direction at either end of the stroke.
      const roll = stand ? -.99 : hang ? -.64 : dive ? -.04 : flap ? .09 + lift * .83 : .105 + idle * .027
      const sweep = stand ? -.09 : hang ? .77 : dive ? .73 : flap ? .1 - lift * .1 : 0
      upper.scale.set(stand ? .667 : hang ? .6 : 1, 1, hang ? .71 : stand || dive ? .69 : 1)
      upper.rotation.set(0, s * sweep, s * roll, 'YXZ')
      tip.position.copy(joint).multiply(upper.scale).applyQuaternion(upper.quaternion).add(upper.position)
      const bend = stand ? 2.29 : hang ? -2.84 : dive ? -.17 : flap ? .92 * Math.cos(beat - .83) - .13 : -.079 + .038 * idle
      const back = stand ? -1.17 : hang ? 1.475 : sweep
      tip.rotation.set(stand ? .14 : 0, s * back, s * bend, 'YXZ')
      tip.scale.set(hang ? .764 : 1, 1, stand ? .45 : hang ? .645 : dive ? .69 : 1)
    }
  }
  pose('glide', 0)
  return instance(root, { flap: 1, glide: 4, dive: 1, stand: 6, hang: 3 }, pose)
}
