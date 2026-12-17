import {
  badge, blue, cream, Cut, define, glass, gold, ink, instance, loft, mint, paper, PI,
  red, sea, tile, title, type V,
} from '../kit.ts'

const tyre = '#071424'

// The wheels rest on their outer hubs after the fall. The striped sun hood
// and the pair of crossing tubes are the large shapes seen from the path.
function pushchair(m: Cut) {
  m.at(m.night ? [-.581, .38, -.067] : [0, 0, 0], m.night ? -.36 : 0, () => {
    for (const s of [-1, 1]) {
      for (const z of [-.36, .36]) {
        const r = z < 0 ? .176 : .132
        // The upper casters knocked inwards on their forks.
        m.at([s * .324, r, z], m.night && s < 0 ? .76 : 0, () => {
          m.post(tyre, 0, 0, 0, r, .094, r, 8)
          if (m.night) m.surface = tile.enamelRed
          m.disc(paper, 0, .049, 0, r * .79, r * .79, 8)
          m.surface = tile.leaflet
          m.disc(ink, 0, .056, 0, r * .35, r * .35, 8)
        }, 1, -s * PI / 2)
      }
      const x = s * .276
      m.beam(paper, [x, .13, .36], [x, 1.13, -.544], .049)
      m.beam(gold, [x, .176, -.36], [x, .68, .165], .055)
      m.beam(ink, [x, .96, -.39], [x, 1.13, -.544], .064)
      m.beam(sea, [x, .14, .36], [x * .79, .32, .31], .056)
    }
    m.box(tyre, 0, 1.13, -.544, .616, .079, .083)
    m.box(ink, 0, .64, .16, .594, .063, .07)
    m.box(sea, 0, .476, -.012, .505, .104, .457)
    m.box(ink, 0, .313, .31, .526, .046, .167)
    m.at([0, .71, -.23], 0, () => {
      m.box(blue, 0, 0, 0, .49, .52, .077)
      for (const s of [-1, 1]) m.beam(ink, [s * .15, .17, .052], [0, -.162, .052], .045, .018)
      m.panel(gold, 0, -.144, .069, .11, .079)
    }, 1, 0, -.27)
    const edge = [[.69, -.34], [1.014, -.32], [1.174, -.159], [1.174, .081], [1.016, .23]] as const
    for (let j = 1; j < edge.length; j++) {
      const [y, z] = edge[j - 1]!, [h, d] = edge[j]!
      for (const x of [-.3, -.18, -.06, .06, .18])
        m.quad(Math.abs(x) === .18 ? paper : red, [x, y, z], [x + .12, y, z], [x + .12, h, d], [x, h, d])
      for (const s of [-.3, .3]) m.tri(red, [s, y, z], [s, h, d], [s, .69, -.128])
    }
    for (const s of [-1, 1])
      m.at([s * .305, .982, -.101], s * PI / 2, () => m.label(badge, 0, 0, 0, .325, .31, true))
  }, 1, m.night ? -PI / 2 : 0)
  m.shadowShape(c => c.box(ink, 0, .689, -.08, .64, .98, .7))
}

function pip(m: Cut) {
  // The crown, blue snout, cream bib and the sawtooth smile of plates.dino.
  // The cheek and the outside of one foot both touch the ground.
  m.at(m.night ? [-.338, .308, -.242] : [0, 0, .16], m.night ? -.42 : 0, () => {
    m.surface = tile.leaflet
    m.lathe(i => i === 0 || i === 7 ? paper : blue,
      [[.012, .13, .11], [.18, .185, .145], [.42, .126, .109]], 8)
    for (const s of [-1, 1]) {
      m.at([s * .119, .106, .127], s * .27, () => {
        loft(m, [[-.15, 0, .078, .064], [.114, 0, .104, .106], [.144, 0, .068, .064]], j => j ? cream : blue, 6)
      })
      m.beam(blue, [s * .111, .351, .018], [s * .213, .24, .16], .109)
    }
    // Cheeks widen behind the muzzle.
    loft(m, [[-.19, .526, .076, .111], [-.058, .564, .211, .217], [.115, .532, .20, .191],
      [.319, .512, .174, .13], [.379, .505, .105, .085]], (j, i) =>
      j < 3 && (i === 3 || i === 4) ? paper : blue, 8)
    for (let i = 0; i < 4; i++) {
      const t = .62 * i - .23
      m.at([0, .556 + .237 * Math.cos(t), -.018 - .224 * Math.sin(t)], 0, () =>
        m.post(red, 0, 0, 0, .081, .126, .044, 6), 1, 0, -t)
    }
    for (const s of [-1, 1]) {
      m.at([s * .182, .596, .092], s * 1.08, () => {
        for (const [r, x, z, col] of [[.083, 0, .013, tyre], [.069, 0, .018, paper],
          [.042, -.018, .022, tyre], [.016, -.032, .026, paper]] as const)
          m.at([s * x, 0, z], 0, () => m.disc(col, 0, 0, 0, r, r, 8), 1, 0, PI / 2)
      })
      m.at([s * .195, .469, .199], s * 1.703, () => {
        m.quad(ink, [-s * .115, .012, 0], [s * .139, .036, 0], [s * .059, -.04, 0], [-s * .066, -.032, 0])
        for (const u of [-.064, 0, .064]) m.tri(paper, [u - .027, .018, .006], [u + .027, .018, .006], [u, -.012, .006])
      })
      m.panel(ink, s * .056, .536, .382, .032, .028)
      m.panel(mint, s * .16, .473, .327, .036, .03)
    }
    m.at([-.198, .147, 0], -.18, () => {
      m.panel(paper, 0, 0, 0, .133, .078)
      m.label(title, 0, .009, .004, .122, .039, true)
    })
  }, 1, m.night ? -1.491 : 0, m.night ? .54 : 0)
  m.shadowShape(c => c.panel(ink, 0, .417, 0, .427, .766))
}

