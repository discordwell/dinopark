import { Group } from 'three'
import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { ceiling, flat, lamp, landing, part, shine, sides, strand, type Passage } from './a-common.ts'

const tar = '#38271f', oak = '#926339', hide = '#8f4827', russet = '#b96936', brass = '#ffcc55'
const stock = ['#714b32', '#825834', '#9f6f43', '#805435', '#976039']

function wall(m: Cut, w: number, kind: number) {
  const n = Math.round(w / .36), dx = w / n
  for (let i = 0; i < n; i++) {
    const x = -.5 * w + i * dx
    m.panel(tar, x + .009, 1.1, 0, .018, 2.2)
    m.panel(stock[(3 * i + kind) % 5]!, x + dx / 2 + .009, 1.1, 0, dx - .018, 2.2)
    m.tri(tar, [x + .017, 0, .001], [x + .055, 0, .001], [x + .065, .36 + .19 * Math.cos(i), .001])
  }
  if (w < 1) return
  for (let i = 0; i < n; i++) {
    const x = -.5 * w + (i + .34) * dx
    const y = .53 + .51 * (1 + Math.sin(i * 51 + kind))
    m.tri('#603622', [x, y - .43, .003], [x + .034, y, .003], [x + .021, y + .44, .003])
    m.tri('#b07a46', [x + .074, y - .42, .003], [x + .047, y, .003], [x + .081, y + .267, .003])
    if (i % 4 === 2) m.at([x + .046, y, .005], 0, () => m.disc('#442a1f', 0, 0, 0, .041, .065, 6), 1, 0, PI / 2)
  }
  for (const y of [.28, 1.88]) m.box('#63412a', 0, y, .047, w - .009, .156, .09)
  m.beam(oak, [-w * .453, .28, .057], [w * .394, 1.91, .057], .143, .101)
}

function bent(m: Cut, x: number) {
  for (const s of sides) {
    m.box('#593821', x, 1.1, s * 1.465, .223, 2.214, .219)
    m.box(K.iron, x, 1.91, s * 1.465, .25, .2, .24)
    m.box(oak, x, 2.103, s * 1.454, .48, .196, .258)
    for (const t of sides) {
      m.beam('#744327', [x, 1.396, s * 1.465], [x + .68 * t, 2.164, s * 1.464], .161, .15)
      m.box(K.lagging, x + .124 * t, 1.908, s * 1.465, .022, .052, .052)
    }
  }
}

function floor(m: Cut, w: number, d: number, kind: number) {
  const rand = random(571 + kind)
  flat(m, '#775c41', 0, 0, 0, w, d)
  for (const s of sides) {
    const z = s * d / 2
    m.wash(tar, '#775c41', [-w / 2, .002, z], [w / 2, .002, z], [w / 2, .002, .77 * z], [-w / 2, .002, .77 * z])
    for (let i = 0; i < 36; i++) {
      const x = rand() * (w - .4) - w / 2 + .2, a = .12 + .76 * rand(), h = .009 + rand() * .004
      m.tri(i % 3 ? '#d4a458' : '#51341e', [x, h, z * a], [x + .037, h, z * a], [x + .37 * rand() - .18, h, z * a + .21 * rand() - .08])
    }
  }
}

