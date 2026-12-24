import { HALL_WORK, LARDER } from '../../../../core/data/halls.ts'
import { Cut, PI, arc, tile } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { bench, clamp, control, flat, grip, lamp, lit, part, sides, type Room } from './a-common.ts'

const ice = '#e3eee5', grout = '#7f918d', band = '#397370', voidInk = '#0d191b', stain = '#5f3c36', canvas = '#fff1d2'

function tube(m: Cut, x: number, z: number, weak = false) {
  for (const s of sides) m.box(K.iron, x, 4.62, z + s * 1.11, .041, .76, .043)
  m.box(K.iron, x, 4.23, z, .39, .15, 2.78)
  m.box(ice, x, 4.165, z, .42, .04, 2.66)
  for (const s of sides) {
    m.box(K.steel, x, 4.09, z + s * 1.26, .35, .2, .132)
    const glass = () => m.box(weak ? '#749793' : '#e1ffff', x + s * .109, 4.11, z, .072, .093, 2.45)
    if (weak && s < 0) glass()
    else lit(m, glass)
  }
}

function wall(m: Cut) {
  m.panel(ice, 0, 2.5, 0, 4, 5)
  for (let i = 1; i < 10; i++) m.panel(grout, 0, i * .5, .003, 4, .018)
  for (let i = 0; i < 8; i++) m.panel(grout, -1.99 + i * .5, 2.5, .004, .02, 5)
  for (const y of [.38, 2.62]) m.panel(band, 0, y, .007, 4, .196)
  m.box(K.iron, 0, .12, .062, 4, .24, .124)
  m.box(K.steel, 0, 1.22, .07, 4, .13, .083)
  m.box(K.iron, 0, 3.84, .095, 4, .21, .17)
  for (const x of [-1.7, 1.7]) {
    m.box(K.iron, x, 1.22, .07, .13, .18, .14)
    for (const t of sides) streak(m, x + t * .055, 1.13, .024, .044, t === 1 ? .27 : .59, '#938268')
  }
}

function rail(m: Cut, x: number) {
  // A slot all the way up, with daylight leaking under the shutter.
  for (const s of sides) {
    m.box(K.iron, x + s * .79, 4.82, -2.4, .216, .36, 15.62)
    m.box(grout, x + s * .79, 6.5, -2.4, .119, 3, 15.66)
    m.box(K.steel, x + s * .79, 4.607, -2.4, .26, .08, 15.61)
    m.box(K.iron, x, 6.5, -2.4 + s * 7.74, 1.61, 3, .13)
    for (let i = 0; i < 10; i++) {
      const z = -9.55 + i * 1.56
      m.box(K.ochre, x + s * .79, 4.83, z, .236, .38, .185)
    }
  }
  flat(m, voidInk, x, 8, -2.4, 1.63, 15.61)
  lit(m, () => flat(m, '#658894', x + .48, 7.98, -2.4, .32, 15.51))
  m.box(K.iron, x, 6.75, -2.4, .21, .33, 15.54)
  for (const z of LARDER.zs) {
    m.box(K.iron, x, 6.54, z, .38, .43, .41)
    m.box(K.ochre, x, 6.338, z, .39, .089, .43)
  }
}

