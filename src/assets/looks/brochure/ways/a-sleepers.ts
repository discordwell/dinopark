import { Group } from 'three'
import { Cut, PI, arc, loft, type V } from '../ink.ts'
import { clamp, part, shine, sides, strand } from './a-common.ts'
import type { WayHand } from './seam.ts'

const dark = '#281925', milk = '#ffe2ac', brown = '#68302a'
const coats = [
  ['#db7745', '#a74029', '#ffc563'],
  ['#91a28a', '#395b58', '#f5ac59'],
  ['#d99e54', '#7f4825', '#ffe19b'],
] as const

// The head turns about the ear. The mouth, brow and frill all belong to that cut.
function muzzle(m: Cut, kind: number, i: number) {
  const [skin, cap, honey] = coats[i]!, nose = kind === 3 ? .252 : kind === 0 ? .168 : .202
  loft(m, [[-.142, .016, .063, .064], [-.057, .009, .149, .14], [.064, .002, .14, .132],
    [.134, -.028, .106, .083], [nose, -.039, .081, .059]],
    (j, k) => k === 3 || k === 4 ? milk : k === 2 || k === 5 ? honey : j === 0 || k === 7 || k === 0 ? cap : skin)
  for (const s of sides) {
    m.at([s * .115, .017, .084], s * 1.036, () => {
      strand(m, dark, [-.048, -.004, .009], [0, -.018, .014], .007)
      strand(m, dark, [0, -.018, .014], [.045, .001, .008], .007)
      m.tri(honey, [-.061, .037, .006], [.038, .062, .008], [.036, .042, .011])
    })
    m.tri(brown, [.079 * s, -.025, nose + .001], [.056 * s, -.002, nose + .002], [.05 * s, -.022, nose + .003])
    m.tri(brown, [s * .078, -.063, nose + .002], [0, -.073, nose + .002], [0, -.061, nose + .002])
    m.tri(honey, [s * .029, .136, -.051], [s * .064, .065, .093], [s * .086, .097, -.034])
  }
  if (kind === 0) {
    // Five pale knobs around the rim of a still floppy shield.
    const rim = (k: number, f: number): V => {
      const [x, y] = arc(k, 14), r = f * (k % 2 ? .92 : 1)
      return [.194 * r * x, .039 + .172 * r * y, -.075 - .05 * r * y]
    }
    for (let k = -5; k < 5; k++) {
      m.tri(k % 2 ? skin : cap, [0, -.016, -.067], rim(k, .875), rim(k + 1, .875))
      m.quad(honey, rim(k, .875), rim(k + 1, .875), rim(k + 1, 1), rim(k, 1))
      if (!(k % 2)) {
        const tip = rim(k, 1.19)
        tip[2] += .016
        m.tri(milk, rim(k - .39, 1), tip, rim(k + .39, 1))
      }
    }
    for (const s of sides) m.lathe(milk, [[.091, .024, .024, .067 * s, .044], [.16, .004, .005, .075 * s, .081]], 4)
    m.lathe(milk, [[.022, .028, .028, 0, .144], [.075, .004, .004, 0, .144]], 4)
  }
  if (kind === 3) for (let k = -2; k <= 2; k++) m.tri(cap, [k * .029, .13, -.064], [k * .034, .089, .041], [k * .044, .162, -.209])
}

function tucked(m: Cut, kind: number, i: number) {
  const [skin, cap, honey] = coats[i]!
  // Tail curled round one haunch, milky belly and a dark stripe along the spine.
  loft(m, [[-.374, .036, .014, .014, -.227], [-.346, .049, .057, .042, -.068],
    [-.24, .117, .121, .1], [-.088, .169, .204, .178], [.061, .152, .174, .16], [.137, .136, .109, .101]],
    (j, k) => k === 0 || k === 7 ? cap : k === 1 || k === 6 ? skin : j > 1 ? honey : milk)
  for (const s of sides) {
    // Round haunches. The toes peek out from under the chin.
    loft(m, [[-.187, .115, .044, .065, .125 * s], [-.068, .094, .083, .107, .144 * s], [.048, .063, .041, .049, .17 * s]], skin, 4)
    loft(m, [[.023, .111, .052, .055, .115 * s], [.147, .043, .05, .043, .139 * s], [.259, .032, .044, .024, .101 * s]], honey, 4)
    for (let k = 0; k < 3; k++) {
      const x = s * (.074 + k * .024)
      m.tri(milk, [x, .041, .247], [x + .019 * s, .044, .244], [x, .014, .286 - .008 * k])
      const z = -.229 + k * .081
      m.tri(cap, [s * .082, .296, z], [s * .101, .301, z + .042], [s * .2, .196, z + .079])
    }
  }
  if (kind === 1) for (let k = 0; k < 5; k++) {
    const z = -.31 + .068 * k, y = .167 + .155 * Math.sin(.5 * k)
    const x = k % 2 ? .044 : -.044
    m.lathe((_, j) => j ? '#f28b43' : cap, [[y - .06, .016, .042, x, z], [y + .044, .021, .064, 1.6 * x, z], [y + .12, .005, .007, x, z - .03]], 4, false)
  }
  if (kind === 3) for (const s of sides) for (let k = 0; k < 7; k++)
    m.tri(k % 2 ? honey : skin, [.137 * s, .134, .061 + k * .022], [.16 * s, .064, .09 + k * .022], [.221 * s, .033, -.088 + k * .032])
}