function drinks(m: Cut) {
  const x = m.night ? -.188 : 0
  m.surface = tile.leaflet
  m.box(sea, x, .018, 0, .684, .036, .42)
  for (const s of [-1, 1]) {
    m.box(gold, x, .05, s * .209, .706, .06, .022)
    m.box(gold, x + s * .345, .05, 0, .023, .06, .434)
  }
  m.at([x, .038, 0], 0, () => m.label(badge, 0, 0, 0, .35, .334, true), 1, 0, -PI / 2)
  for (const s of [-1, 1]) {
    const tipped = m.night && s > 0
    const origin: V = tipped ? [.32, .117, -.115] : [x + s * .169, .036, -.009]
    m.at(origin, tipped ? .54 : -.29, () => {
      m.lathe((i) => i % 2 ? paper : red, [[0, .073, .073], [.262, .106, .106]], 10)
      m.post(paper, 0, .264, 0, .117, .041, .11, 10)
      m.post(sea, 0, .286, 0, .042, .01)
      m.beam(red, [0, .288, 0], [0, .41, 0], .029)
      m.beam(red, [0, .4, 0], [s * .071, .44, 0], .029)
    }, 1, 0, tipped ? PI / 2 : 0)
  }
  if (m.night) {
    m.disc(glass, .443, .003, .154, .183, .23, 11, .22)
    for (const [a, z] of [[.34, .214], [.394, .236], [.24, .271]] as const)
      m.at([a, .027, z], a * 14, () => m.box(mint, 0, 0, 0, .044, .054, .05))
  }
  m.shadowShape(c => c.box(ink, 0, .111, 0, .693, .184, .42))
}

// Outfit 2, including the guest rig's non-uniform scale.
function hat(m: Cut) {
  m.at([0, 0, 0], m.night ? -.12 : 0, () => {
    m.lathe(cream, [[0, .32, .221, 0, .011], [.076, .32, .221, 0, .011]], 8)
    m.surface = tile.leaflet
    m.post(gold, 0, .128, 0, .207, .165, .16, 6)
    m.post(tyre, 0, .107, 0, .215, .065, .206, 6)
    m.label(badge, 0, .131, .219, .122, .115, true)
  }, [.91, .9, .76])
  m.shadowShape(c => c.disc(ink, 0, .096, 0, .29, .168, 8))
}