function shell(m: Cut) {
  flat(m, '#929c99', 0, 0, 0, 15, 26)
  for (let i = -14; i <= 14; i++) flat(m, grout, .5 * i, .003, 0, .021, 26)
  for (let i = -25; i <= 25; i++) flat(m, grout, 0, .003, .5 * i, 15, .021)
  flat(m, grout, 0, 5, -11.6, 15, 2.8)
  flat(m, grout, 0, 5, 9.2, 15, 7.6)
  flat(m, ice, 0, 5, -2.4, 3.48, 15.6)
  for (const s of sides) {
    flat(m, grout, s * 5.38, 5, -2.4, 4.24, 15.6)
    rail(m, s * 2.5)
    for (const z of [-8.4, -2.4, 3.6]) tube(m, s * 4.37, z, s < 0)
    m.box(K.steel, s * 1.16, 4.91, 0, .26, .18, 26)
    m.box(K.iron, s * 1.16, 4.797, 0, .17, .065, 26)
    for (const z of LARDER.zs) {
      const x = s * 2.5
      m.surface = tile.pond
      m.disc('#5c7370', x, .006, z, .63, .93, 10, .29)
      m.surface = tile.enamel
      if ((z < 0) === (s < 0)) {
        m.disc(stain, x, .011, z, .22, .32, 9, .29)
        for (let i = 1; i < 7; i++) m.disc(stain, x - s * i * .32, .01, z + .21 * Math.sin(i), .135 - i * .013, .073, 6, .3)
      }
    }
    // Two converging lines of cable, paid out from the wheel by the siren.
    m.beam(K.ochre, [2.5 * s, 4.68, 5.4], [-3.6, 4.28, 12.58], .067)
  }
  // The trap's crosshead carries both rails, with a turning block
  // on each side. The empty hooks are up out of reach.
  const { trap } = LARDER
  m.box(K.iron, trap.x, 4.53, trap.z, 6.97, .38, .51)
  m.box(K.ochre, trap.x, 4.351, trap.z, 6.85, .08, .566)
  for (const x of LARDER.xs) {
    pipe(m, K.iron, x - .39, x + .39, 4.43, trap.z, .356, 10)
    pipe(m, K.ochre, x - .43, x + .43, 4.43, trap.z, .179)
    for (const s of sides) m.box(K.steel, x + .35 * s, 4.65, trap.z, .087, .69, .65)
  }
  tube(m, 0, 10.1)
  flat(m, voidInk, 0, .006, -.72, .466, 21)
  for (let i = 0; i < 105; i++) flat(m, K.steel, 0, .009, -11.1 + i * .2, .46, .093)
  for (const s of sides) flat(m, ice, .25 * s, .011, -.72, .053, 21)
  // A weighing platform at the foot of the two lines. Empty straps pooled on it.
  m.box(K.iron, 0, .138, -11.2, 2.19, .276, 1.18)
  m.box(K.bright, 0, .294, -11.2, 2.18, .044, 1.19)
  for (const s of sides) {
    m.box(K.steel, s * .94, .76, -11.6, .12, 1.52, .12)
    m.box(band, s * .94, 1.32, -11.6, .145, .14, .149)
  }
  pipe(m, K.steel, -1, 1, 1.56, -11.6, .08)
  m.at([0, .319, -11.17], .28, () => {
    for (const s of sides) flat(m, stain, 0, .005, s * .21, 1.57, .105)
    flat(m, stain, .724, .005, 0, .114, .42)
    flat(m, K.iron, -.71, .007, .21, .23, .15)
  })
  // Fan in the wash wall.
  m.at([4.34, 2.69, 12.9], 0, () => {
    m.box(K.steel, 0, 0, 0, 3, 2.91, .196)
    m.at([0, 0, -.142], 0, () => m.disc(voidInk, 0, 0, 0, 1.32, 1.32, 18), 1, 0, -PI / 2)
    for (let i = 0; i < 6; i++) m.at([0, 0, -.153], 0, () => m.quad(grout, [0, 0, 0], [-.25, .91, 0], [.19, 1.19, 0], [.52, .88, 0]), 1, PI * i / 3)
    for (let i = -6; i <= 6; i++) m.box(K.iron, 0, .2 * i, -.176, 2.87, .062, .039)
  })
}
// The bindings follow the shape underneath, with two rope-tight waists.
// One or two loose extremities keep them from looking like sacks of meal.
function shroud(m: Cut, i: number) {
  const t = i % 2 ? 1 : -1, h = .52 + (i * 7 % 5) * .135, w = i % 3 === 1 ? .328 : .402
  const sheet = '#b5c2bc', seam = '#98a99e'
  m.box(K.iron, 0, 4.9, 0, .046, 3.11, .046)
  m.box(K.ochre, 0, 3.53, 0, .16, .212, .149)
  m.at([0, 3.32, 0], 0, () => m.lathe(K.steel, [[-.031, .143, .143], [.031, .143, .143], [.031, .088, .088], [-.031, .088, .088]], 8, false), 1, 0, PI / 2)
  m.lathe((k, j) => j === 3 || j === 7 ? '#867058' : j === 0 ? '#8a8371' : k === 2 || k === 6 ? sheet : j === 4 && k % 3 === 1 ? '#ddd7bf' : canvas,
    [[h, .091, .126, -t * .17, 0], [h + .18, .182, .208, -t * .19, -.044],
     [h + .42, .284, .301, -t * .121, 0], [h + .64, w * .82, .287, -t * .044, 0], [h + .714, w * .82, .29, -t * .044, 0],
     [h + .95, w, .386, i % 3 === 1 ? .084 * t : 0, .025], [2.28, w * (i % 3 ? .805 : 1.06), .337, .015 * t, .056], [2.51, .224, .188, .082 * t, .062],
     [2.586, .22, .193, .071 * t, .06], [2.89, .242, .223, .039 * t, 0], [3.22, .069, .087]], 8)
  for (const s of sides) {
    const x = s * w * .944
    m.tri(seam, [x, h + .88, .141], [x, 2.21, .12], [s * .176, 2.75, -.11])
    m.tri(ice, [s * .247, 2.041, -.146], [s * .3, 2.23, -.141], [s * .168, 2.62, .032])
    m.beam(grout, [s * .149, 2.87, .081], [s * .024, 3.34, .027], .063)
  }
  // A rectangular tag tied under the knot.
  m.beam(K.iron, [-.015, 2.577, .248], [-.015, 2.39, .421], .023)
  m.at([-.015, 2.31, .42], 0, () => {
    m.box('#dca446', 0, 0, 0, .174, .27, .02)
    m.panel(K.soot, 0, .086, .014, .037, .046)
    m.panel(K.rust, 0, -.056, .017, .134, .028)
  }, 1, .18)
  if (i % 3 === 0) {
    m.lathe((_, j) => j === 0 ? voidInk : '#645b42', [[h - .46, .015, .02, t * .19, .259], [h - .32, .054, .048, t * .014, .25], [h - .04, .09, .095, -t * .14, .07], [h + .13, .111, .1, -t * .18, 0]], 7)
  } else if (i % 3 === 2) {
    m.beam('#75624c', [.09, h + .82, .14], [.28, h + .41, .19], .149)
    for (let j = -1; j <= 1; j++) m.lathe((_, k) => k ? K.shade : K.soot, [[h + .13, .014, .014, .244 + j * .071, .24], [h + .25, .032, .037, .31 + j * .079, .25], [h + .45, .045, .049, .269 + j * .046, .19]], 5)
  }
}