// The planks run across the way. Leave air all the way through the slots.
function roof(m: Cut, width: number, kind: number) {
  const hole = kind === 3, sunny = hole || kind === 1
  const rand = random(8 + kind), n = Math.round(width / .4) + 1
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * .4
    const end = i === 0 || i === n - 1
    const a = x - (i === 0 ? 0 : hole && x === .8 ? .2 : .183)
    const b = x + (i === n - 1 ? 0 : hole && x === -.8 ? .2 : .183)
    const col = stock[(i * 3 + kind) % 5]!, mid = (a + b) / 2
    if (hole && Math.abs(x) < .6) {
      for (const s of sides) {
        m.box(col, mid, 2.265, 1.416 * s, b - a, .13, .368)
        for (let j = 0; j < 6; j++) {
          const u = a + (b - a) * j / 6
          m.tri(j % 2 ? oak : K.ochre, [u, 2.202, s * 1.233], [u + .057, 2.202, s * 1.233], [u, 2.19, s * (1.16 - .205 * rand())])
        }
      }
    } else {
      flat(m, col, mid, 2.2, 0, b - a, 3.2)
      flat(m, tar, mid, 2.33, 0, b - a, 3.2)
      for (const u of [a, b]) if (Math.abs(u) < width / 2)
        m.wash(tar, sunny ? brass : oak, [u, 2.2, -1.6], [u, 2.2, 1.6], [u, 2.33, 1.6], [u, 2.33, -1.6])
      if (sunny && !end) {
        const u = a + .12, l = .97 - Math.abs(mid) * .305
        shine(m, () => {
          if (!hole) m.wash('#885022', '#d69b49', [u - .11, .004, -1.3], [u - .11 + .056 * l, .004, -1.3], [u + .08 + .081 * l, .004, .98 + l * .29], [u + .08, .004, .98 + l * .29])
          flat(m, '#eeae55', a + .008, 2.198, -.14, .016, 2.14)
        })
      }
    }
  }
  if (hole) {
    // A blade of light across chaff, a ragged fringe against the air.
    shine(m, () => {
      m.wash('#9e632b', '#de9d48', [-.59, .005, -1.27], [.56, .005, -1.22], [.82, .005, 1.22], [-.37, .005, 1.13])
      for (const s of sides) flat(m, K.amber, .613 * s, 2.196, 0, .026, 2.43)
    })
  }
  for (let i = 0; i < (hole ? 94 : 23); i++) {
    const s = i % 2 ? 1 : -1, x = hole ? .609 * s : .2 + .4 * (kind - 2)
    const z = (rand() - .5) * 2.7, drop = .05 + rand() ** 2 * (hole ? .65 : .26)
    if (hole && i % 3) shine(m, () => m.tri(i % 4 ? '#ea9931' : '#ffe694', [x, 2.31, z], [x + s * .024, 2.27, z + .041], [x - s * .19 * rand(), 2.2 - drop, z + .12 * rand()]))
    else m.tri(i % 4 ? '#e7b952' : '#ffe694', [x - .015, 2.32, z], [x + .037, 2.25, z + .035], [x - s * .16 * rand(), 2.18 - drop, z + .18 * rand() - .09])
  }
  if (sunny) for (let i = 0; i < 46; i++) {
    const x = (rand() - .5) * 1.77, y = .16 + rand() * 1.94, z = rand() * 2.42 - 1.21
    m.tri(K.glow, [x, y, z], [x + .006, y + .012, z + .01], [x - .006, y + .013, z + .006])
  }
}

function trough(m: Cut, kind: number) {
  // Grain between a high wall and a worn, splayed lip.
  const run = (col: string, y: number, z: number, h: number, d: number) =>
    m.quad(col, [-2, y, z], [2, y, z], [2, h, d], [-2, h, d])
  run(tar, .225, -1.58, .225, -1.346)
  run(oak, .225, -1.346, .594, -1.258)
  run('#c69259', .594, -1.258, .601, -1.311)
  run('#50321e', .601, -1.311, .44, -1.36)
  run('#cd9032', .46, -1.344, .457, -1.6)
  const rand = random(kind + 841)
  for (let i = 0; i < 42; i++) {
    const x = rand() * 3.9 - 1.96, z = rand() * .192 - 1.572
    m.tri(i % 2 ? brass : '#f6d487', [x, .462, z], [x + .04, .462, z], [x + .018, .482, z + .029])
  }
  if (kind === 1) {
    m.lathe((_, j) => [K.iron, K.green, K.ochre, K.green][j]!, [[1, .134, .147, 0, -1.44], [1.094, .137, .15, 0, -1.44], [1.51, .137, .15, .18, -1.44], [1.59, .169, .16, .2, -1.44], [2.21, .168, .16, .2, -1.44]], 8, false)
    m.disc(tar, 0, 1.008, -1.44, .13, .14, 8)
    m.lathe((i) => i % 3 ? '#f2aa39' : '#da9139', [[.46, .75, .14, 0, -1.43], [.59, .515, .15, 0, -1.43], [.831, .087, .061, 0, -1.43]], 10)
    m.disc('#bb8534', 0, .006, -1.05, .53, .43, 9, .3)
  }
}

