import { type Cut, gold, paper, PI } from '../ink.ts'
import { bone, brass, oval, scarlet, sides, tape, tin } from '../still/a-common.ts'
import type { FolkKit, FolkPose } from './seam.ts'

const navy = '#222c64', velvet = '#192741', silver = '#fff8df', lining = '#5966af'

// The same crescent on the wheel and in the book on the ground.
function sky(m: Cut) {
  oval(m, gold, .04, .005, .004, .064, .067, 10)
  oval(m, velvet, .018, .022, .006, .057, .061, 9)
  for (const [x, y, r] of [[-.074, .044, .032], [-.042, -.065, .02], [.059, .09, .014]] as const) {
    m.tri(paper, [x - r, y, .009], [x, y + r, .009], [x, y - r, .009])
    m.tri(paper, [x, y - r, .009], [x + r, y, .009], [x, y + r, .009])
  }
}

export const gazer: FolkKit = {
  size: [1, 1, .98], skin: '#d89a6d', hair: '#d6d3c9', trousers: velvet, shirt: navy, accent: '#ffcd5a',
  hat(m) {
    m.lathe((i, j) => j === 0 || i === 5 ? '#dad7cc' : silver,
      [[-.073, .116, .087, 0, -.083], [.075, .157, .154, 0, -.021], [.155, .126, .123], [.19, .069, .082]], 8)
    for (const s of sides) oval(m, brass, .14 * s, -.053, .018, .022, .039, 6)
  },
  gear(m) {
    m.lathe((_, j) => j ? navy : lining, [[-.492, .31, .277], [-.431, .304, .266], [.013, .199, .152]], 10, false)
    for (const s of sides) {
      m.tri(lining, [s * .16, .46, .086], [s * .076, .51, .089], [0, .29, .161])
      tape(m, brass, [s * .09, .49, .117], [-.122, .396, .268], .016)
    }
    // Leave the tail on the coat when she throws her head back.
    m.lathe((i, j) => j === 5 ? scarlet : (i + j) % 3 ? silver : '#c8c7c1', [
      [.04, .061, .04, .084, -.159], [.136, .035, .033, .09, -.16],
      [.222, .066, .044, .064, -.174], [.293, .069, .042, .088, -.166],
      [.38, .079, .051, .038, -.158], [.45, .067, .056, .056, -.138],
      [.49, .057, .053, .028, -.126], [.603, .061, .045, 0, -.095],
    ], 5)
    m.at([-.12, .245, .31], -.17, () => {
      oval(m, bone, 0, 0, 0, .163, .163, 14)
      oval(m, velvet, 0, 0, .002, .135, .135, 14)
      sky(m)
    }, 1, -.13, -.28)
  },
}

export function gaze(a: number): FolkPose {
  const u = Math.min(1, Math.max(0, .55 - .84 * Math.cos(a))), lift = u * u * (3 - 2 * u)
  const look = .26 * Math.sin(a) * (1 - lift)
  return {
    body: [-.083 - .33 * lift, .14 * Math.sin(a), -.12 * lift],
    head: [-.65 + .53 * lift, look - .26 * lift, -.075 * Math.sin(2 * a)],
    right: [.046 + look * .33, .813 - .55 * lift, .188 + .153 * lift + .19 * Math.sin(PI * lift)],
    left: [-.244, .158 + .073 * lift, .305],
  }
}

export function peer(a: number): FolkPose {
  const s = Math.sin(a), focus = Math.max(0, Math.cos(2 * a)) ** 3
  return {
    body: [.46 + .018 * focus, .07 * s, -.09 * s], head: [-.795 + .024 * focus, -.04 * s, .105],
    right: [.184, .802 + .012 * focus, .421], left: [-.243, .167, .294],
  }
}

export function rug(m: Cut) {
  m.at([0, .032, 0], -.21, () => {
    m.box('#b44336', 0, 0, 0, 1.42, .046, .97)
    const stripe = (color: string, x: number, y: number, l: number, w: number) =>
      m.quad(color, [x - w, y, l], [x + w, y, l], [x + w, y, -l], [x - w, y, -l])
    for (const s of sides) {
      stripe(bone, s * .55, .026, .485, .032)
      stripe(navy, s * .61, .026, .485, .019)
    }
    m.at([0, .049, -.347], 0, () => {
      m.box('#e76a36', 0, 0, 0, 1.42, .05, .302)
      for (const s of sides) stripe(bone, s * .55, .028, .15, .032)
    })
    m.box(velvet, .12, .081, -.045, .5, .119, .14)
    m.at([.138, .132, .115], .1, () => {
      m.box(navy, 0, 0, 0, .634, .057, .449)
      for (const s of sides) m.at([0, .048, 0], 0, () => {
        m.box(bone, s * .153, 0, 0, .305, .061, .414)
        m.at([.153 * s, .033, 0], 0, () => {
          m.panel(velvet, 0, 0, 0, .261, .291)
          if (s === 1) sky(m)
          else for (const [x, y] of [[-.071, .086], [-.044, -.012], [.062, -.04], [.082, -.095]] as const)
            m.tri(paper, [x, y + .022, .003], [x - .018, y - .012, .003], [x + .018, y - .021, .003])
        }, 1, 0, -PI / 2)
      }, 1, .147 * s)
      m.box(scarlet, -.041, .086, .211, .032, .008, .138)
    }, 1, 0, .347)
    m.lathe((_, j) => [tin, '#368e89', tin, bone][j]!, [
      [.023, .098, .098, -.393], [.065, .098, .098, -.393], [.379, .098, .098, -.393],
      [.415, .071, .071, -.393], [.506, .076, .076, -.393],
    ], 7)
  })
}
