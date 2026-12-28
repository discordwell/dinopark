/** What three more large animals strike the cabin with (seam.ts `claws`, kinds 3 to 5): a stegosaurus' tail with its spikes, a tyrannosaur's jaws, the whip of a diplodocus' tail. */
import { ring, tile, type Cut, type V } from '../ink.ts'

const black = '#10161a', wet = '#91afb0', bone = '#ddcca4'

// The sections wind round the bone by the right hand rule, from root to point.
function band(m: Cut, a: V[], b: V[], inks: string[]) {
  for (let i = 0; i < a.length; i++) {
    const k = (i + 1) % a.length
    m.quad(inks[i]!, a[i]!, a[k]!, b[k]!, b[i]!)
  }
}

function point(m: Cut, a: V[], end: V, inks: string[]) {
  for (let i = 0; i < inks.length; i++) m.tri(inks[i]!, a[i]!, a[(i + 1) % a.length]!, end)
}

// Keep both ends of the wet line on AB and lift only its third corner.
function gleam(m: Cut, ink: string, a: V, b: V, c: V, width: number) {
  m.tri(ink, a, b, [
    b[0] + (c[0] - b[0]) * width - .0006,
    b[1] + (c[1] - b[1]) * width + .001,
    b[2] + (c[2] - b[2]) * width + .0008,
  ])
}

const plum = '#2b1b31', wine = '#411d2c', soot = '#17131e'

// The last little leaves, alternately this side and that of the backbone.
function plate(m: Cut, x: number, y: number, z: number, size: number) {
  const edge: V[] = [[-.035, -.072, 0], [-.081, .046, 0], [-.044, .103, 0], [.014, .142, -.018], [.052, .029, 0], [.043, -.052, 0]]
  m.at([x, y, z], 0, () => {
    point(m, edge, [0, .024, -.033], [plum, wine, '#773234', wine, plum])
    point(m, edge.reverse(), [-.019, .019, .039], [plum, wine, '#a85834', '#70222b', plum])
  }, size, .52)
}

function spike(m: Cut, root: V, shoulder: V, knee: V, tip: V, r: number) {
  const dy = root[1] - tip[1], dz = tip[2] - root[2], length = Math.hypot(dy, dz)
  // Turn the far pair a little to catch the lamp on the other edge.
  const cut = ([x, y, z]: V, w: number) => ring(5, (s, c) => {
    const across = dy > 0 ? -s : .93 * s - .37 * c
    const up = dy > 0 ? c : -.93 * c - .37 * s
    return [x + w * across, y + w * up * dz / length, z + w * up * dy / length]
  })
  const base = cut(root, r * 1.19), collar = cut(shoulder, r), blade = cut(knee, r * .65)
  m.surface = tile.joint
  band(m, base, collar, [wine, plum, soot, black, '#472736'])
  m.surface = tile.tooth
  band(m, collar, blade, ['#73654e', '#4b4136', '#2a2425', '#524333', '#867565'])
  point(m, blade, tip, ['#ad997b', '#796955', '#51413d', '#856f51', '#c5ac85'])
  if (dy > 0) gleam(m, bone, tip, blade[0]!, blade[1]!, .19)
  else gleam(m, '#fff4d2', tip, blade[4]!, blade[0]!, .26)
}

// The split runs with the grain, turning over the worn lip of the rail.
function split(m: Cut) {
  m.surface = tile.enamel
  const a: V = [-.119, .046, .117], b: V = [-.016, .046, .117], c: V = [-.101, .046, .018]
  m.tri('#2a1610', a, b, c)
  m.tri('#2a1610', b, a, [-.055, -.004, .117])
  m.tri('#361a13', [-.086, -.002, .118], [.037, .002, .118], [-.057, .014, .118])
  m.tri('#371d15', [-.073, -.003, .082], [-.116, -.08, .082], [-.056, -.003, .082])
  m.tri('#452416', a, c, [-.312, .046, .076])
  m.tri('#452416', c, b, [.111, .046, .082])
  for (const [x, y, z, dx] of [[-.122, .112, .09, -.122], [-.131, .059, .071, -.123], [-.037, .084, .098, .101]] as const) {
    const base: V[] = [[x - .036, .043, z - .001], [x, .044, z + .018], [x + .035, .043, z - .018]]
    point(m, base, [x + dx, y, z + .017], ['#d49b65', '#562c17', '#ac663b'])
  }
}