function bay(m: Cut, kind: number) {
  floor(m, 4, 3.2, kind)
  for (const s of sides) m.at([0, 0, -1.6 * s], s < 0 ? PI : 0, () => wall(m, 4, kind))
  bent(m, kind === 1 ? -1.18 : 1.18)
  roof(m, 4, kind)
  trough(m, kind)
  if (kind === 0) {
    // A halter left on a peg.
    m.at([-.55, 1.48, 1.394], PI, () => {
      m.box(oak, 0, 0, -.083, .076, .09, .242)
      for (const s of sides) {
        m.beam(hide, [0, .055, 0], [s * .193, -.42, 0], .057)
        m.beam(hide, [s * .193, -.42, 0], [s * .109, -.846, .017], .054)
        m.box(K.ochre, s * .171, -.384, .012, .086, .097, .069)
      }
      m.beam(K.steel, [-.117, -.85, .02], [.117, -.85, .02], .046)
    })
  } else if (kind === 2) {
    // The chute-side kickboard has been raked down to pale heartwood.
    for (let i = 0; i < 4; i++) {
      const x = -.46 + i * .119
      m.tri(tar, [x, 1.57, 1.589], [x + .074, 1.59, 1.589], [x + .31, .644 + i * .04, 1.589])
      m.tri('#d09d61', [x + .074, 1.59, 1.589], [x + .09, 1.591, 1.589], [x + .31, .644 + i * .04, 1.589])
    }
  }
}

function corner(m: Cut, plus: boolean) {
  floor(m, 3.2, 3.2, 2)
  roof(m, 3.2, 2)
  m.at([0, 0, plus ? -1.6 : 1.6], plus ? 0 : PI, () => wall(m, 3.2, 1))
  m.at([1.6, 0, 0], -PI / 2, () => wall(m, 3.2, 2))
  m.box(tar, 1.445, 1.1, plus ? -1.443 : 1.443, .295, 2.218, .29)
  for (let i = 0; i < 4; i++) {
    const x = 1.412, z = (plus ? 1 : -1) * (-.86 + i * .504), h = .78 + .23 * Math.sin(i * 2)
    m.lathe((k, j) => j === 2 ? K.green : k % 3 ? '#c5a572' : '#a28555', [[.003, .152, .161, x, z], [.32, .16, .251, x, z], [.46, .168, .24, x, z], [.531, .164, .229, x, z], [h, .053, .06, x, z], [h + .09, .122, .14, x, z]], 7)
    m.post(tar, x, h, z, .069, .04, .064, 6)
  }
}

function foot(m: Cut) {
  m.at([0, 0, -.6], 0, () => floor(m, 4, 4.2, 0))
  landing(m, w => wall(m, w, 2))
  ceiling(m, (w, d) => {
    const n = Math.ceil(w / .34)
    for (let i = 0; i < n; i++) {
      flat(m, stock[i % 5]!, (i + .5) * w / n - w / 2, 2.2, 0, w / n - .014, d)
      flat(m, tar, i * w / n - w / 2 + .0035, 2.2, 0, .007, d)
      flat(m, tar, (i + 1) * w / n - w / 2 - .0035, 2.2, 0, .007, d)
    }
  })
  const rand = random(232)
  for (let k = 0; k < 4; k++) m.at([0, 0, 0], k * PI / 2, () => {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * .26
      m.panel(tar, x - .124, 4.1, -.65, .012, 3.8)
      m.panel(stock[(i + k) % 5]!, x + .006, 4.1, -.65, .248, 3.8)
      m.panel('#edbd76', x - .112, 4.1, -.648, .011, 3.8)
      for (let j = 0; j < 11; j++) {
        const u = x + rand() * .21 - .1, y = rand() * 3 + 2.21, depth = j % 3 ? -.647 : -.645
        m.tri(j % 3 ? '#c78a48' : '#553622', [u, y, depth], [u + .014, y, depth], [u - .022, y + .14 + rand() * .633, depth])
      }
    }
    for (const y of [2.36, 4.118, 5.84]) for (let i = -2; i <= 2; i++) m.panel(K.iron, i * .26 + .064, y, -.646, .029, .035)
  })
  for (const s of sides) {
    m.box(oak, s * .737, 2.07, -.6, .17, .276, 4.19)
    m.box(tar, s * 1.76, 1.1, -1, .26, 2.221, .26)
    m.beam(oak, [s * 1.78, 1.33, -1], [s * .74, 2.073, -1], .154)
  }
  // Spill out of the throat onto a deep bed of oats, combed out at the toe.
  m.beam(K.green, [0, 2.24, -1.27], [0, 1.53, -1.61], .92, .427)
  m.box(K.ochre, 0, 1.58, -1.58, 1.14, .15, .65)
  m.lathe((i, j) => j ? i % 3 ? '#e3ab4e' : '#cd8836' : '#9f692f',
    [[-.004, 1.874, 1.07, 0, -1.62], [.237, 1.59, .91, 0, -1.67], [1.25, .488, .334, 0, -1.623], [1.527, .13, .116, .097, -1.648]], 14)
  for (let i = 0; i < 263; i++) {
    const a = rand() * PI * 2, f = rand(), x = Math.sin(a) * (1.585 - 1.081 * f), z = Math.cos(a) * (.91 - .56 * f) - 1.67, y = .24 + 1.024 * f
    m.tri(i % 4 ? brass : K.bone, [x, y, z], [x + .077, y, z], [x + .113, y + rand() * .132, z - .046])
  }
}