export const heap: WayHand['heap'] = (press, kind) => {
  const root = new Group()
  const little = ([[.232, .022, -.136, 1.13], [-.022, .063, .035, .48], [-.329, .011, .142, .223]] as const).map(([x, y, z, yaw], i) => {
    const baby = new Group()
    baby.position.set(x, y, z)
    baby.rotation.y = yaw
    baby.scale.setScalar(i === 1 ? .896 : i === 2 ? .791 : .952)
    root.add(baby)
    const body = part(baby, press, [0, 0, 0], m => tucked(m, kind, i))
    const neck = part(baby, press, [0, .155, .066], m => {
      m.lathe(k => k === 0 || k === 5 ? milk : coats[i]![0], [[-.042, .112, .102], [.19, .073, .078, 0, .023], [.36, .067, .067]], 6, false)
    })
    const head = part(baby, press, [0, 0, 0], m => muzzle(m, kind, i))
    const eyes = part(head, press, [0, .018, 0], m => {
      for (const s of sides) m.at([s * .115, 0, .084], s * 1.036, () => {
        for (const [col, z, r] of [[dark, .016, .052], ['#f4a24a', .018, .043], ['#1a1117', .02, .034]] as const)
          m.at([0, 0, z], 0, () => m.disc(col, 0, 0, 0, r * .88, r, 7), 1, 0, PI / 2)
        shine(m, () => m.panel('#fff8d2', -.013, .02, .023, .016, .016))
      })
    })
    // Its mouth, for as long as it calls.
    const nose = kind === 3 ? .252 : kind === 0 ? .168 : .202, mouth = part(head, press, [0, -.052, nose - .02], m => {
      m.tri('#7c2a2a', [-.05, .016, .014], [.05, .016, .014], [0, -.052, .03])
      m.tri(milk, [-.034, -.02, .02], [.034, -.02, .02], [0, -.066, .036])
      m.tri('#d8735c', [-.02, .006, .022], [.02, .006, .022], [0, -.034, .032])
    })
    return { body, neck, head, eyes, mouth, yaw }
  })
  /** 0 to 1 and back between two moments. */
  const between = (t: number, a: number, b: number) => { const k = clamp(Math.min(t - a, b - t) / .28); return k * k * (3 - 2 * k) }
  function pose(share: number, seconds: number) {
    little.forEach(({ body, neck, head, eyes, mouth, yaw }, i) => {
      const t = clamp((share - [0, .54, .69][i]!) / [.458, .44, .31][i]!)
      const lift = t * t * (3 - 2 * t), breath = Math.sin(seconds * (2.64 + .23 * i) + i * 2.9)
      body.scale.y = 1 + .043 * breath + .076 * lift
      body.scale.x = 1 + .019 * breath
      const h = .149 + .025 * i + lift * (kind === 2 ? .535 : .279) + breath * .006
      const reach = .183 - .064 * lift, curl = (i === 2 ? .065 : -.027) * (1 - lift)
      const dy = h - .155
      neck.rotation.set(Math.atan2(reach, dy), Math.atan2(curl, reach), 0, 'YXZ')
      neck.scale.y = Math.hypot(reach, dy, curl) / .36
      head.position.set(curl, h, .066 + reach)
      head.rotation.set(.15 - .267 * lift, -.69 + lift * (PI / 2 - yaw + .69 - i * .179), (i - .78) * .21 + .12 * lift, 'YXZ')
      // 514 (playtest far-10, 2026-12-27: "the hatchlings hold quite still for seconds, a bit like toys"): awake, each in its own time looks round at the next one, opens its mouth with its chin up, and blinks.
      const own = (seconds + 1.9 * i) % (4.3 + 1.1 * i), glances = lift * between(own, .3, 1.5), calls = lift * between(own, 2.3, 3.1), nods = lift * .05 * Math.sin(seconds * (1.7 + .4 * i) + i)
      head.rotation.y += [-.75, .6, .8][i]! * glances
      head.rotation.x += nods - .3 * calls
      head.rotation.z += .16 * glances
      head.position.y += .022 * calls
      mouth.visible = calls > .05
      mouth.scale.y = .1 + .9 * calls
      eyes.visible = t > .17
      eyes.scale.y = (.02 + .98 * clamp((t - .17) * 3.9)) * (1 - .92 * between(own, 3.5, 3.72) * lift)
    })
  }
  pose(0, 0)
  return { root, pose }
}