/** 3: the end of a stegosaurus' tail, its four spikes. */
export function spikes(m: Cut): void {
  // The tail rolls onto its side as it comes over. Each section gives
  // the centre, the rise to the spine in XY and the breadth across it.
  const joints: [number, number, number, number, number, number][] = [
    [-.252, -.9, -.54, -.197, 0, .194],
    [-.277, -.118, -.257, -.17, .022, .173],
    [-.242, .081, -.147, -.134, .099, .157],
    [-.146, .188, -.075, -.051, .118, .131],
    [-.01, .201, -.055, -.006, .109, .114],
    [.13, .184, -.034, .016, .096, .106],
    [.283, .143, -.009, .009, .057, .066],
  ]
  const tail = joints.map(([x, y, z, dx, dy, w]) => ring(6, (s, c) => [x + c * dx, y + c * dy, z + s * w]))
  m.surface = tile.hide
  for (let j = 1; j < tail.length; j++) {
    band(m, tail[j - 1]!, tail[j]!, [j % 2 ? '#39223b' : '#231828', j % 2 ? '#241727' : soot, black, black, soot, plum])
  }
  point(m, tail[6]!, [.444, .151, .042], [plum, soot, black, black, soot, wine])
  m.surface = tile.lip
  gleam(m, wet, tail[2]![0]!, tail[2]![1]!, tail[3]![1]!, .069)
  gleam(m, wet, tail[3]![1]!, tail[4]![1]!, tail[3]![0]!, .09)
  gleam(m, wet, tail[5]![1]!, tail[6]![1]!, tail[5]![0]!, .13)
  m.surface = tile.hide
  plate(m, -.341, .077, -.207, 1.13)
  plate(m, -.261, .199, -.123, 1.11)

  spike(m, [-.14, .198, -.128], [-.129, .253, -.161], [-.099, .341, -.199], [-.026, .473, -.256], .076)
  spike(m, [.107, .204, -.074], [.147, .253, -.105], [.207, .338, -.147], [.335, .438, -.211], .063)
  spike(m, [-.189, .183, -.052], [-.168, .16, .031], [-.119, .098, .079], [-.036, -.034, .087], .074)
  spike(m, [.09, .175, -.021], [.128, .137, .069], [.191, .06, .161], [.299, -.104, .275], .062)
  split(m)
}

const mask = '#18121b', rust = '#2e1a16', umber = '#1a1214', gum = '#7e2634'

// The enamel bellies out before the tooth turns back towards the wood.
function fang(m: Cut, a: V, b: V, length: number, width: number) {
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2
  const dx = b[0] - a[0], dz = (b[2] - a[2]) * .33 + .009, scale = width / Math.hypot(dx, dz)
  const u = dx * scale, v = dz * scale
  const section = (h: number, r: number, out: number): V[] => [
    [x - v * out - .12 * u * r, y - h, z + u * out],
    [x - u * r + v * .69, y - h, z - v * r - u * .69],
    [x + u * r + v * .69, y - h, z + v * r - u * .69],
  ]
  const root = section(-.014, 1, -.02), edge = section(.43 * length, .69, .19)
  m.surface = tile.tooth
  const tip: V = [x - .019, y - length, z - .019]
  // The chipped tooth on the near side is worn down to the root.
  if (length < .08) {
    point(m, root, tip, ['#95574a', umber, '#573332'])
    return
  }
  band(m, root, edge, ['#4e3e32', '#67594c', '#514d4a'])
  point(m, edge, tip, ['#948165', '#af967d', '#b9af9d'])
  if (length > .18) gleam(m, '#fff2d7', tip, edge[0]!, edge[1]!, .41)
}

function nostrils(m: Cut) {
  // The near nostril, pulled high on the side of the muzzle.
  const rim = ring(7, (s, c) => [-.09 + .056 * s + .005 * c, .231 + .028 * c - .019 * s, .219 + .036 * s - .018 * c])
  const flare = ring(7, (s, c) => [-.065 + .09 * s + .009 * c, .224 + .061 * c - .023 * s, .174 + .044 * s - .016 * c])
  m.surface = tile.joint
  band(m, rim, flare, ['#683e2e', umber, mask, mask, black, umber, '#79472c'])
  point(m, rim.reverse(), [-.08, .223, .204], ['#09060a', '#080509', '#040609', '#040609', '#130e14', '#1c1013', black])
  m.surface = tile.lip
  gleam(m, wet, rim[0]!, rim[6]!, flare[6]!, .24)

  const far: V[] = [[.224, .246, .227], [.287, .22, .184], [.245, .187, .243], [.186, .207, .268]]
  const base: V[] = [[.209, .269, .137], [.306, .217, .097], [.238, .154, .214], [.167, .204, .231]]
  m.surface = tile.joint
  band(m, far, base, [rust, mask, black, '#261712'])
  m.quad('#060508', far[3]!, far[2]!, far[1]!, far[0]!)
}

