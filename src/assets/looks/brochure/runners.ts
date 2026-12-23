import { keeperLengths, keeperPose, drugged } from './keeper-poses.ts'
import { calling, callLengths, callPose, circlePose, retreat, waitPose } from './night-reads.ts'
import { glance, leave, turnFoot } from './night-turns.ts'
import { feint, knockdown } from './night-bodies.ts'
import { fightLengths, limp, mourn, pace, rise as standUp, struck, type PackPose } from './second-fight.ts'
import { breath as inhale, stunLengths, stunBeats, hurtSpeed } from './stun.ts'
import * as T from 'three'
import { bearing } from './bodies/bearing.ts'
import { fillLimb, fillTrunk, girthOf, legWide } from './bodies/build.ts'
import { grown, taller } from './bodies/crowns/index.ts'
import { dress } from './bodies/markings.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { proneInk } from './living.ts'
import { Cut, gold, ink, paper, PI, tau, tile, loft, type Press, type V } from './ink.ts'
import { CLAW_WAIT, LEAP_READ, LIFE, MANTLE, STANCE, TELL } from '../../../core/data/look.ts'
import { riseSeconds, isSave, resistance, struggleOf, saveBeats, packLengths, windUp, type SaveClip } from './save.ts'
import { restOnFloor, clamp, ease, sides, step, twins, knee, warningDisplay, animalRig, shadowStep, life, type Fold } from './motion.ts'

export const dark = '#231e37'

export interface Runner {
  /** Which of the pens' kinds it is; a small one that no pen holds has none. */
  kind?: SpeciesId
  scale: V
  back: string
  flank: string
  bib: string
  streak: string
  hip: number
  // Head socket relative to hips. The neck slopes into it.
  neck: [number, number]
  periods: [number, number]
  body: (m: Cut) => void
  tail: (m: Cut) => void
  crown: (m: Cut) => void
  fold?: Fold
  tiny?: boolean
  sickle?: boolean
}

function fangs(m: Cut, s: number, lower: boolean) {
  m.surface = tile.tooth
  const count = lower ? 5 : 7
  for (let i = 0; i < count; i++) {
    const z = 0.133 + i * 0.054
    const w = 0.138 - 0.062 * (z - 0.13) - (i > 5 ? 0.019 : 0)
    const x = w * s
    const y = lower ? 0.01 : -0.073
    const length =
      (lower ? 1 : -1) * (0.049 + (i % 3 === 1 ? 0.032 : 0)) * (m.night && s < 0 && i === 3 ? 0.45 : 1)
    const tip: V = [x * 0.94, y + length, z - 0.022]
    const a: V = [x, y, z - 0.024],
      b: V = [x, y, z + 0.024],
      c: V = [x - s * 0.042, y, z]
    m.tri(paper, a, b, tip)
    m.tri(paper, b, c, tip)
    m.tri(paper, c, a, tip)
  }
  // The side rows disappear along the sightline in the tunnel. Carry the
  // teeth around the arc at the tip and leave a chipped gap on one side.
  for (let i = 0; i < 2; i++) {
    if (m.night && lower && s < 0 && i === 1) continue
    const x = s * (0.024 + i * 0.048)
    const z = (lower ? 0.403 : 0.486) - 0.013 * i
    const y = lower ? 0.033 : -0.045
    const tip: V = [0.94 * x, y + (lower ? 0.058 : -0.091) * (i ? 1.16 : 0.86), z - 0.017]
    const a: V = [x - 0.022, y, z],
      b: V = [x + 0.022, y, z],
      c: V = [x, y, z - 0.035]
    m.tri(paper, a, b, tip)
    m.tri(paper, b, c, tip)
    m.tri(paper, c, a, tip)
  }
  m.surface = tile.enamel
}

function face(m: Cut, jaw: Cut, d: Runner) {
  const { tiny, bib, flank, streak } = d
  const mouth = '#261326'
  if (tiny) {
    loft(
      m,
      [
        [-0.1, 0, 0.11, 0.108],
        [0.095, 0.025, 0.203, 0.19],
        [0.32, 0.017, 0.142, 0.119],
        [0.45, -0.007, 0.089, 0.071],
      ],
      (j, i) => (i === 2 || i === 3 ? bib : j === 1 ? dark : flank),
      6,
    )
    if (jaw.night) jaw.surface = tile.display
    loft(
      jaw,
      [
        [0, 0.01, 0.14, 0.08],
        [0.391, 0, 0.082, 0.043],
      ],
      jaw.night ? (_, i) => (i === 0 || i === 3 ? mouth : bib) : bib,
      4,
    )
  } else {
    loft(
      m,
      [
        [-0.158, 0.008, 0.131, 0.137],
        [0.015, 0.015, 0.22, 0.2],
        [0.138, 0.022, 0.211, 0.188],
        [0.221, -0.009, 0.169, 0.125],
        [0.354, 0, 0.148, 0.124],
        [0.447, 0.01, 0.131, 0.106],
        [0.493, -0.009, 0.099, 0.061],
      ],
      (j, i) =>
        i === 3 || i === 4
          ? mouth
          : i === 2 || i === 5
            ? bib
            : i === 0 || i === 7
              ? streak
              : j === 1
                ? dark
                : flank,
    )
    loft(
      jaw,
      [
        [-0.054, 0, 0.148, 0.1],
        [0.037, -0.009, 0.17, 0.102],
        [0.212, -0.011, 0.137, 0.062],
        [0.36, -0.006, 0.12, 0.055],
        [0.413, 0.016, 0.092, 0.035],
      ],
      (_, i) => (i === 0 || i === 7 ? mouth : bib),
    )
    if (jaw.night) jaw.surface = tile.display
    loft(
      jaw,
      [
        [0.008, 0.05, 0.126, 0.094],
        [0.178, 0.027, 0.106, 0.041],
        [0.36, 0.025, 0.071, 0.014],
      ],
      m.night ? '#482432' : '#b43451',
      6,
    )
  }
  m.endShadow()
  jaw.endShadow()
  for (const s of sides) {
    if (!tiny) {
      fangs(m, s, false)
      fangs(jaw, s, true)
      // Nostrils and nasal folds.
      m.beam(dark, [s * 0.13, 0.045, 0.423], [s * 0.115, 0.032, 0.469], 0.033)
      m.beam(d.back, [s * 0.161, 0.048, 0.22], [s * 0.143, 0.036, 0.34], 0.023)
    }
    // Orbits look forward past both sides of the narrow muzzle.
    m.at([s * 0.176, 0.074, 0.131], s * 0.68, () => {
      m.at(
        [0, 0, 0],
        0,
        () => {
          m.post(dark, 0, 0, 0, 0.096, 0.072, 0.082, tiny ? 5 : 8)
          if (m.night) m.surface = tile.pin
          m.post(
            m.night ? paper : gold,
            -s * 0.014,
            0.043,
            0,
            m.night ? 0.029 : 0.061,
            0.018,
            m.night ? 0.027 : 0.059,
            tiny ? 4 : 8,
          )
          m.surface = tile.enamel
          if (!m.night) m.post(dark, -s * 0.024, 0.055, 0.001, 0.032, 0.012, 0.033, 5)
        },
        1,
        0,
        PI / 2,
      )
      if (!tiny) {
        m.beam(streak, [-s * 0.097, 0.033, 0.038], [s * 0.092, 0.113, 0.021], 0.066, 0.075)
        m.beam(d.back, [s * 0.092, 0.113, 0.021], [s * 0.145, 0.087, -0.102], 0.059)
      }
    })
  }
  if (!tiny) m.surface = tile.display
  d.crown(m)
}