/** 515: a nest nobody sleeps in: 0 cold, its shells broken; 1 whole and dark, and one egg has rolled out of it to the edge of the way (+Z). 1.2 across, as the heap. */
export const left: WayHand['left'] = (press, which) => {
  const root = new Group()
  part(root, press, [0, 0, 0], m => {
    const cold = '#8b8f86', shade = '#565c5a', straw = ['#6e6548', '#5a5440', '#837650'] as const
    // The straw pressed down where they lay.
    for (let k = 0; k < 34; k++) {
      const [x, z] = arc(k, 34), r = .34 + .19 * ((k * 7) % 5) / 5, y = .02 + .05 * ((k * 3) % 4) / 4
      strand(m, straw[k % 3]!, [x * r, y, z * r * .8], [x * (r + .16) - z * .13, y + .03 * (k % 3), z * (r + .16) * .8 + x * .13], .012)
    }
    /** A cup of shell, its edge in teeth, on its side or standing. */
    const cup = (x: number, z: number, turn: number, lean: number, size: number) => m.at([x, .06 * size + .02, z], turn, () => {
      for (let k = 0; k < 8; k++) {
        const at = (j: number, i: number): V => { const [c, s] = arc(i, 8), r = [.03, .098, .118][j]! * size; return [c * r, [-.105, -.03, .035 + (i % 2 ? .034 : 0)][j]! * size, s * r] }
        for (let j = 0; j < 2; j++) m.quad(j === 0 ? shade : k % 3 ? cold : '#a3a596', at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k))
      }
    }, 1, lean)
    if (which === 0) {
      cup(-.16, .05, .4, 0, 1); cup(.2, -.1, 2.1, 1.15, 1.05); cup(.04, .27, 4, 2.5, .8)
      for (let k = 0; k < 11; k++) { const [x, z] = arc(k * 3, 11), r = .14 + .045 * k; m.tri(k % 2 ? cold : shade, [x * r, .035, z * r], [x * r + .05, .03, z * r + .02], [x * r + .01, .055, z * r + .05]) }
    } else {
      const egg = (x: number, z: number, turn: number, lit: boolean) => m.at([x, .1, z], turn, () =>
        m.lathe((i, j) => (lit ? j > 1 ? '#e9d3a2' : '#b28d5c' : (i + j) % 4 ? cold : shade), [[-.145, .03, .03], [-.09, .086, .086], [0, .105, .105], [.09, .08, .08], [.145, .026, .026]], 8), 1, 1.45)
      egg(-.12, -.06, .7, false); egg(.13, .02, 2.2, false)
      // This one by the lamp of the way, where he crawls.
      egg(.1, .62, 1.1, true)
      for (let k = 0; k < 6; k++) strand(m, straw[k % 3]!, [.02 + .03 * k, .012, .3 + .05 * k], [.09 + .02 * k, .012, .42 + .03 * k], .01)
    }
  })
  return { root, pose() {} }
}

// The aviary bird seen upside down. The white cheek and the pale band on
// the crest are inside the folds until it uncoils its neck.
const coal = '#1b1726', sail = '#3e454c', bib = '#bbba9d', bill = '#ce8734'

function skull(m: Cut) {
  loft(m, [[-.536, .193, .007, .011], [-.392, .156, .04, .044], [-.342, .147, .047, .067],
    [-.096, .051, .084, .092], [.044, .009, .159, .142], [.161, 0, .128, .121], [.216, -.012, .089, .065]],
    (j, k) => j === 0 ? coal : j === 1 ? bib : j < 3 ? '#784033' : k > 1 && k < 6 ? bib : sail)
  loft(m, [[.124, .02, .104, .08], [.295, .014, .085, .059], [.698, .018, .033, .033], [.871, .031, .002, .004]],
    (j, k) => k >= 2 && k <= 5 ? coal : j === 2 ? '#f7bd55' : bill, 6)
  for (const s of sides) m.at([.139 * s, .027, .093], 1.32 * s, () => {
    m.tri(coal, [-s * .079, -.047, .008], [s * .216, .068, -.082], [-s * .052, .069, .013])
    m.at([0, 0, .011], 0, () => m.disc(coal, 0, 0, 0, .066, .062, 8), 1, 0, PI / 2)
    strand(m, '#6e5b4f', [-.047, .019, .014], [.045, .005, .014], .006)
  })
}