const mouth: Passage['mouth'] = press => {
  const root = new Group(), rand = random(621)
  part(root, press, [0, 0, 0], m => {
    m.box(tar, 0, .82, -1.455, 3.96, 1.64, .679)
    m.at([0, 0, -1.106], 0, () => wall(m, 3.91, 2), [1, .812, 1])
    m.box(oak, 0, 1.801, -1.233, 4, .128, .31)
    flat(m, '#0d0908', 0, .012, 0, 1.2, 1.2)
    for (let j = 0; j < 33; j++) {
      const x = rand() * 3.51 - 1.753
      m.tri('#4d2c17', [x, .625, .846], [x + .026, .625, .846], [x - .035, .5 - rand() * .41, .814])
    }
    m.box(tar, 0, .317, -.861, 3.5, .634, .513)
    m.box(oak, 0, .3, .707, 3.55, .6, .211)
    m.box('#c3864c', 0, .566, .786, 3.61, .112, .116)
    shine(m, () => m.panel('#ffac32', 0, .65, .816, 1.21, .052))
    for (const s of sides) {
      m.box('#4f331f', 1.14 * s, .3, -.028, 1.074, .583, 1.26)
      m.box(oak, .694 * s, .52, .014, .145, .533, 1.634)
      m.box(tar, s * 1.64, .666, -.051, .168, 1.344, 1.67)
      m.box(K.iron, s * 1.642, .551, -.05, .198, .186, 1.702)
      m.box('#ac762c', s * 1.155, .717, -.131, .782, .29, 1.391)
      m.beam(oak, [s * .737, .77, -.74], [s * 1.675, 1.344, .35], .096)
      m.beam(oak, [s * .736, .77, .76], [s * 1.675, 1.344, .35], .089)
      for (let i = 0; i < 121; i++) {
        const x = s * (.838 + .641 * rand()), z = rand() * 1.24 - .754
        m.tri(i % 3 ? '#d29837' : '#ecbd59', [x - .088, .747, z], [x + .107, .746, z + .09], [x + s * .167, .933 + rand() * .455, z + .12])
      }
    }
    // The rim has been worn smooth where the rope slides across it.
    for (const s of sides) {
      m.tri('#deb575', [s * .082, .623, .841], [s * .188, .623, .841], [s * .183, .623, .747])
      m.tri('#c19762', [s * .082, .621, .847], [s * .187, .621, .847], [s * .134, .514, .847])
    }
    for (let i = 0; i < 56; i++) {
      const x = rand() * 2.73 - 1.365, z = .816 + .056 * rand()
      m.tri(i % 3 ? K.ochre : K.bone, [x - .041, .008, z], [x + .02, .013, z], [x + rand() * .195, .036 + rand() * .11, .899])
    }
  })
  const lid = part(root, press, [0, .704, -.606], m => {
    for (let i = 0; i < 6; i++) {
      const z = .106 + .214 * i
      m.box(stock[(i * 3) % 5]!, 0, 0, z, 1.223, .089, .198)
      if (i < 5) shine(m, () => flat(m, '#ffc556', 0, .041, z + .107, 1.22, .016))
      for (const s of sides) {
        m.box(K.iron, .49 * s, .046, z, .046, .018, .04)
        const u = .34 * s
        m.tri('#59361d', [u, .045, z], [u + .087, .045, z + .016], [u - .415 * s, .045, z + .005])
      }
    }
    for (const s of sides) {
      m.box(tar, s * .49, -.073, .639, .129, .074, 1.274)
      m.box(K.iron, s * .49, .052, .14, .129, .019, .28)
      m.box(K.ochre, s * .49, .067, .034, .155, .052, .076)
    }
    for (let i = 0; i < 74; i++) {
      const x = rand() * 1.04 - .52, z = .04 + rand() * 1.09
      m.tri(i % 3 ? '#61381c' : '#e8b95b', [x, .048, z], [x + .052, .0485, z + .01], [x + .083, .048, z - .004])
    }
    m.box(K.iron, 0, .045, 1.217, .431, .03, .126)
  })
  const pull = part(lid, press, [0, .059, 1.217], m => {
    for (const s of sides) {
      m.post(K.ochre, .153 * s, 0, 0, .067, .07)
      m.beam('#d6a357', [.15 * s, 0, 0], [.045 * s, .185, .238], .042)
    }
    // Two strands laid round a seized eye. The upper bight is the handhold.
    const turn = (i: number, j: number): V => {
      const [x, y] = arc(i, 16), [r, z] = arc(j + i * .5, 6)
      return [(.174 + .028 * r) * x, .056 + (.131 + .028 * r) * y, .289 + z * .028]
    }
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++)
      m.quad(j % 2 ? '#ffdc88' : '#c79143', turn(i, j), turn(i + 1, j), turn(i + 1, j + 1), turn(i, j + 1))
    for (let j = -1; j <= 1; j++) m.box(j ? K.ochre : K.bone, j * .037, .183, .266, .034, .076, .095)
  })
  return { root, pose(loose, open) {
    pull.rotation.x = -.48 * loose
    lid.rotation.x = -1.615 * open - .033 * loose
  } }
}