function piece(m: Cut, own: number) {
  if (own === 0) {
    // Almost everything on the knife board has been put back.
    bench(m, 0, 2.9, .92)
    m.box(band, 0, 1.71, .191, 2.41, 1.18, .071)
    m.box(K.iron, 0, 1.98, .26, 2.13, .067, .07)
    for (let i = -3; i <= 3; i++) {
      const x = i * .31, h = i % 2 ? .31 : .47
      m.box(voidInk, x, 1.541, .232, .172, .71, .011)
      if (i === 1) continue
      m.box(tarHandle, x, 1.94, .347, .086, .32, .075)
      m.quad(ice, [x - .076, 1.81 - h, .357], [x + .095, 1.78 - h * .71, .357], [x + .067, 1.81, .357], [x - .076, 1.81, .357])
      m.box(K.bright, x, 1.81, .35, .18, .044, .091)
    }
    m.box('#ad8861', 0, .948, .548, 1.71, .096, .63)
    m.box(K.iron, 0, 2.49, .339, 2.7, .106, .64)
    lit(m, () => m.box('#ccedee', 0, 2.418, .45, 2.23, .051, .21))
    m.box(ice, 1.14, 1.03, .53, .39, .24, .5)
    m.box(K.rust, 1.14, 1.12, .53, .4, .046, .51)
  } else if (own === 1) {
    // A stack of the same cloth. A folded corner trailing to the floor.
    bench(m, 0, 2.97, 1.088)
    for (let j = -1; j <= 1; j++) for (let i = 0; i < 7 - j * 2; i++) {
      m.box(i % 2 ? sheetInk : canvas, j * .89 + .04 * Math.sin(i + j), .96 + i * .125, .53, .79, .114, .804)
      m.box(grout, j * .89, .96 + i * .125, .939, .096, .114, .017)
    }
    m.quad(ice, [-.38, .08, 1.07], [.23, .24, 1.068], [.319, 1.54, .968], [-.272, 1.51, .97])
    m.quad(sheetInk, [.23, .24, 1.068], [.41, .27, 1.031], [.36, 1.48, .94], [.319, 1.54, .968])
  } else if (own === 2) {
    // Sink with two taps and a hose coiled underneath.
    m.box(ice, 0, .93, .4, 2.51, .13, .78)
    m.box(K.steel, 0, .772, .43, 1.67, .26, .68)
    m.box(band, 0, 1, .456, 1.48, .023, .483)
    for (const s of sides) {
      m.post(K.steel, s * .48, 1.27, .252, .061, .51)
      m.box(K.bright, s * .48, 1.48, .417, .12, .116, .38)
      m.box(K.steel, s * .48, 1.416, .578, .12, .176, .097)
      m.box(s > 0 ? K.mint : K.ochre, s * .48, 1.59, .242, .298, .062, .055)
      m.box(K.iron, s * 1.13, .448, .45, .085, .896, .1)
    }
    m.post(K.iron, 0, .38, .37, .09, .76)
    for (let j = 0; j < 3; j++) m.at([.72, .387, .51 + .09 * j], 0, () => m.lathe(K.green, [[-.041, .354, .354], [.041, .354, .354], [.041, .276, .276], [-.041, .276, .276]], 12, false), 1, 0, PI / 2)
  } else {
    m.box(K.iron, 0, 2.35, .17, 3.32, .13, .34)
    for (const x of [-1.13, 0, 1.13]) {
      for (const s of sides) m.beam(ice, [x + s * .347, 1.69, .29], [x, 2.4, .318], .046)
      m.quad(x ? canvas : grout, [x - .43, .4, .38], [x + .421, .32, .39], [x + .32, 1.79, .337], [x - .32, 1.79, .337])
      m.panel(K.steel, x, 1.24, .37, .72, .087)
      if (x < 0) for (let k = 0; k < 6; k++) streak(m, x - .27 + k * .059, 1.17, .393, .068, .16 + .31 * Math.sin(k) ** 2, stain)
    }
  }
}
const tarHandle = '#633a26', sheetInk = '#a7b7af'