/** 4: a tyrannosaur's jaws, shut on the edge. */
export function jaws(m: Cut): void {
  // The lower jaw stays out beyond the board. Only its back teeth rise
  // clear of it, in the notch where the two jaws come together.
  m.surface = tile.joint
  const throat: V[] = [[-.447, -.9, -.522], [-.36, -.9, -.303], [-.064, -.9, -.212], [.183, -.9, -.277], [.261, -.9, -.563]]
  const chin: V[] = [[-.435, -.119, -.309], [-.353, -.102, -.135], [-.121, -.107, -.056], [.093, -.093, -.067], [.243, -.128, -.218]]
  const jaw: V[] = [[-.388, -.047, -.327], [-.345, .046, -.149], [-.139, .056, -.039], [.079, .027, -.049], [.25, -.038, -.211]]
  for (let i = 0; i < 4; i++) {
    const k = i + 1
    m.quad(i ? black : umber, throat[i]!, throat[k]!, chin[k]!, chin[i]!)
    m.quad(i === 1 ? '#3d1821' : mask, chin[i]!, chin[k]!, jaw[k]!, jaw[i]!)
    m.tri('#32111c', jaw[i]!, jaw[k]!, [-.07, .043, -.302])
  }
  m.surface = tile.tooth
  for (let i = 0; i < 3; i++) {
    const x = -.31 + .063 * i, y = .045 + .003 * i, z = -.131 + .034 * i
    point(m, [[x, y, z], [x + .03, y, z + .006], [x - .027, y, z - .02]],
      [x - .008, .088 + i * .012, z - .012], ['#5a4b39', mask, '#a78a62'])
  }

  // Follow the horseshoe from the near cheek, round the broad nose
  // and back to the far hinge. The lip dips between the long teeth.
  const edge: V[] = [
    jaw[0]!, [-.288, .126, -.114], [-.216, .106, .044], [-.135, .077, .16],
    [-.05, .069, .215], [.044, .074, .243], [.135, .067, .247], [.217, .081, .232],
    [.288, .086, .179], [.313, .08, .081], jaw[4]!,
  ]
  const lip: V[] = [
    [-.412, .016, -.34], [-.305, .152, -.102], [-.237, .143, .052], [-.147, .127, .17],
    [-.056, .126, .228], [.04, .12, .264], [.139, .121, .268], [.222, .144, .25],
    [.303, .144, .198], [.33, .107, .072], [.268, .014, -.224],
  ]
  const cheek: V[] = [
    [-.418, .093, -.333], [-.32, .198, -.139], [-.222, .228, .055], [-.108, .217, .171],
    [-.027, .197, .221], [.052, .209, .257], [.147, .193, .267], [.223, .186, .249],
    [.298, .219, .162], [.317, .201, .049], [.246, .149, -.262],
  ]
  const bridge: V[] = [
    [-.35, .161, -.361], [-.287, .287, -.213], [-.17, .316, -.025], [-.064, .311, .108],
    [.018, .29, .175], [.078, .254, .216], [.15, .246, .214], [.205, .261, .175],
    [.246, .28, .116], [.235, .299, -.007], [.118, .276, -.279],
  ]
  const high: V = [-.119, .347, -.178], brow: V = [.049, .33, .056]
  m.surface = tile.hide
  m.tri(umber, jaw[0]!, jaw[1]!, edge[1]!)
  m.tri(black, edge[9]!, jaw[3]!, jaw[4]!)
  m.tri(mask, bridge[0]!, high, bridge[10]!)
  m.tri(umber, high, bridge[2]!, brow)
  m.tri(umber, high, brow, bridge[9]!)
  for (let i = 0; i < edge.length - 1; i++) {
    const k = i + 1
    m.tri(mask, edge[k]!, edge[i]!, [0, .026, -.184])
    m.quad(i === 0 || i === 9 ? mask : i % 3 === 0 ? '#642132' : gum, edge[i]!, edge[k]!, lip[k]!, lip[i]!)
    m.quad(i === 1 || i === 6 ? mask : '#241519', lip[i]!, lip[k]!, cheek[k]!, cheek[i]!)
    m.quad(i < 2 ? umber : i === 4 || i === 7 ? '#492516' : rust, cheek[i]!, cheek[k]!, bridge[k]!, bridge[i]!)
    m.tri(i < 2 ? mask : i < 7 ? '#3a241c' : umber, bridge[i]!, bridge[k]!, i >= 2 && i < 9 ? brow : high)
  }
  nostrils(m)
  m.surface = tile.lip
  gleam(m, wet, bridge[1]!, bridge[2]!, high, .085)
  gleam(m, '#d5b29a', cheek[4]!, cheek[5]!, bridge[5]!, .12)
  gleam(m, '#da8782', edge[2]!, edge[3]!, lip[3]!, .2)
  gleam(m, '#df8a85', edge[4]!, edge[5]!, lip[5]!, .17)
  gleam(m, wet, bridge[3]!, bridge[4]!, brow, .125)
  fang(m, edge[1]!, edge[2]!, .071, .041)
  fang(m, edge[2]!, edge[3]!, .127, .045)
  fang(m, edge[3]!, edge[4]!, .251, .053)
  fang(m, edge[4]!, edge[5]!, .152, .041)
  fang(m, edge[5]!, edge[6]!, .198, .041)
  fang(m, edge[6]!, edge[7]!, .147, .033)
  fang(m, edge[7]!, edge[8]!, .238, .047)
  fang(m, edge[8]!, edge[9]!, .129, .044)
}