const curtain: Passage['curtain'] = press => {
  const root = new Group()
  const strips = Array.from({ length: 10 }, (_, i) => {
    const x = (i - 4.5) * .232
    const strip = part(root, press, [x, 2.8, -.157 + .013 * (i % 2)], m => {
      const h = -2.756 + .037 * Math.sin(i * 2), col = i % 2 ? hide : '#67321f'
      m.panel(col, 0, -1.026, 0, .238, 2.052)
      m.quad(col, [-.119, -2.052, 0], [.119, -2.052, 0], [.109, h, .062], [-.091, h + .014, .062])
      m.panel(russet, .1, -1.02, .002, .011, 2.016)
      m.panel(tar, 0, -.223, .007, .179, .362)
      for (const y of [-.15, -.3, -1.98]) m.panel(brass, 0, y, .012, .04, .043)
      for (const s of sides) strand(m, K.ochre, [0, -1.779, .01], [.1 * s, -1.674, .01], .014)
    })
    return { x, strip }
  })
  return { root, pose(share) {
    for (const { x, strip } of strips) {
      strip.position.x = x + share * (1.176 * Math.sign(x) - .742 * x)
      strip.scale.x = 1 - .68 * share
      strip.rotation.x = share * (.18 + .138 * Math.cos(x * 6))
    }
  } }
}

export const feed: Passage = {
  bay, corner, foot, mouth, curtain,
  mouthLamp: lamp(0, 1.16, .75, 'ember', 1.48),
  lamps: (at, kind) => at === 'foot' ? [lamp(0, 2.15, .36, 'sodium', 1.96)]
    : at === 'bay' && (kind === 1 || kind === 3) ? [lamp(0, 2.64, -.22, kind === 3 ? 'sodium' : 'ember', kind === 3 ? 2.62 : 1.57)] : [],
}