function hindLegs(root: T.Group, press: Press, d: Runner) {
  const a = new Cut(press),
    b = new Cut(press),
    c = new Cut(press)
  const { flank, back, bib, tiny } = d
  if (press.night) a.surface = b.surface = c.surface = tile.hide
  if (tiny) {
    a.lathe(
      flank,
      [
        [-0.5, 0.066, 0.077],
        [-0.103, 0.147, 0.172],
        [0.108, 0.093, 0.129],
      ],
      4,
    )
    b.lathe(
      back,
      [
        [-0.42, 0.048, 0.055],
        [0.05, 0.076, 0.089],
      ],
      4,
    )
    c.beam(flank, [0, 0.03, 0], [0, -0.148, 0.072], 0.092)
    c.beam(bib, [0, -0.162, 0], [0, -0.162, 0.274], 0.077, 0.117)
  } else {
    a.lathe(
      (i, j) => (j === 2 && (i < 2 || i > 5) ? back : j === 0 ? d.streak : flank),
      [
        [-0.513, 0.077, 0.095],
        [-0.394, 0.116, 0.131],
        [-0.126, 0.159, 0.219],
        [0.065, 0.167, 0.219],
        [0.181, 0.086, 0.115],
      ],
      8,
    )
    b.lathe(
      (_, j) => (j ? flank : back),
      [
        [-0.457, 0.058, 0.06],
        [-0.323, 0.066, 0.085],
        [-0.137, 0.105, 0.105],
        [0.058, 0.082, 0.095],
      ],
      7,
    )
    c.lathe(
      back,
      [
        [-0.175, 0.074, 0.081, 0, 0.064],
        [-0.135, 0.067, 0.081, 0, 0.048],
        [0.056, 0.053, 0.058],
      ],
      6,
    )
    for (const i of [-1, 0, 1]) {
      const x = i * 0.054,
        z = i ? 0.236 : 0.3
      loft(
        c,
        [
          [0.023, -0.146, 0.038, 0.043],
          [0.142, -0.144, 0.041, 0.055, x],
          [z, -0.164, 0.028, 0.032, 1.38 * x],
          [z + 0.057, -0.193, 0.004, 0.007, 1.56 * x],
        ],
        (j) => (j === 2 ? dark : d.streak),
        5,
      )
    }
    if (d.sickle)
      loft(
        c,
        [
          [0.09, -0.097, 0.04, 0.047],
          [0.178, -0.016, 0.033, 0.043],
          [0.229, -0.04, 0.028, 0.03],
          [0.257, -0.117, 0.004, 0.006],
        ],
        (j) => (j ? dark : bib),
        5,
      )
    c.shadowShape((p) => p.box(ink, 0, -0.136, 0.142, 0.184, 0.113, 0.35))
  }
  const wide = legWide(girthOf(press.traits))
  if (wide !== 1) for (const cut of [a, b]) cut.reshape(([x, y, z]) => [x * wide, y, z * wide])
  return twins(press, root, [a, b, c])
}

// The tiny runners tuck their arms in permanently. For the two larger
// animals, move just the feathered forearms within the trunk submission.
// Keep immutable bind positions so seeking never accumulates errors.
function shoulders(m: Cut, d: Runner) {
  const first = m.vertexCount
  const wrists: [number, number][] = []
  const origins: V[] = sides.map((s) => [s * 0.179, 0.056, 0.429])
  for (const [i, s] of sides.entries()) {
    m.at(origins[i]!, 0, () => {
      if (d.tiny) {
        m.beam(d.back, [0, 0, 0], [s * 0.041, -0.21, 0.087], 0.066)
        return
      }
      m.lathe(
        d.flank,
        [
          [-0.235, 0.049, 0.061, s * 0.095, -0.048],
          [-0.074, 0.086, 0.093, s * 0.056, -0.017],
          [0.046, 0.077, 0.082],
        ],
        6,
      )
      const start = m.vertexCount
      loft(
        m,
        [
          [-0.096, -0.201, 0.044, 0.055, s * 0.084],
          [0.083, -0.198, 0.072, 0.064, s * 0.113],
          [0.226, -0.179, 0.042, 0.043, s * 0.128],
        ],
        d.streak,
        6,
      )
      if (d.sickle && m.night) wrists.push([start, m.vertexCount])
      for (const k of [-1, 0, 1]) {
        const x = s * 0.128 + k * 0.031,
          z = k === 0 ? 0.326 : 0.302
        loft(
          m,
          [
            [0.184, -0.17, 0.024, 0.023, s * 0.128],
            [z, -0.204, 0.023, 0.03, x],
            [z + 0.015, -0.303, 0.01, 0.013, x],
            [z - 0.046, -0.356, 0.004, 0.004, x],
          ],
          (j) => (j === 2 ? dark : d.bib),
          4,
        )
      }
      if (d.sickle)
        for (let k = 0; k < 4; k++) {
          const z = k * 0.077 - 0.059
          loft(
            m,
            [
              [z - 0.24, -0.337, 0.008, 0.01, s * 0.162],
              [z - 0.125, -0.254, 0.04, 0.049, s * 0.131],
              [z, -0.21, 0.027, 0.04, s * 0.119],
            ],
            (j) => (j === 0 ? dark : k % 2 ? d.flank : d.streak),
            4,
          )
        }
    })
  }
  const trunk = m.finish()
  if (d.tiny) return { trunk, flap: () => {} }
  const geo = trunk.geometry,
    pos = geo.getAttribute('position'),
    norm = geo.getAttribute('normal')
  // A short broken stripe over the struck shoulder. Pick existing hide
  // facets by their centres, clear of the throat flush and wrist fans.
  const torn: number[] = []
  const paint = geo.getAttribute('paint')
  if (m.night) for (let i = 0; i < first; i += 3) {
    if (paint.getW(i) !== tile.hide) continue
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3
    const exposed = Math.abs(x) > .17 && y > -.11 && y < .19 && z > .19 && z < (d.sickle ? .54 : .44)
    const ridge = y > .12 && z > -.06 && z < .36 && Math.abs(x) > .13
    if ((exposed || ridge) && pos.getX(i) * x > 0 && pos.getX(i+1) * x > 0 && pos.getX(i+2) * x > 0) torn.push(i)
  }
  const uv = geo.getAttribute('uv')
  let marked = 0
  function wound(side: number) {
    // The prone finish changes the whole V row on a fall or recovery.
    // Reserve V=3 only on upright, wounded facets.
    const row = uv.getY(0)
    if (marked === (row < 0 ? side * 2 : side)) return
    marked = row < 0 ? side * 2 : side
    for (const i of torn) {
      const kind = bindP.getX(i) * side > 0 ? tile.flushed : tile.hide
      for (let j = i; j < i + 3; j++) {
        paint.setW(j, kind)
        if (row > 0) uv.setY(j, kind === tile.flushed ? 3 : 1)
      }
    }
    uv.needsUpdate = paint.needsUpdate = true
  }
  const bindP = pos.clone(),
    bindN = norm.clone()
  const p = new T.Vector3(),
    rotation = new T.Quaternion(),
    angles = new T.Euler()
  const joints = origins.map((v) => new T.Vector3(...v))
  const target = new T.Quaternion()
  let showing = false
  function flap(spread: number, beat: number, brace: boolean, open = 0, settle = 0, rest = 0) {
    // The arch of each arm is only one pixel wide at 18 m. Turn
    // the light underside of the wrist out when the quills rise.
    const bare = brace || settle > .5 || open > .5
    if (wrists.length && bare !== showing) {
      showing = bare
      for (const [start, end] of wrists)
        for (let i = start; i < end; i++) paint.setW(i, bare ? tile.tooth : tile.hide)
      paint.needsUpdate = true
    }
    const size = (pos.count - first) / 2
    for (const [i, s] of sides.entries()) {
      const origin = joints[i]!
      rotation.setFromEuler(brace
        ? angles.set(wrists.length ? 1.97 : 0.42, s * (wrists.length ? 0.44 : 0.32), s * spread)
        : angles.set(-spread * 1.09 + s * beat, 0.12 * s * spread, s * 0.71 * spread))
      if (open) rotation.slerp(target.setFromEuler(angles.set(.26, s * .7, s * 1.55)), open)
      if (settle) rotation.slerp(target.setFromEuler(
        angles.set(wrists.length ? 1.97 : .42, s * (wrists.length ? .44 : .32), s * rest)), settle)
      for (let j = first + i * size; j < first + (i + 1) * size; j++) {
        p.fromBufferAttribute(bindP, j).sub(origin).applyQuaternion(rotation).add(origin)
        pos.setXYZ(j, p.x, p.y, p.z)
        p.fromBufferAttribute(bindN, j).applyQuaternion(rotation)
        norm.setXYZ(j, p.x, p.y, p.z)
      }
    }
    pos.needsUpdate = norm.needsUpdate = true
    geo.boundingBox = geo.boundingSphere = null
  }
  let bent = 0
  function bend(angle: number) {
    if (angle === bent) return
    bent = angle
    for (let i = 0; i < first; i++) {
      const z = bindP.getZ(i)
      if (z <= .44) continue
      const a = angle * ease((z - .44) / .38)
      const c = Math.cos(a), s = Math.sin(a)
      const x = bindP.getX(i), nx = bindN.getX(i), nz = bindN.getZ(i)
      pos.setXYZ(i, x * c + (z - .61) * s, bindP.getY(i), .61 + (z - .61) * c - x * s)
      norm.setXYZ(i, nx * c + nz * s, bindN.getY(i), nz * c - nx * s)
    }
    pos.needsUpdate = norm.needsUpdate = true
    geo.boundingBox = geo.boundingSphere = null
  }
  return { trunk, flap, wound, bend }
}