// A narrow keel on the outside of the bend, with the round of the muscle
// below it. The same ridge turns down and away under the flick of the tip.
type Vertebra = [x: number, y: number, z: number, radius: number]
function section([x, y, z, r]: Vertebra, a: Vertebra, b: Vertebra) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const d = Math.hypot(dx, dy), length = Math.hypot(d, dz)
  const u = dx / d, v = dy / d, slope = dz / length
  const rim = (up: number, out: number): V =>
    [x - r * (up * v + out * slope * u), y + r * (up * u - out * slope * v), z + r * out * d / length]
  return [rim(.95, -.19), rim(.8, .53), rim(.9, 1.045), rim(.37, .91), rim(-.61, .84), rim(-.96, -.18), rim(-.11, -.97)]
}

/** 5: the end of a diplodocus' tail, laid over the edge like a whip. */
export function whip(m: Cut): void {
  const joints: Vertebra[] = [
    [-.25, -.9, -.61, .124], [-.309, -.102, -.297, .097],
    [-.335, .093, -.18, .084], [-.292, .181, -.11, .076],
    [-.216, .199, -.058, .068], [-.125, .157, .001, .059],
    [-.022, .103, .049, .053], [.079, .084, .087, .047],
    [.141, .068, .129, .044], [.17, .016, .165, .039],
    [.174, -.052, .196, .035], [.139, -.116, .218, .031],
    [.058, -.153, .211, .025], [-.043, -.17, .177, .019],
    [-.132, -.194, .15, .012], [-.217, -.247, .132, 0],
  ]
  const tail = joints.slice(0, -1).map((p, i) =>
    i === 0 ? section(p, p, [p[0], 0, p[2], 0]) : section(p, joints[i - 1]!, joints[i + 1]!))
  const blue = '#102339', deep = '#0b121e', surf = '#2c6565'
  m.surface = tile.hide
  for (let i = 1; i < tail.length; i++) {
    const dark = i % 3 === 0
    band(m, tail[i - 1]!, tail[i]!, [deep, dark ? '#204055' : surf, dark ? blue : '#1a434e',
      dark ? deep : blue, i % 3 === 1 ? '#413b32' : '#222128', black, deep])
  }
  const [x, y, z] = joints.at(-1)!
  point(m, tail.at(-1)!, [x, y, z], [deep, surf, blue, deep, black, black, deep])
  m.surface = tile.lip
  for (const i of [3, 4, 5, 7, 8, 10, 11, 13]) {
    const a = tail[i - 1]!, b = tail[i]!
    gleam(m, i < 6 ? '#64929b' : '#3b686e', a[2]!, a[3]!, b[3]!, .18)
    if (i < 9) gleam(m, wet, a[2]!, b[2]!, a[1]!, .31)
    else gleam(m, '#41687b', a[3]!, b[3]!, a[2]!, .24)
  }
}