export const safari: Room = {
  shell, wall, piece,
  lamps(seconds) {
    const fail = seconds % 5.73
    const lamps = [lamp(0, 4.15, 10.1, 'tube', 1.8)]
    for (const s of sides) for (const z of [-8.4, -2.4, 3.6]) {
      if ((s < 0) !== (z === -2.4)) continue
      if (z === -2.4 && (fail < .24 || fail > .52 && fail < 1.01 || fail > 3.02 && fail < 3.19)) continue
      lamps.push(lamp(s * 2.86, 4.02, z, 'tube', 1.85))
    }
    return lamps
  },
  local: own => own === 0 ? [lamp(0, 2.36, .64, 'ember', 1.5)] : [],
  work(p) {
    const root = control('safari')
    part(root, p, [0, 0, 0], m => {
      m.box(K.iron, 0, 1.85, -.087, .694, 3.7, .517)
      m.box('#314a47', 0, 1.81, .163, .652, 3.37, .143)
      for (const s of sides) {
        m.box(K.ochre, s * .299, 2.43, .236, .067, 3.71, .129)
        m.box(K.steel, s * .315, 3.6, .193, .057, 2.71, .055)
        m.box(K.iron, s * .237, 1.21, .26, .13, 1.12, .106)
        for (let i = 0; i < 9; i++) m.box(i % 2 ? K.steel : grout, s * .237, .723 + i * .115, .32, i % 2 ? .114 : .049, .089, .054)
        m.beam(ice, [s * .149, 1.428, .315], [0, 1.61, .315], .058, .03)
      }
      m.box(K.iron, 0, 4.43, .20, 1.78, .32, .21)
      m.box(K.ochre, 0, 4.45, .34, 1.47, .13, .14)
      m.box(ice, 0, .62, .242, .644, .066, .047)
      m.box(voidInk, 0, 1.31, .261, .279, 1.13, .08)
    })
    const wheel = part(root, p, [0, 2.405, .31], m => {
      m.at([0, 0, 0], 0, () => {
        m.lathe(K.ochre, [[-.088, .66, .66], [.088, .66, .66], [.088, .541, .541], [-.088, .541, .541]], 16, false)
        m.post(K.iron, 0, 0, 0, .174, .25)
        for (let i = 0; i < 6; i++) {
          const [x, z] = arc(i, 6)
          m.beam(i % 2 ? K.bone : K.steel, [0, 0, 0], [x * .592, 0, z * .592], .114)
        }
      }, .665, 0, PI / 2)
    })
    const handle = part(root, p, [0, 1.35, .5], m => {
      for (const s of sides) {
        m.box(K.ochre, s * .237, 0, -.095, .185, .29, .201)
        m.box(K.soot, s * .237, 0, .014, .092, .137, .04)
      }
      grip(m, 0, 0, .233)
    })
    const loads = LARDER.xs.flatMap((x, j) => [0, 1].map(k => part(root, p, [-3.6 - x, 0, 0], m => {
      for (let i = k * 3; i < k * 3 + 3; i++) {
        m.at([0, 0, 12.3 - LARDER.zs[i]!], 0, () => shroud(m, i + j * 6))
      }
    })))
    return { root, pose(share, since) {
      const t = clamp((since ?? 0) / HALL_WORK.runs.hoist)
      handle.position.y = 1.35 + .313 * share
      wheel.rotation.z = t * PI * 9
      loads.forEach((load, i) => {
        const lift = clamp((t - Math.floor(i / 2) * .5 - (1 - i % 2) * .182) / .318)
        load.position.y = 5.11 * lift
        load.visible = lift < 1
      })
    } }
  },
  light: () => [lamp(-4.43, 2.98, 10.7, 'sky', 1.6)],
}