export function runner(press: Press, d: Runner) {
  const root = new T.Group(),
    rig = new T.Group(),
    balance = new T.Group()
  root.add(rig)
  rig.scale.set(...d.scale)
  rig.add(balance)
  const m = new Cut(press),
    tailCut = new Cut(press),
    skull = new Cut(press),
    chin = new Cut(press)
  if (press.night) m.surface = skull.surface = chin.surface = tailCut.surface = tile.hide
  d.body(m)
  d.tail(tailCut)
  face(skull, chin, d)
  m.endShadow()
  // The arms are cut last into the trunk: what moves them counts from there.
  if (d.kind) grown(press, d.kind, { head: skull, neck: m, trunk: m, tail: tailCut })
  const girth = girthOf(press.traits)
  fillTrunk(m, girth, 0, .36, .8)
  fillLimb(tailCut, girth, -.9)
  const { trunk, flap, wound: mark, bend } = shoulders(m, d)
  const tail = tailCut.finish(),
    head = skull.finish(),
    jaw = chin.finish()
  const aim = bend && glance(d, trunk, head, tail, bend)
  // One bred for its crest carries it half raised at rest.
  const fold = d.fold, risen = { crest: .42 * taller(press.traits, 'crest'), frill: d.sickle ? 0 : .42 * taller(press.traits, 'frill') }
  const rests: Fold | undefined = fold && risen.crest + risen.frill ? (x, y, z) => {
    // The sails stand over the brow; what is folded lower down is the collar.
    const f = fold(x, y, z), k = d.sickle || y > .3 && Math.abs(x) < .3 ? risen.crest : risen.frill
    return [f[0] + (x - f[0]) * k, f[1] + (y - f[1]) * k, f[2] + (z - f[2]) * k]
  } : fold
  const display = warningDisplay(d.sickle ? [jaw, trunk, tail] : [jaw, trunk], d.tiny ? undefined : head, rests)
  balance.add(trunk)
  trunk.add(head, tail)
  head.add(jaw)
  head.name = 'skull'
  jaw.name = 'mandible'
  tail.name = 'tail'
  jaw.position.set(0, -0.116, 0.053)
  tail.position.set(0, 0.018, -0.336)
  const solveLegs = hindLegs(balance, press, d)
  if (press.traits) {
    const legs = balance.children.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh)
    dress(press.traits, { unit: trunk.geometry.userData.half as number, rump: -.336, withers: .5, eyes: d.neck[1] + .131 }, [
      { mesh: trunk, where: 'trunk', from: 0 }, { mesh: tail, where: 'tail', from: -.336 }, { mesh: head, where: 'head', from: d.neck[1] },
      ...legs.map((mesh, i) => ({ mesh, where: i === 2 ? 'foot' as const : 'leg' as const, from: 0, cut: 'limb' as const })),
    ])
  }
  function legs(solve: Parameters<typeof solveLegs>[0]) {
    solveLegs((s, chain) => {
      // The pivot can aim each toe independently of the pelvis.
      chain[0]!.rotation.set(0, 0, 0, 'XYZ')
      chain[2]!.rotation.set(0, 0, 0)
      solve(s, chain)
    })
  }
  // In the breach walk is the pack's stalk. Measure the contact interval
  // against the actor's 7 m/s (raptor) or 6 m/s advance, in world metres.
  const walkContact = press.night ? (d.tiny ? 0.217 : 0.327) : 0.54
  const walkReach = press.night ? 0.44 : 0.36
  const walk = press.night ? (2 * walkReach * d.scale[2]) / (walkContact * (d.sickle ? 7 : 6)) : d.periods[0]
  const run = d.periods[1]
  const lengths: Record<string, number> = {
    idle: d.tiny ? 1.2 : 2.6,
    walk,
    run,
    attack: 0.8,
    leap: 0.625,
    eat: d.tiny ? 0.71 : 1.52,
    stunned: 1.54,
    death: 0.84,
  }
  lengths.warn = d.tiny ? 1.2 : d.sickle ? 1.8 : 2.4
  // In the half-second before the shot the jaw rises into the sightline.
  // Turn the skull in the hip frame so the twist leads the planted feet.
  const look = new T.Euler()
  function intercept(clip: SaveClip, t: number, phase?: number) {
    const { leap, meet, down } = saveBeats[clip]
    const { sink, push, lash, lock } = resistance(phase, t - meet)
    const dip = (.21 * sink - .032 * push) / d.scale[1]
    const sail = !d.sickle, wheel = clip === 'saveAhead', close = clip === 'saveShoulder'
    const rear = ease((t + windUp) / windUp)
    const snap = ease(t / 0.14), turn = ease((t - 0.16) / (wheel ? 0.59 : 0.35))
    const sprint = wheel ? ease((t - 0.54) / 0.27) * (1 - ease((t - 1.04) / 0.19)) : 0
    const stride = (t - 0.5) / (sail ? 0.52 : 0.405)
    const coil = ease((t - leap + 0.23) / 0.2) * (1 - ease((t - leap) / 0.14))
    const spring = ease((t - leap) / 0.18), bite = ease((t - meet + 0.035) / 0.13)
    const wrestle = Math.sin(PI * ease((t - meet) / 0.36))
    const hook = spring * (1 - ease((t - meet) / 0.4))
    const fall = ease((t - meet - 0.16) / (down - meet - 0.31))
    const limp = ease((t - down + 0.47) / 0.47)
    const roll = (close ? -1 : 1) * (1.37 * fall + 0.16 * wrestle + 0.28 * Math.sin(PI * limp))
    const y = d.hip + 0.073 * rear * (1 - turn) - 0.16 * coil - (sail ? 0.11 : 0.19) * hook - 0.24 * fall
      + 0.052 * Math.sin(2 * tau * stride) * sprint
    const pitch = (sail ? 0.21 + 0.09 * rear : -0.07 - 0.29 * rear) * (1 - turn)
      + (sail ? 0.265 : 0.05) * turn + 0.23 * coil - (sail ? 0.087 : 0.21) * hook
      + (sail ? 0.06 : 0.08) * wrestle - (sail ? 0.265 : 0.05) * fall
    balance.rotation.z = roll
    balance.position.set(Math.sin(roll) * y, 0, 0)
    trunk.position.set(0, y, 0)
    trunk.rotation.set(pitch + dip, (close ? 0.21 : -0.21) * fall, 0)
    tail.rotation.set(
      -pitch + .23 * lash + 0.21 * coil - 0.24 * hook + 0.05 * fall,
      (sail && clip === 'saveSide' ? -.79 : -.18) * (1 - turn) + 0.66 * Math.sin(PI * turn) - 0.3 * hook + .24 * lash
        + 0.14 * Math.sin(tau * stride) * sprint + (sail ? (close ? -0.85 : 0.59) : (close ? -0.57 : 0.75)) * limp, 0,
    )
    const yaw = -(wheel ? 1.48 : 1.21) * snap * (1 - turn) + (close ? 0.18 : -0.12) * wrestle
    const aim = (sail ? -0.05 : -0.255) + (sail ? 0.1 : 0.19) * turn + 0.15 * bite - 0.27 * limp
    // Reposing after the actor's world-space skull turn must undo the
    // scale introduced by decomposing under the longer rig's Z stretch.
    if (clip === 'saveSide') head.scale.setScalar(1)
    head.position.set(0, ...d.neck)
    head.quaternion.copy(trunk.quaternion).invert()
    head.quaternion.multiply(direction.setFromEuler(look.set(aim + .1 * dip, yaw, .2 * lash + 0.18 * (snap - turn) + 0.11 * wrestle, 'YXZ')))
    head.rotation.y += (close ? 0.43 : -0.43) * fall
    jaw.rotation.x = 0.58 - .46 * lock + .10 * push + 0.45 * rear - 0.51 * snap + 0.42 * spring - 0.89 * bite + 0.26 * limp
    // The pack save has 2.1 m of headroom. Lay the tips back for the bite.
    const collar = clip === 'saveSide' ? .23 * (1 - snap) : 1 - .59 * lock
    display(t < meet + 0.1, d.sickle ? .33 : collar)
    flap(0.36 + .34 * push - .22 * sink + 0.69 * rear - 0.7 * turn + 0.6 * hook - 1.02 * fall, 0.18 * Math.sin(PI * turn), false)
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      const foot = step(stride + (s > 0 ? 0.5 : 0), 0.37)
      const pivot = Math.sin(PI * ease((turn - (s > 0 ? 0.4 : 0)) / 0.6))
      const reach = .065 * s * lash + s * 0.16 + (foot.forward * 0.38 - s * 0.16) * sprint + 0.24 * pivot
        + (0.33 + 0.06 * s) * hook - (0.36 + s * 0.22) * fall
      hip.position.set(s * 0.183, y, 0)
      knee(hip, knot, ankle, 0.47, 0.413, reach,
        y - 0.2 - 0.19 * foot.lift * sprint - 0.18 * pivot - (0.09 + s * 0.07) * hook + 0.11 * fall,
        -0.64 * hook + (0.31 + s * 0.24) * fall)
    })
    restOnFloor(balance)
  }
  const direction = new T.Quaternion()
  const tailBase = new T.Vector3(), tailAim = new T.Quaternion()
  if (!d.tiny) Object.assign(lengths, packLengths)
  if (d.sickle) Object.assign(lengths, stunLengths(.78, run))
  function alpha(clip: string, seconds: number) {
    const { meet, down } = stunBeats
    const pace = clip === 'hurtWalk' || clip === 'hurtRun'
    const run = clip === 'hurtRun'
    const t = clip === 'stunFall' ? Math.min(seconds - windUp, down) : down
    const r = pace ? riseSeconds : clip === 'stunRise' ? seconds : 0
    const breath = clip === 'stunHold' ? inhale(seconds) : 0
    const u = pace ? seconds / lengths[clip]! : 0
    const raise = ease((t + windUp)/windUp)
    const snap = ease(t/.14), turn = ease((t-.16)/.41)
    const second = Math.sin(PI*ease((t-.8)/.27))
    const gather = ease((t-.73)/.22) - ease((t-.98)/.13)
    const launch = ease((t-.98)/.18)
    const hook = launch - ease((t-meet)/.4)
    const bite = ease((t-meet+.04)/.13)
    const fall = ease((t-meet-.16)/.86)
    // A head test, a kick of the tail against the ground, then both
    // feet come under the hips. The bad ankle spends less time planted.
    const test = Math.sin(PI*ease(r/1.39))
    const plant = ease((r-.58)/1.91)
    const stand = ease((r-1.76)/1.99)
    const roll = fall*(1-plant) * (1.34 + .21*Math.sin(PI*ease((t-2.16)/.49)) - .094*breath)
    const stride = (t-.45)/.405
    const rush = ease((t-.2)/.32) - ease((t-.73)/.19)
    const limp = stand * (.5-.5*Math.cos(tau*(u-.2)))**3
    const y = d.hip + .073*raise*(1-turn) - .16*gather - .18*hook - .38*fall
      + .357*stand - .045*limp + .054*breath + .044*Math.sin(2*tau*stride)*rush
    const pitch = (-.07-.29*raise)*(1-turn) + .09*turn + .22*gather - .21*hook
      - .13*second + .19*Math.sin(PI*plant) - .11*Math.sin(PI*stand)
    balance.rotation.z = roll
    balance.position.set(Math.sin(roll)*y,0,0)
    trunk.position.set(0,y,0)
    trunk.rotation.set(pitch,(-.21+.18*breath+.19*test)*fall*(1-plant),.056*limp)
    tail.rotation.set(-pitch-.25*hook+.32*test, .68*Math.sin(PI*turn)+.67*fall*(1-plant)
      -.39*Math.sin(PI*plant)+.12*stand*Math.sin(tau*u),0)
    head.position.set(0,...d.neck)
    head.quaternion.copy(trunk.quaternion).invert()
    const nod = .2*bite - .27*(1-turn) - .17*hook - .32*test - .19*stand + .085*limp
    head.quaternion.multiply(direction.setFromEuler(look.set(nod,
      -1.34*(snap-turn)+.27*second+fall*(1-plant)*(-.53+.24*breath+.66*test),
      .18*(snap-turn)-.27*test, 'YXZ')))
    jaw.rotation.x = .58+.45*raise-.51*snap+.43*launch-.88*bite+.22*breath+.27*test
    display(t < meet+.1)
    flap(.36+.69*raise-.7*turn+.6*hook-.77*fall+.5*stand,.18*Math.sin(PI*turn),false)
    legs((s,chain) => {
      const [hip,knot,ankle] = chain as [T.Group,T.Group,T.Group]
      const contact = (run ? .31 : .59) + s*.043
      const foot = step((stand ? u : stride)+(s>0?.5:0),contact)
      const speed = hurtSpeed['animal.velociraptor'][run?'run':'walk']
      const length = speed * contact * lengths[run?'hurtRun':'hurtWalk']! / 2
      const reach = s*.16*(1-rush-fall)+foot.forward*(.38*rush+length*stand)
        +(.33+.06*s)*hook - (.25+s*.16)*fall*(1-stand)
      hip.position.set(s*.183,y,0)
      knee(hip,knot,ankle,.47,.413,reach,
        y-.2-foot.lift*(.19*rush+(run ? .25 : .12)*stand)-(.09+s*.07)*hook,
        -.64*hook+(.31+s*.24)*fall*(1-stand)+.21*foot.lift*stand)
    })
    restOnFloor(balance)
  }
  if (!d.tiny) Object.assign(lengths, d.sickle
    ? { watch: 4.8, limp: .76, limpRun: .36 }
    : { watch: 5.6, limp: .96, limpRun: .52 }, fightLengths, { pace: d.sickle ? 1.2 : 1.6, knockdown: 14 / 30 })

  if (d.sickle) lengths.feint = 15 / 30
  if (!d.tiny) Object.assign(lengths, { giveUp: .8, lookBack: 1 }, callLengths, { backAway: 1.8, ...keeperLengths, dartFall: 4, sleep: 2.5 })

  // Hear something off to one side, follow it, decide against going in.
  // Only the leading foot makes the false start. Plant it before the
  // breast arrives, then pick it up again on the way back.
  function watchPack(u: number, hurt: number) {
    const a = u * tau
    const beat = (start: number, span: number) => ease((u - start) / span)
    const search = beat(.04, .06) - beat(.21, .19)
    const check = beat(.27, .12) - beat(.46, .045)
    const yaw = root.userData.watchYaw
    const aimed = Number.isFinite(yaw)
    const angle = aimed ? Math.max(-2.62, Math.min(2.62, yaw)) : 0
    const back = ease(Math.abs(angle) / 1.7)
    const fixed = aimed || root.userData.packFocus === true || !!hurt
    const cock = (beat(.12, .08) - beat(.29, .075)) * (fixed ? .2 : 1)
    const load = (beat(.49, .09) - beat(.58, .047)) * (1 - back)
    const throwHead = (beat(.57, .055) - beat(.66, .105)) * (1 - back)
    const lunge = (beat(.58, .063) - beat(.68, .116)) * (1 - back) * (hurt ? .24 : 1)
    const travel = (beat(.562, .07) - beat(.753, .077)) * (1 - back)
    const shift = Math.sin(a) * (1 - .65 * back) - .44 * lunge
    const turn = (d.sickle ? 1 : -1) * (search - .88 * check) * (fixed ? .33 : 1)
    const y = d.hip - .135 * Math.abs(hurt) + .044 * Math.sin(2 * a) + .063 * cock - .118 * load - .095 * lunge
    const z = -.102 - .085 * load + .35 * lunge
    const pitch = -.17 + .68 * Math.abs(hurt) - .26 * cock + (fixed ? .07 : .19) * check
      - .18 * load + (hurt ? .04 : fixed ? .15 : .49) * throwHead
    balance.position.set(0, 0, 0)
    balance.rotation.z = 0
    trunk.position.set(.072 * shift, y, z)
    trunk.rotation.set(pitch, .19 * turn, -.105 * shift)
    tail.rotation.set(-pitch + .13 * Math.sin(2 * a - .6) + .28 * lunge - (.79 + .16 * lunge) * Math.abs(hurt),
      .58 * turn + .5 * Math.sin(a - .4) - .43 * lunge, 0)
    head.position.set(0, ...d.neck)
    head.rotation.set(-pitch - .05 - .09 * cock + .08 * throwHead, .66 * turn,
      fixed ? -.56 * hurt : (d.sickle ? -.49 : .4) * cock + .17 * check)
    if (aimed) {
      // Keep the feet and tail pointing down the path. Raise the chin
      // clear of the shoulder and undo the long runner's unequal X/Z
      // scale so the snout follows the requested bearing in root space.
      const aim = Math.atan2(Math.sin(angle) / d.scale[0], Math.cos(angle) / d.scale[2])
      const shoulder = .47 * aim
      trunk.quaternion.setFromEuler(look.set(pitch - .26 * back, shoulder, -.105 * shift, 'YXZ'))
      tail.rotation.y = tail.rotation.y * (1 - back) - 1.3 * shoulder
      tail.rotation.x += .26 * back
      head.quaternion.copy(trunk.quaternion).invert()
      head.quaternion.multiply(direction.setFromEuler(look.set(-.05 + .10 * back, aim, -.56 * hurt, 'YXZ')))
    }
    jaw.rotation.x = .21 + .065 * Math.sin(2 * a) + .4 * throwHead + .14 * Math.abs(hurt)
    display(false)
    flap(.18 + .52 * throwHead, .13 * shift, false)
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      const lead = s > 0
      const lift = lead ? .143 * Math.sin(PI * travel) : 0
      const reach = s * .139 - .102 - z + (lead ? .37 * travel : 0)
      hip.position.set(s * .183, y - s * .019 * shift, z)
      knee(hip, knot, ankle, .47, .413, reach, hip.position.y - .2 - lift, lift)
    })
  }

  // Solve both feet after mixing, so the end of a gesture belongs to
  // the same joint chain as the first sample of the destination clip.
  function perform(p: PackPose, end?: PackPose, turn?: number, delta?: number) {
    const k = p.settle ?? 0
    const mix = (a: number, b: number) => a + k * (b - a)
    function blend(a: V, b?: V): V {
      return b ? [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])] : a
    }
    balance.position.set(0, 0, 0)
    const pivot = p.pivot ?? 0
    const bank = p.roll ?? 0
    balance.rotation.set(0, pivot, bank)
    trunk.position.set(...blend(p.centre, end?.centre))
    trunk.rotation.set(...blend(p.chest, end?.chest))
    head.position.set(0, ...d.neck)
    if (p.level) {
      // Fix the gaze in the hip frame while the shoulders roll under it.
      head.quaternion.copy(trunk.quaternion).invert()
      head.quaternion.multiply(direction.setFromEuler(look.set(...p.skull, 'YXZ')))
    } else head.rotation.set(...blend(p.skull, end?.skull))
    tail.rotation.set(...blend(p.tail, end?.tail))
    // The tail trails across the ground even as the chest bucks.
    // Solve from the moving socket to a point a hand above grade.
    const drag = p.drag ?? end?.drag
    if (drag !== undefined) {
      const y = tailBase.copy(tail.position).applyQuaternion(trunk.quaternion).y + trunk.position.y
      const pitch = -.16 - Math.asin(clamp((y - .125) / 1.12))
      direction.copy(trunk.quaternion).invert().multiply(tailAim.setFromEuler(look.set(pitch, drag, 0, 'YXZ')))
      tail.quaternion.slerp(direction, p.drag === undefined ? k : 1)
    }
    jaw.rotation.x = mix(p.gap, end?.gap ?? 0)
    display(!!p.show, mix(p.show ?? 0, end?.show ?? 0))
    const bracing = !!end?.show
    flap(bracing ? p.spread : mix(p.spread, end?.spread ?? 0), mix(p.beat, end?.beat ?? 0),
      false, p.open, bracing ? k : 0, end?.spread)
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      // The step into warn already lands on its marks. Mixing in a
      // stationary foot there would make the toes skate as the hip moves.
      const a = p.foot(s), b = bracing ? a : end?.foot(s) ?? a
      const roll = mix(p.chest[2], bracing ? 0 : end?.chest[2] ?? 0)
      hip.position.set(s * (.183 + mix(a.out ?? 0, b.out ?? 0)), trunk.position.y + s * .183 * roll, trunk.position.z)
      const reach = mix(a.reach, b.reach), lift = mix(a.lift, b.lift), pitch = mix(a.pitch, b.pitch)
      if (turn !== undefined) {
        const arc = delta === undefined ? root.userData.packSide === -1 ? -1 : 1 : delta / PI
        turnFoot(turn, pivot + (delta ?? 0), arc, s, hip, ankle,
          b.reach, lift, pitch, (z, drop) => knee(hip, knot, ankle, .47, .413, z, drop, 0))
      } else knee(hip, knot, ankle, .47, .413, reach, hip.position.y - .2 - lift, pitch)
    })
    if (bank) {
      // Roll around the hips. Only the internal group moves, including
      // the instanced legs when the shoulder takes their weight.
      const offset = Math.sin(bank) * trunk.position.y
      balance.position.x = Math.cos(pivot) * offset
      balance.position.z = -Math.sin(pivot) * offset
      restOnFloor(balance)
    }
  }

  const prone = press.night && !d.tiny ? proneInk(rig) : null
  const model = animalRig(root, lengths, (clip, t, shadow) => {
    const data = root.userData
    const hurt = data.woundSide === -1 || data.woundSide === 1 ? data.woundSide : 0
    const side = data.packSide === -1 ? -1 : 1
    const f = 30 * t
    const near = !d.tiny && clip === 'backAway'
    const leaving = !d.tiny && (clip === 'giveUp' || near)
    const glanceBack = !d.tiny && clip === 'lookBack'
    if (leaving || glanceBack) {
      clip = hurt ? 'limp' : 'walk'
      t = leaving ? 0 : Number.isFinite(data.walkTime) ? data.walkTime : t
    }
    const moving = clip === 'walk' || clip === 'run' || clip === 'limp' || clip === 'limpRun'
    const requested = moving && Number.isFinite(data.travelYaw)
    // Restore the neck before any fall measures its support in rig space.
    if (!requested && !leaving && !glanceBack) bend?.(0)
    if (near && f > 34) {
      // The departing gait continues at 1.5 m/s while the actor still
      // holds the original heading. Transfer it exactly once at frame 54.
      bend?.(0)
      const metres = (Math.min(54, f) - 34) / 20
      pose(clip, metres / (hurt ? 1.5 : d.sickle ? 7 : 6), undefined, side, hurt)
      balance.rotation.y = side * PI
      return
    }
    pose(clip, t, shadow, side, hurt, leaving ? f : undefined, near)
    if (!aim) return
    if (near) bend?.(0)
    else if (clip === 'circleCall') aim(side * PI / 2, 1, 0)
    else if (leaving) {
      const hold = 1 - ease((f - 15) / 7)
      const r = balance.rotation.y
      aim(-Math.atan2(Math.sin(r) * d.scale[0], Math.cos(r) * d.scale[2]), hold * ease(f / 2), hurt)
    } else if (glanceBack) {
      const back = ease(f / 8) - ease((f - 19) / 11)
      aim(side * 5 * PI / 6, back, hurt)
    } else if (requested) aim(data.travelYaw, 1, hurt)
  })
  function pose(clip: string, t: number, shadow: { metres: number; lift: number } | undefined, side: number, hurt: number, turn?: number, near = false) {
    prone?.(clip === 'knockdown' && t >= 2 / 30 && t < 13 / 30 ? 'wounded'
      : isSave(clip) && t >= lengths[clip]! - 0.28)
    balance.rotation.y = 0
    balance.position.z = 0
    let gesture: PackPose | undefined
    if (!d.tiny) {
      mark?.(hurt)
      // Wet grit along the dragging tail. The prone finish owns
      // negative V on the ground. Leave U for the selected coat.
      if (press.night) {
        const uv = tail.geometry.getAttribute('uv')
        const row = hurt ? 5 : 1
        if (uv.getY(0) > 0 && uv.getY(0) !== row) {
          for (let i = 0; i < uv.count; i++) uv.setY(i, row)
          uv.needsUpdate = true
        }
      }
      if (clip === 'listen' || clip === 'sniff' || clip === 'guardHatch') {
        perform(keeperPose(d, clip, t))
        return restOnFloor(balance)
      }
      if (clip === 'dartFall' || clip === 'sleep') {
        perform(drugged(d, t, clip === 'sleep', root.userData.dartSide === 1 ? 1 : -1))
        return restOnFloor(balance)
      }
      if (clip === 'turnCall') {
        const c = calling(t, root.userData.callYaw)
        return perform(callPose(d, c), undefined, c.f * 2, c.delta)
      }
      if (clip === 'wait') return perform(waitPose(d, t, hurt))
      if (clip === 'circleCall') return perform(circlePose(d, t, side))
      if (turn !== undefined) {
        gesture = near ? retreat(d, turn, side, hurt) : leave(d, turn, side, hurt)
        if (near && turn < 10) return perform(gesture)
        if (near) turn -= 10
        if (hurt) return perform(gesture, limp(d, 0, false, lengths.limp!, hurt), turn)
      }
      if (clip === 'watch') return watchPack((t / lengths.watch!) % 1, hurt)
      if (clip === 'pace') return perform(pace(d, t, lengths.pace!, side, hurt))
      if (clip === 'limp' || clip === 'limpRun')
        return perform(limp(d, t / lengths[clip]!, clip === 'limpRun', lengths[clip]!, hurt || -1))
      if (clip === 'knockdown')
        return perform(knockdown(d, 30 * t, hurt || -1), limp(d, 0, false, lengths.limp!, hurt || -1))
      if (clip === 'struck')
        return perform(struck(d, 30 * t, hurt || -1), limp(d, 0, true, lengths.limpRun!, hurt || -1))
      if (clip === 'feint' && d.sickle) gesture = feint(30 * t)
      if (clip === 'mourn') gesture = mourn(d, 30 * t, side)
      if (clip === 'rise') gesture = standUp(d, 30 * t, hurt)
      if (gesture && turn === undefined) {
        if (!gesture.settle) return perform(gesture)
        t = clip === 'feint' && t < .25 ? CLAW_WAIT.warnSeconds : 0
        clip = 'warn'
      }
    }
    if (d.sickle && (clip === 'stunFall' || clip === 'stunHold' || clip === 'stunRise' ||
      clip === 'hurtWalk' || clip === 'hurtRun'))
      return alpha(clip, Math.max(0,t))
    const loop = struggleOf(clip)
    if (!d.tiny && loop && loop !== 'saveApex') return intercept(loop, saveBeats[loop].meet, t)
    if (!d.tiny && isSave(clip) && clip !== 'saveApex') return intercept(clip, Math.max(0, t) - windUp, root.userData.struggleSeconds)
    balance.position.x = 0
    const warn = clip === 'warn'
    const period = lengths[clip] ?? 1,
      u = clip === 'death' || clip === 'leap' || clip === 'attack' ? clamp(t / period) : t / period,
      a = tau * u
    // Lane/actors round four, step 2 (R125, LEAP_READ): at night the crouch is read before it is a crouch. The
    // runner rears up in its warning with its eyes on you for the first part of the windup, above the hands
    // and the rails, and only then coils, so the leap comes out of a shape already seen.
    const into = clip === 'attack' ? 1 - u : 0
    // Round ten, step 4 (R139, TELL): the crouch's last seconds are the striker's tell, low, coiled and lashing, not its
    // warning (the breach sends the windup's time remaining, in seconds).
    const telling = press.night && !d.tiny && clip === 'attack' ? ease((TELL.seconds - t) / TELL.inSeconds) : 0
    const rearing = press.night && !d.tiny && clip === 'attack' ? (1 - ease((into - LEAP_READ.rearShare) / LEAP_READ.coilShare)) * (1 - telling) : 0
    // Round four, step 3 (R123, MANTLE): one busy on a man it struck mantles over him as it eats (src/game/fp/actors.ts sets
    // `mantle` on its root): wings and crest out in its warning's colours over the kill, the one target in the frame.
    const mantle = press.night && !d.tiny && clip === 'eat' && root.userData.mantle === true
    // Keep the display through the crossover between the rear and the coil.
    const striking = press.night && !d.tiny && clip === 'attack'
    if (!gesture) display(warn || striking || mantle)
    const running = clip === 'run',
      walking = clip === 'walk',
      moving = walking || running
    const stunned = clip === 'stunned'
    // The breach sends time REMAINING for windup and flight. An actor
    // killed by a round is held at timer zero. No horizontal root motion.
    const coil = press.night && !d.tiny ? Math.max(clamp((into - LEAP_READ.rearShare) / (1 - LEAP_READ.rearShare)), TELL.coil * telling) : into
    const load = clip === 'attack' ? ease(coil * 1.37) : clip === 'leap' ? ease((u - 0.87) / 0.13) : 0
    const flight = clip === 'leap' ? clamp(1 - u) : 0
    const jump = 4 * flight * (1 - flight)
    const fall = clip === 'death' ? ease(1 - u) : 0
    const peck = clip === 'eat' ? Math.sin(a * 0.5) ** 6 : 0
    const feed = clip === 'eat' ? 1 : 0
    const stagger = stunned ? 0.5 + 0.5 * Math.cos(a) : 0
    const breath = moving ? Math.cos(2 * a - 0.6) : Math.sin(a)
    const swing = moving ? Math.sin(a) : 0
    const watch = clip === 'idle' && press.night
    const jawOpen = running ? 0.568 : walking ? 0.22 : watch ? 0.31 : press.night ? 0.12 : 0.045
    // Hips settle on the loaded foot. The tail counters trunk pitch so its
    // tip traces a second, slower arc when the snout goes down to feed.
    const dip = 0.205 * load + 0.105 * feed + 0.22 * stagger + 0.11 * fall
    const rear = d.sickle && press.night
    const rise = (warn && (d.tiny || rear)) || rearing ? 0.093 * (warn ? 1 : rearing) : 0
    // The leap's top is held high enough at night to be seen over the hands (LEAP_READ.lift).
    const y = d.hip + rise - dip + (running ? 0.064 : walking ? 0.039 : 0.018) * breath + (0.61 + (press.night && d.sickle ? LEAP_READ.lift : 0)) * jump
    const z = -0.102 - 0.105 * load + 0.09 * peck
    balance.rotation.z = (fall * PI) / 2
    balance.position.y = (d.tiny ? 0.329 : 0.361) * fall + 0.043 * Math.sin(PI * fall)
    trunk.position.set(0, y, z)
    const pitch =
      0.02 +
      (running ? 0.161 : walking ? 0.095 : 0) +
      0.26 * load +
      0.28 * stagger +
      0.64 * feed +
      0.086 * peck -
      0.155 * jump -
      0.06 * Number(watch)
    trunk.rotation.set(pitch + 0.028 * breath, 0.072 * swing + 0.16 * stagger, 0.045 * swing + 0.22 * stagger)
    tail.rotation.set(
      -pitch * 0.86 + 0.123 * Math.sin(a + 0.4) + 0.29 * load,
      (moving ? 0.218 : 0.128) * Math.sin(a - 0.45) + 0.32 * stagger - 0.095,
      0,
    )
    const [neckY, neckZ] = d.neck
    head.position.set(0, neckY, neckZ)
    const glance = feed
      ? d.tiny ? 0.328 * Math.cos(a) : 0.34 + 0.18 * Math.cos(a)
      : stunned
        ? 0.41 * Math.sin(a)
        : watch
          ? 0.065 * Math.sin(a)
          : clip === 'idle'
            ? 0.39 * Math.sin(a)
            : -0.045 * swing
    const lead = 0.047 * Math.cos(a + 0.8)
    const tilt = running ? -0.267 : walking ? -0.139 : watch ? -0.13 : 0.022
    head.rotation.set(
      tilt +
        lead -
        0.56 * load +
        (0.035 + 0.31 * flight) * jump +
        0.28 * stagger -
        0.42 * feed -
        0.056 * peck +
        0.236 * fall,
      glance + 0.19 * fall,
      (watch ? 0.154 : 0.04) * Math.cos(a) + 0.25 * stagger,
    )
    jaw.rotation.x =
      jawOpen +
      0.043 * Math.sin(a + 0.7) +
      0.549 * load +
      0.72 * jump +
      feed * (0.05 + 0.29 * (1 - peck)) +
      0.33 * fall +
      0.1 * stagger
    if (d.tiny) jaw.scale.x = warn ? 1.38 : 1
    if (warn && d.tiny) {
      // Extend the legs and lift the whole breast. The tail must clear
      // the head in projection, even looking straight down the snout.
      trunk.rotation.x = -1.03 - 0.018 * breath
      head.rotation.set(-trunk.rotation.x - 0.24, 0, 0)
      jaw.rotation.x = 1.15 + 0.065 * Math.cos(a)
      tail.rotation.set(1.97, -0.76 + 0.028 * breath, 0)
    } else if (warn && rear) {
      // Keep the split tip out beside the wrist and the tail long in profile.
      trunk.rotation.x = -0.91 - 0.026 * breath
      tail.rotation.x = 1.04
      head.rotation.set(-trunk.rotation.x - 0.055, 0, 0)
      jaw.rotation.x = 0.99 + 0.065 * Math.cos(a)
    } else if (warn) {
      // Brace on the same feet and rock the breast back. Counter-rotate
      // at the skull so the eyes stay square through the breathing cycle.
      trunk.rotation.x = (d.sickle ? -0.44 : -0.34) - 0.028 * breath
      tail.rotation.x = -trunk.rotation.x * 0.73
      head.rotation.set(-trunk.rotation.x + (d.sickle ? -0.12 : 0.055), 0, 0)
      jaw.rotation.x = 0.77 + 0.09 * Math.cos(a)
    }
    if (press.night) {
      // Keep the long tail behind the collar so a three-quarter view
      // still separates it from the hind legs.
      if (warn) {
        jaw.rotation.x += 0.21 * Math.sin(2 * a)
        tail.rotation.y = (d.tiny ? -1.23 : rear ? 0.89 : 0.06) + 0.21 * breath
        if (!d.sickle && !d.tiny) tail.rotation.x = 0.47
        if (d.tiny) {
          tail.rotation.x = 1.48
          jaw.rotation.x -= 0.15
        }
      } else if (load || jump) {
        tail.rotation.y -= 0.84 * load
        tail.rotation.x += 1.22 * load
        jaw.rotation.x += 0.36 * load
        if (!d.tiny && !d.sickle) {
          balance.position.y -= 0.28 * jump
          trunk.rotation.x += 0.52 * jump
          head.rotation.x -= 0.24 * jump
        }
        if (d.tiny) {
          tail.rotation.y -= 0.95 * jump
          trunk.rotation.x -= 0.35 * jump
          head.rotation.x -= 0.158 * jump
          jaw.rotation.x += 0.28 * jump
          balance.position.y += 1.75 * jump
        }
      }
    }
    if (rearing > 0) {
      // The warning's own stance (below), eased out as the coil takes over.
      const upright = rear ? -0.91 : d.sickle ? -0.44 : -0.34
      trunk.rotation.x += (upright - trunk.rotation.x) * rearing
      head.rotation.x += (-trunk.rotation.x + (rear ? -0.055 : 0.055) - head.rotation.x) * rearing
      jaw.rotation.x += ((rear ? 0.99 : 0.77) - jaw.rotation.x) * rearing
      tail.rotation.x += ((rear ? 1.04 : 0.47) - tail.rotation.x) * rearing
    }
    const temper = press.traits?.temper ?? 0
    if (temper && d.kind && (clip === 'idle' || clip === 'walk')) {
      bearing(temper, d.kind, { trunk, head, tail }, swing)
      jaw.rotation.x += Math.max(0, temper) * .07
    }
    if (press.night && (warn || clip === 'idle' || clip === 'eat')) {
      // Lane/actors round four (LIFE): standing, it looks round in quick turns of the head, shifts its
      // weight and flicks its tail; warning, it cocks its head at you, breathes hard and feints at you,
      // the breast thrown forward with the jaws wide while the head stays level on you.
      // A pack warned together shares one clock (the view's companion clock); its own seed keeps each its own head.
      const alive = life(t + ((root.userData.lifeSeed as number | undefined) ?? 0))
      if (warn) {
        head.rotation.z += LIFE.warnGlance * alive.look
        trunk.rotation.x += LIFE.warnBreath * breath + LIFE.feint * alive.feint
        head.rotation.x -= LIFE.feint * alive.feint
        jaw.rotation.x += 1.5 * LIFE.feint * alive.feint
      } else head.rotation.y += (feed ? 0.5 : 1) * LIFE.glance * alive.look
      // Head down at its food the roll would put the snout in the ground: half of it.
      trunk.rotation.z += (feed ? 0.4 : 1) * LIFE.shift * alive.shift
      trunk.rotation.y += 0.5 * LIFE.shift * alive.shift
      tail.rotation.y += LIFE.flick * alive.flick
    }
    // Round five, step 4 (STANCE): a pack standing or warning does not stand as one; src/game/fp/actors.ts sets
    // `stance` on each one's root: 1 hunched low over its feet, 2 reared tall, the head kept level on you either way.
    const stance = press.night && !d.tiny && (warn || clip === 'idle') ? (root.userData.stance as number | undefined) : undefined
    if (stance === 0 || stance === 1 || stance === 2) {
      // Round ten, step 3: warning, a reared runner leaned further back comes up no higher, so its stances are its own (STANCE.warn).
      const lean = (warn ? STANCE.warn[stance] : stance === 1 ? STANCE.low : stance === 2 ? -STANCE.tall : 0) ?? 0
      head.rotation.y += (((STANCE.headDegrees[stance] ?? 0) * PI) / 180)
      trunk.rotation.x += lean
      head.rotation.x -= lean
      tail.rotation.x -= 0.5 * lean
    }
    // The tell's head and tail give way to the leap's own load over the coil's last stretch, so the crouch meets the launch.
    const tellPose = telling * clamp(u / (1 - LEAP_READ.rearShare))
    if (tellPose > 0) {
      head.rotation.x += TELL.head * tellPose
      tail.rotation.x += TELL.tail * tellPose
      tail.rotation.y += TELL.lash * tellPose * Math.sin(tau * TELL.lashHz * t)
    }
    if (mantle) tail.rotation.x += MANTLE.tail
    const spread = mantle
      ? MANTLE.spread + 0.053 * breath
      : warn
      ? (rear ? 1.28 : d.sickle ? 0.93 : 0.45) + 0.053 * breath
      : (press.night ? 1.4 : 0.46) * load + 0.87 * jump + 0.61 * Number(running) + 0.17 * stagger
    if (gesture) {
      const angles = (o: T.Object3D): V => [o.rotation.x, o.rotation.y, o.rotation.z]
      return perform(gesture, {
        centre: [0, y, z], chest: angles(trunk), skull: angles(head), tail: angles(tail),
        gap: jaw.rotation.x, show: warn ? 1 : 0, spread, beat: 0,
        foot(s) {
          if (!walking) return { reach: s * .139, lift: 0, pitch: 0 }
          const foot = step(s > 0 ? .5 : 0, walkContact)
          return { reach: foot.forward * walkReach, lift: .17 * foot.lift, pitch: foot.lift * (.58 - .84 * foot.swing) }
        },
      }, turn)
    }
    flap(spread, 0.33 * swing, warn)
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      if (shadow) {
        const stepLength = (2 * walkReach * d.scale[2]) / walkContact
        const foot = shadowStep(shadow, stepLength, s === 1 ? 0.5 : 0, walkContact)
        hip.position.set(s * 0.183, y, z)
        knee(hip, knot, ankle, 0.47, 0.413, foot.reach / d.scale[2], y - 0.2 - 0.17 * foot.lift, 0.19 * foot.lift)
        return
      }
      const stance = running ? 0.309 : walkContact
      const { forward, lift, swing: travel } = step(u + (s === 1 ? 0.5 : 0), stance)
      const stride = (running ? 0.494 : walkReach) * forward
      const height = moving ? (running ? 0.36 : 0.17) * lift : jump * (0.202 + s * 0.095)
      const reach = (moving ? stride : s * 0.139) + 0.105 * load - 0.09 * peck + jump * (0.095 + s * 0.336)
      hip.position.set(s * 0.183, y, z)
      knee(
        hip,
        knot,
        ankle,
        0.47,
        0.413,
        reach,
        y - 0.2 - height - 0.61 * jump,
        moving ? lift * (0.58 - travel * 0.84) : -0.37 * jump + 0.17 * fall,
      )
    })
  }
  model.setPose('idle', 0)
  return model
}