function camera(m: Cut) {
  // A neck loop coiled beside the case by day, drawn almost straight
  // when it slipped off. Give it a pale woven edge against the tarmac.
  const strap: V[] = m.night
    ? [[-.407, .139, -.056], [-.512, .002, -.27], [-.257, .002, -.386], [.297, .002, -.31],
      [.567, .002, -.117], [.624, .002, .08], [.506, .002, .146], [-.028, .135, -.056]]
    : [[-.186, .139, 0], [-.282, .002, -.087], [-.364, .002, .092], [-.216, .002, .193],
      [.233, .002, .183], [.335, .002, .028], [.253, .002, -.081], [.186, .139, 0]]
  // A continuous ribbon. Share the cross-section at every bend so no
  // slivers of the bench show through the weave in the day close-up.
  const ribbon = strap.map(([x, y, z], i) => {
    const a = strap[i - 1] ?? strap[i]!, b = strap[i + 1] ?? strap[i]!
    const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
    return (s: number, lift: number): V =>
      [x - s * .025 * Math.sin(angle), y + lift, z + s * .025 * Math.cos(angle)]
  })
  for (let i = 1; i < strap.length; i++) {
    const a = ribbon[i - 1]!, b = ribbon[i]!
    for (const s of [-1, 1])
      m.quad(sea, a(s, 0), b(s, 0), b(s, .023), a(s, .023))
    m.quad(gold, a(-1, .023), a(1, .023), b(1, .023), b(-1, .023))
  }
  m.at(m.night ? [-.218, .144, -.015] : [0, .114, 0], 0, () => {
    m.box(tyre, 0, 0, 0, .411, .228, .156)
    m.box(ink, .159, -.014, .042, .112, .19, .139)
    m.box(paper, 0, .086, 0, .427, .071, .168)
    m.box(ink, -.023, .144, 0, .16, .079, .134)
    m.panel(cream, -.023, .149, .072, .126, .042)
    m.post(red, .139, .138, .013, .032, .03)
    m.panel(tyre, -.146, .086, .087, .057, .038)
    m.at([-.033, -.003, .071], 0, () => {
      for (const [y, r, h, col] of [[.021, .111, .029, gold], [.072, .099, .101, tyre],
        [.128, .105, .021, paper]] as const) m.post(col, 0, y, 0, r, h, r, 10)
      m.disc(tyre, 0, .142, 0, .089, .089, 12)
      m.disc(glass, 0, .148, 0, .057, .057, 10)
      m.disc(tyre, 0, .151, 0, .04, .04, 10)
      m.disc(paper, -.026, .155, -.026, .018, .018, 8)
    }, 1, 0, PI / 2)
  }, 1, 0, m.night ? -.53 : 0)
  m.shadowShape(c => c.box(ink, 0, .112, 0, .41, .224, .172))
}

function bag(m: Cut) {
  // Crush the gusset, kink the lip and let one handle come away.
  m.at(m.night ? [.021, 0, .074] : [0, 0, 0], m.night ? -.32 : 0, () => {
    const mouth = m.night ? .063 : .126
    m.box(sea, 0, .025, 0, .506, .05, .235)
    for (const s of [-1, 1]) {
      const lean = m.night ? -.167 : 0
      m.quad(gold, [s * .25, .04, -.117], [s * .25, .04, .117], [s * .25, .517, lean + mouth], [s * .25, .517, lean - mouth])
      const pitch = Math.atan((mouth - .117 + lean * s) / .477)
      m.at([0, .04, s * .117], s > 0 ? 0 : PI, () => {
        m.panel(paper, 0, .242, 0, .5, .484)
        m.panel(red, 0, .44, .003, .5, .077)
        m.label(badge, 0, .242, .005, .363, .343, true)
        m.label(title, 0, .049, .005, .315, .074, true)
        const torn = m.night && s > 0
        m.beam(gold, [-.123, .442, .016], [-.1, .647, .013], .035)
        m.beam(gold, [-.113, .634, .013], [.105, .669, .013], .035)
        m.beam(gold, [.089, .68, .013], torn ? [.273, .569, .016] : [.123, .442, .016], .035)
      }, [1, 1 / Math.cos(pitch), 1], 0, pitch)
    }
    if (m.night) {
      m.at([-.298, .006, .107], .66, () => {
        m.panel(cream, 0, 0, 0, .215, .112)
        m.label(title, 0, .017, .004, .196, .054, true)
        m.panel(ink, 0, -.026, .004, .153, .01)
      }, 1, 0, -PI / 2)
    }
  })
  m.shadowShape(c => c.box(ink, 0, .26, 0, .5, .52, .24))
}

const belongings = [pushchair, pip, drinks, hat, camera, bag]
export default define('prop.left', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.leaflet
  const index = Math.abs(variant % belongings.length)
  // Ground the small pale objects in the eye light without a shadow pass.
  if (m.night) {
    const [x, z, w, d] = [
      [0, 0, .56, .304], [-.049, -.025, .28, .147], [-.188, 0, .376, .226],
      [0, 0, .314, .183], [-.218, 0, .249, .116], [.012, .033, .288, .154],
    ][index] as [number, number, number, number]
    m.disc(tyre, x, .002, z, w, d, 10)
    m.surface = tile.enamelRed
  }
  belongings[index]!(m)
  return instance(m.finish())
})