function shroud(m: Cut, s: number) {
  // The ridge runs from the wrist to the end of a folded finger. A short
  // return round the chest closes the bag against a look from the other side.
  const rows = [[.177, .719, .094], [.402, .393, .224], [.437, .137, .289], [.344, -.371, .284], [.218, -.689, .192], [.087, -.828, .079]] as const
  const section = (i: number, k: number): V => {
    const [w, h, d] = rows[i]!
    const a = PI * k / 6
    return [s * (w * Math.sin(a) - .027), h + .067 * Math.sin(a * 2) * s, d * Math.cos(a) + .012 * s - .038]
  }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 6; k++) {
    const a = section(i, k), b = section(i + 1, k), c = section(i + 1, k + 1), d = section(i, k + 1)
    m.tri(i === 0 && k === 2 ? '#97836a' : k === 1 || k === 5 ? '#575250' : i === 4 ? '#292c36' : sail, a, b, c)
    m.tri(k === 3 ? '#262632' : k === 2 ? '#515258' : '#343642', a, c, d)
  }
  for (let k = 0; k < 6; k++) {
    m.tri(coal, section(0, k), section(0, k + 1), [0, .754, -.016])
    m.tri(coal, section(5, k), section(5, k + 1), [0, -.827, -.07])
  }
  for (let i = 0; i < 5; i++) m.beam(i === 0 ? '#63564e' : '#695f53', section(i, 2), section(i + 1, 2), .036)
  for (let i = 0; i < 4; i++) {
    const a = section(i, 4), b = section(i + 1, 4)
    m.beam(i === 1 ? '#625756' : '#34303d', a, b, .029)
  }
}

export const sleeper: WayHand['sleeper'] = press => {
  const root = new Group()
  part(root, press, [0, 0, 0], m => {
    for (const s of sides) {
      m.beam('#504039', [.054, 0, .156 * s], [0, -.308, .102 * s], .062)
      for (let k = 0; k < 3; k++) m.tri('#997145', [.024, -.092, s * (.109 + k * .04)], [.139, .048, s * (.141 + k * .04)], [.019, .019, s * (.162 + k * .04)])
    }
    m.lathe((k, j) => j === 1 && (k === 0 || k === 7) ? '#898575' : '#323237', [[-1.288, .111, .125], [-1.088, .235, .181],
      [-.756, .267, .182], [-.425, .164, .144], [-.218, .097, .092]], 8)
  })
  const neck = part(root, press, [0, -1.103, 0], m => {
    loft(m, [[-.079, .039, .101, .106], [.101, -.173, .099, .123], [.324, -.355, .094, .091]], '#868171', 6)
  })
  const head = part(root, press, [0, -1.5, 0], skull)
  const eye = part(head, press, [0, .027, 0], m => {
    for (const s of sides) m.at([.139 * s, 0, .093], 1.32 * s, () => {
      shine(m, () => m.at([0, 0, .019], 0, () => m.disc('#ffab36', 0, 0, 0, .047, .033, 8), 1, 0, PI / 2))
      m.panel(coal, 0, 0, .022, .018, .053)
      shine(m, () => m.panel(milk, .012, .013, .024, .012, .009))
    })
  })
  const jaw = part(head, press, [0, -.029, .133], m => {
    loft(m, [[-.061, -.013, .085, .042], [.109, -.027, .079, .031], [.498, -.018, .041, .019], [.727, .037, .003, .002]],
      (_, k) => k > 1 && k < 4 ? '#ae5129' : '#662629', 5)
  })
  const wings = sides.map(s => part(root, press, [0, -.843, 0], m => shroud(m, s)))
  function pose(share: number, seconds: number) {
    const t = clamp(share * 2), open = clamp(share * 2 - 1), breath = .011 * Math.sin(seconds * 1.76)
    const yaw = -1.53 + 1.68 * t + open * .122
    neck.rotation.y = yaw
    neck.scale.z = .16 + .84 * t + .45 * open
    head.position.set((.382 + .133 * open) * Math.sin(yaw) * t, -1.5 + .117 * (1 - t) + breath, (.382 + .133 * open) * Math.cos(yaw) * t)
    head.rotation.set(-1.164 + 1.209 * t + .039 * open, yaw, PI + .175 * t, 'YXZ')
    eye.visible = t > .55
    eye.scale.y = clamp((t - .55) * 3.44)
    jaw.rotation.x = .478 * open
    wings.forEach((wing, i) => {
      const s = sides[i]!
      wing.position.x = s * (.017 + .063 * t + .714 * open + breath)
      wing.position.y = -.843 + .079 * open
      wing.rotation.set(.021, -s * .27 * t + (.8 + s * .21) * open, s * (.096 * t + 1.094 * open), 'YXZ')
      wing.scale.z = 1 + breath
    })
  }
  pose(0, 0)
  return { root, pose }
}
