import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Cut, arc, cream, gold, ink, instance, paper, PI, tau, tile, type Press, type V } from './ink.ts'

export const dark = '#231e37'
export const sides = [-1, 1]
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function ease(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

// As on Pip, colour the actual facets between successive cross sections.
// Rings are [z, centre height, half breadth, half height, sideways offset].
type Ring = [number, number, number, number, number?]
export function loft(
  m: Cut,
  rings: Ring[],
  color: string | ((strip: number, sector: number) => string),
  n = 8,
) {
  const loops = rings.map(([z, y, w, h, x = 0]) =>
    Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i, n)
      return [x + w * s, y + h * c, z]
    }),
  )
  const pigment = (j: number, i: number) => (typeof color === 'string' ? color : color(j, i))
  for (let j = 1; j < loops.length; j++) {
    const a = loops[j - 1]!,
      b = loops[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      m.quad(pigment(j - 1, i), a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  for (const j of [0, loops.length - 1]) {
    const a = loops[j]!
    for (let i = 1; i < n - 1; i++)
      m.tri(pigment(j ? j - 1 : 0, i), a[0]!, a[j ? i + 1 : i]!, a[j ? i : i + 1]!)
  }
}

// Solve two links drawn down local -Y. Both the walkers and the theropods
// push a bent knee ahead of a foot fixed to the ground during stance.
export function knee(
  upper: T.Object3D,
  lower: T.Object3D,
  foot: T.Object3D,
  a: number,
  b: number,
  reach: number,
  drop: number,
  pitch: number,
) {
  const d = Math.min(a + b, Math.max(Math.abs(a - b) + 0.0001, Math.hypot(reach, drop)))
  const line = Math.atan2(reach, drop)
  const angle = (l: number, r: number) => Math.acos(Math.min(1, (l * l + d * d - r * r) / (2 * l * d)))
  upper.rotation.x = -line - angle(a, b)
  lower.position.y = -a
  lower.rotation.x = angle(b, a) - line - upper.rotation.x
  foot.position.y = -b
  foot.rotation.x = pitch - upper.rotation.x - lower.rotation.x
}

export function step(phase: number, stance: number) {
  const u = phase - Math.floor(phase)
  const swing = clamp((u - stance) / (1 - stance))
  const lift = Math.sin(PI * swing) ** 2
  return { forward: u < stance ? 1 - (2 * u) / stance : -Math.cos(PI * swing), lift, swing }
}

export function twins(press: Press, parent: T.Object3D, plates: Cut[]) {
  const meshes = plates.map((c) => {
    const mesh = new T.InstancedMesh(c.finish().geometry, press.stock, 2)
    parent.add(mesh)
    return mesh
  })
  const chains = sides.map(() => {
    const parts = plates.map(() => new T.Group())
    for (let i = 1; i < parts.length; i++) parts[i - 1]!.add(parts[i]!)
    return parts
  })
  return (pose: (side: number, chain: T.Group[]) => void) => {
    chains.forEach((parts, i) => {
      pose(sides[i]!, parts)
      parts[0]!.updateMatrixWorld(true)
      meshes.forEach((mesh, j) => mesh.setMatrixAt(i, parts[j]!.matrixWorld))
    })
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingBox = null
      mesh.computeBoundingSphere()
    }
  }
}

// Nested leg instances cannot go straight into batchCopies. Flatten the two
// legs of each compy into the same three draws for the whole feeding party.
// As with batchCopies, pass detached sources of one look. Dispose them last.
export function compyPack(animals: readonly AssetInstance[]) {
  const root = new T.Group()
  const groups: T.Mesh[][] = []
  for (const animal of animals) {
    let i = 0
    animal.root.traverse((o) => {
      if (o instanceof T.Mesh) (groups[i++] ??= []).push(o)
    })
  }
  const batches = groups.map((sources) => {
    const model = sources[0]!
    const count = model instanceof T.InstancedMesh ? model.count : 1
    const mesh = new T.InstancedMesh(model.geometry, model.material, sources.length * count)
    root.add(mesh)
    return { mesh, sources }
  })
  const matrix = new T.Matrix4()
  function update() {
    for (const animal of animals) animal.root.updateMatrixWorld(true)
    for (const { mesh, sources } of batches) {
      let i = 0
      for (const part of sources) {
        if (part instanceof T.InstancedMesh) {
          for (let j = 0; j < part.count; j++) {
            part.getMatrixAt(j, matrix)
            mesh.setMatrixAt(i++, matrix.premultiply(part.matrixWorld))
          }
        } else mesh.setMatrixAt(i++, part.matrixWorld)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingBox = null
      mesh.computeBoundingSphere()
    }
  }
  update()
  return {
    root,
    update,
    dispose() {
      for (const { mesh } of batches) mesh.dispose()
    },
  }
}

export interface Runner {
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
    loft(
      jaw,
      [
        [0, 0.01, 0.14, 0.08],
        [0.391, 0, 0.082, 0.043],
      ],
      bib,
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
  d.crown(m)
}

function hindLegs(root: T.Group, press: Press, d: Runner) {
  const a = new Cut(press),
    b = new Cut(press),
    c = new Cut(press)
  const { flank, back, bib, tiny } = d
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
  return twins(press, root, [a, b, c])
}

// The tiny runners tuck their arms in permanently. For the two larger
// animals, move just the feathered forearms within the trunk submission.
// Keep immutable bind positions so seeking never accumulates errors.
function shoulders(m: Cut, d: Runner) {
  // Tiny arms are rigid. Only the night cut lacks the day shadow range.
  let first = 0
  if (!d.tiny && m.night) {
    const base = m.finish(false).geometry
    first = base.getAttribute('position').count
    base.dispose()
  }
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
  if (!m.night) first = geo.userData.casts
  const bindP = pos.clone(),
    bindN = norm.clone()
  const p = new T.Vector3(),
    rotation = new T.Quaternion(),
    angles = new T.Euler()
  const joints = origins.map((v) => new T.Vector3(...v))
  function flap(spread: number, beat: number) {
    const size = (pos.count - first) / 2
    for (const [i, s] of sides.entries()) {
      const origin = joints[i]!
      rotation.setFromEuler(angles.set(-spread * 1.09 + s * beat, 0.12 * s * spread, s * 0.71 * spread))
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
  return { trunk, flap }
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
  d.body(m)
  m.endShadow()
  const { trunk, flap } = shoulders(m, d)
  d.tail(tailCut)
  face(skull, chin, d)
  const tail = tailCut.finish(),
    head = skull.finish(),
    jaw = chin.finish()
  balance.add(trunk)
  trunk.add(head, tail)
  head.add(jaw)
  jaw.position.set(0, -0.116, 0.053)
  tail.position.set(0, 0.018, -0.336)
  const legs = hindLegs(balance, press, d)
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
  const model = instance(root, lengths, (clip, t) => {
    const period = lengths[clip] ?? 1,
      u = clip === 'death' || clip === 'leap' || clip === 'attack' ? clamp(t / period) : t / period,
      a = tau * u
    const running = clip === 'run',
      walking = clip === 'walk',
      moving = walking || running
    const stunned = clip === 'stunned'
    // The breach sends time REMAINING for windup and flight. An actor
    // killed by a round is held at timer zero. No horizontal root motion.
    const load = clip === 'attack' ? ease((1 - u) * 1.37) : clip === 'leap' ? ease((u - 0.87) / 0.13) : 0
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
    const y = d.hip - dip + (running ? 0.064 : walking ? 0.039 : 0.018) * breath + 0.61 * jump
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
      ? 0.328 * Math.cos(a)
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
    flap(0.46 * load + 0.87 * jump + 0.61 * Number(running) + 0.17 * stagger, 0.33 * swing)
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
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
  })
  model.setPose('idle', 0)
  return model
}

// During a fall the lowest point moves from boot to knee to chest.
// Take that support in rig space, independent of the game root and scale.
function restOnFloor(rig: T.Group) {
  const matrix = new T.Matrix4()
  let floor = Infinity
  function visit(node: T.Object3D, parent: T.Matrix4) {
    node.updateMatrix()
    const local = parent.clone().multiply(node.matrix)
    if (node instanceof T.Mesh) {
      const points = node.geometry.getAttribute('position')
      const count = node instanceof T.InstancedMesh ? node.count : 1
      for (let copy = 0; copy < count; copy++) {
        if (node instanceof T.InstancedMesh) {
          node.getMatrixAt(copy, matrix)
          matrix.premultiply(local)
        } else matrix.copy(local)
        const e = matrix.elements
        for (let i = 0; i < points.count; i++) {
          floor = Math.min(
            floor,
            e[1] * points.getX(i) + e[5] * points.getY(i) + e[9] * points.getZ(i) + e[13],
          )
        }
      }
    }
    for (const child of node.children) visit(child, local)
  }
  visit(rig, new T.Matrix4())
  rig.position.y -= floor
}

export interface Staff {
  skin: string
  hair: string
  trousers: string
  shirt: string
  accent: string
  size: V
  hat: (m: Cut) => void
  gear: (m: Cut) => void
  rifle?: T.Mesh
  beard?: boolean
}
const boot = '#242838'
const cloth = '#3a6874'
export function staff(press: Press, kit: Staff) {
  const { skin, hair, trousers, shirt, accent, rifle } = kit
  const keeper = !rifle
  const root = new T.Group(),
    figure = new T.Group(),
    pelvis = new T.Group()
  root.add(figure)
  figure.scale.set(...kit.size)
  figure.add(pelvis)
  // The spine, head, weapon and both hands have independent targets.
  const vest = new Cut(press),
    face = new Cut(press)
  vest.lathe(
    shirt,
    [
      [-0.059, 0.161, 0.126],
      [0.136, 0.176, 0.121],
      [0.341, 0.226, 0.144],
      [0.432, 0.231, 0.126],
      [0.489, 0.116, 0.093],
    ],
    8,
  )
  vest.post(skin, 0, 0.516, 0.009, 0.081, 0.169, 0.071, 7)
  vest.lathe(
    boot,
    [
      [-0.046, 0.183, 0.134],
      [0.038, 0.187, 0.131],
    ],
    8,
  )
  vest.box(gold, 0, 0, 0.136, 0.099, 0.055, 0.02)
  for (const s of sides) {
    vest.box(trousers, s * 0.179, 0.005, -0.031, 0.085, 0.116, 0.126)
    vest.beam(accent, [s * 0.119, 0.472, 0.095], [s * 0.028, 0.361, 0.145], 0.048, 0.03)
  }
  kit.gear(vest)
  vest.shadowShape((m) => m.box(ink, 0, 0.225, 0, 0.452, 0.57, 0.255))
  const body = vest.finish()
  pelvis.add(body)
  if (rifle) body.add(rifle)
  const chin = kit.beard ? hair : skin
  face.lathe(
    (i, j) => (j === 0 ? chin : (i === 3 || i === 4) && j > 1 ? hair : skin),
    [
      [-0.126, 0.066, 0.078, 0, 0.039],
      [-0.089, 0.103, 0.108, 0, 0.021],
      [-0.014, 0.128, 0.131, 0, 0.01],
      [0.096, 0.133, 0.141],
      [0.151, 0.101, 0.103],
    ],
    8,
  )
  face.lathe(
    skin,
    [
      [-0.052, 0.026, 0.021, 0, 0.143],
      [0.018, 0.012, 0.013, 0, 0.127],
    ],
    4,
  )
  const pupil = '#221c26',
    shadow = '#503136'
  for (const s of sides) {
    face.post(skin, s * 0.126, -0.017, 0, 0.021, 0.066, 0.023, 5)
    face.at([s * 0.049, 0.003, 0.124], s * 0.37, () => {
      face.panel(shadow, 0, 0.005, 0.003, 0.064, 0.034)
      face.panel(cream, 0, 0.004, 0.0045, 0.047, press.night ? 0.023 : 0.015)
      face.panel(pupil, s * -0.006, 0.006, 0.006, 0.022, 0.026)
      face.beam(hair, [-s * 0.033, press.night ? 0.046 : 0.027, 0.003], [s * 0.036, 0.032, 0.004], 0.019)
    })
  }
  face.panel(shadow, 0, -0.078, 0.13, 0.065, press.night ? 0.023 : 0.009)
  if (press.night) face.panel(cream, 0, -0.072, 0.131, 0.049, 0.006)
  kit.hat(face)
  face.shadowShape((m) => m.box(ink, 0, 0.027, 0, 0.27, 0.323, 0.285))
  const head = face.finish()
  body.add(head)
  head.position.set(0, 0.639, 0.039)
  const thigh = new Cut(press),
    shin = new Cut(press),
    shoe = new Cut(press)
  thigh.lathe(
    trousers,
    [
      [-0.479, 0.081, 0.083],
      [-0.264, 0.094, 0.108],
      [-0.074, 0.112, 0.125],
      [0.02, 0.099, 0.108],
    ],
    7,
  )
  thigh.box(trousers, 0, -0.254, -0.019, 0.206, 0.162, 0.151)
  thigh.box(accent, 0, -0.19, -0.015, 0.208, 0.026, 0.154)
  shin.lathe(
    (_, j) => [boot, cloth, trousers][j]!,
    [
      [-0.409, 0.078, 0.082],
      [-0.24, 0.089, 0.09],
      [-0.226, 0.09, 0.094],
      [0.023, 0.084, 0.089],
    ],
    6,
  )
  shoe.lathe(
    boot,
    [
      [-0.09, 0.099, 0.161, 0, 0.058],
      [-0.048, 0.101, 0.16, 0, 0.056],
      [0.052, 0.074, 0.086],
    ],
    7,
  )
  for (const part of [thigh, shin]) part.shadowShape((p) => p.panel(ink, 0, -0.208, 0, 0.183, 0.458))
  shoe.shadowShape((p) => p.box(ink, 0, -0.03, 0.048, 0.19, 0.11, 0.31))
  const legs = twins(press, pelvis, [thigh, shin, shoe])
  const sleeve = new Cut(press),
    hand = new Cut(press)
  sleeve.lathe(
    (_, j) => [skin, accent, shirt, shirt][j]!,
    [
      [-0.316, 0.052, 0.052],
      [-0.212, 0.072, 0.072],
      [-0.17, 0.086, 0.094],
      [-0.029, 0.097, 0.101],
      [0.042, 0.064, 0.071],
    ],
    7,
  )
  hand.lathe(
    (_, j) => [keeper ? gold : boot, keeper ? cream : boot, skin, skin][j]!,
    [
      [-0.346, 0.047, 0.05],
      [-0.235, 0.058, 0.052],
      [-0.205, 0.057, 0.058],
      [-0.079, 0.067, 0.062],
      [0.014, 0.052, 0.052],
    ],
    6,
  )
  hand.box(keeper ? gold : boot, 0, -0.296, 0.037, 0.071, 0.076, 0.062)
  for (const part of [sleeve, hand]) part.shadowShape((p) => p.panel(ink, 0, -0.148, 0, 0.148, 0.32))
  const arms = twins(press, body, [sleeve, hand])
  const down = new T.Vector3(0, -1, 0),
    line = new T.Vector3(),
    pole = new T.Vector3()
  const target = new T.Vector3(),
    inverse = new T.Quaternion()
  const wrist = new T.Vector3(),
    elbow = new T.Vector3()
  const lengths: Record<string, number> = {
    idle: 2.6,
    walk: 1.04,
    run: 0.645,
    death: 1.14,
    ...(keeper ? { interact: 1.66 } : { aim: 1.34, fire: 0.51, tackle: 0.86, wait: 3.55, wave: 1.69 }),
  }
  let floorAtRest: number | undefined
  const model = instance(root, lengths, (clip, t) => {
    const u = t / (lengths[clip] ?? 1)
    const running = clip === 'run',
      moving = running || clip === 'walk',
      waiting = clip === 'wait'
    const fell = clip === 'death',
      p = fell ? clamp(u) : 0
    const drop = ease((p - 0.16) / 0.77),
      brace = Math.sin(PI * p) ** 2
    const a = tau * (fell ? p : u)
    const lean = clip === 'tackle' ? Math.sin(PI * clamp(u)) ** 2 : 0
    const wave = clip === 'wave' ? Math.sin(a / 2) ** 2 : 0
    const reach = clip === 'interact' ? Math.sin(a / 2) ** 2 : 0
    const aim = clip === 'aim' || clip === 'fire' ? 1 : 0
    const kick = clip === 'fire' ? Math.sin(PI * clamp(u)) ** 2 * Math.exp(-6 * u) * 10 : 0
    const feet = moving ? Math.sin(a) : 0
    const bob = moving ? -(running ? 0.042 : 0.023) * (1 + Math.cos(a * 2 - 1.7)) : 0.009 * Math.sin(a)
    const height = 0.885 + bob - 0.166 * lean - 0.037 * aim - 0.24 * brace - 0.04 * reach
    // Collapse over the knees, then settle prone, one arm stretched ahead.
    pelvis.position.set(0, height * Math.cos((PI * drop) / 2) + 0.16 * drop, 0.21 * lean)
    pelvis.rotation.x = (drop * PI) / 2
    body.rotation.set(
      (running ? 0.199 : press.night ? 0.083 : 0.018) +
        0.19 * reach +
        0.44 * lean -
        0.12 * kick +
        0.25 * brace -
        (press.night ? 0.097 : 0.032) * drop,
      0.114 * feet - 0.265 * aim - 0.25 * wave + 0.17 * reach - 0.31 * lean,
      0.028 * Math.sin(a) - 0.19 * brace - 0.096 * wave,
    )
    head.position.z = 0.039 - 0.082 * drop
    head.rotation.set(
      -body.rotation.x * 0.71 + 0.279 * reach + 0.045 * Math.cos(a) - 0.067 * drop,
      0.269 * aim +
        (waiting ? 0.76 : clip === 'idle' ? 0.43 : 0.081) * Math.sin(a + 0.52) +
        0.61 * drop -
        0.16 * lean,
      0.043 * Math.sin(2 * a) + 0.18 * lean,
    )
    legs((s, chain) => {
      const [hip, knot, ankle] = chain as [T.Group, T.Group, T.Group]
      hip.position.set(s * 0.108, 0, 0)
      const { forward, lift, swing } = step(u + (s > 0 ? 0.5 : 0), running ? 0.343 : 0.586)
      // Keep the trailing boot in place through the tackle. The lead
      // boot steps out, catches the weight, then pushes back off.
      const lunge = s > 0 ? ease(lean * 1.59) : 0
      const leg = moving
        ? forward * (running ? 0.409 : 0.307)
        : s * (0.102 + 0.096 * aim) + 0.364 * lunge - 0.21 * lean
      const rise = moving ? lift * (running ? 0.248 : 0.12) : 0.117 * Math.sin(PI * lunge)
      knee(
        hip,
        knot,
        ankle,
        0.446,
        0.405,
        leg * (1 - drop),
        height - 0.09 - rise,
        lift * Number(moving) * (0.762 - 0.87 * swing),
      )
      ankle.rotation.x = ankle.rotation.x * (1 - drop) - drop * 1.18
      hip.rotation.x *= 1 - drop
      knot.rotation.x *= 1 - drop
      hip.rotation.z = s * (0.058 + lunge * 0.14 + 0.068 * drop)
    })
    if (rifle) {
      rifle.position.set(
        0.081 - 0.049 * aim,
        0.167 + 0.19 * aim + 0.034 * Number(waiting) - 0.018 * feet,
        0.246 - 0.086 * kick + 0.024 * aim,
      )
      rifle.rotation.set(
        0.44 - 0.534 * aim - 0.27 * kick - 0.91 * Number(waiting) + 0.162 * feet,
        -1.021 + 1.286 * aim - 0.163 * wave,
        0.16 - 0.164 * aim,
        'YXZ',
      )
      if (drop) {
        // Let the stock fall away from the chest onto the paving.
        rifle.position.lerp(target.set(0.633, 0.154, 0.093), drop)
        rifle.rotation.set(0.44 - 2.011 * drop, -1.021 * (1 - drop), 0.16 * (1 - drop), 'YXZ')
      }
      rifle.updateMatrix()
    }
    arms((s, chain) => {
      const upper = chain[0]!,
        lower = chain[1]!
      upper.position.set(s * (keeper ? 0.19 : 0.211), 0.392, 0)
      if (rifle) wrist.set(0, -0.061, s > 0 ? 0 : 0.241 - aim * 0.074).applyMatrix4(rifle.matrix)
      else
        wrist.set(s * 0.211, 0.392 - Math.sqrt(0.576 ** 2 - (feet * 0.298) ** 2), -s * feet * 0.298 + 0.058)
      if (s < 0 && wave) wrist.lerp(target.set(-0.408 + 0.16 * Math.sin(a * 3), 0.921, 0.193), wave)
      if (s > 0 && reach) wrist.lerp(target.set(0.139 + 0.072 * Math.sin(a * 3), 0.291, 0.552), reach)
      if (s < 0 && lean) wrist.lerp(target.set(-0.253, 0.438, 0.572), lean)
      if (fell) wrist.lerp(target.set(s > 0 ? 0.416 : -0.56, s > 0 ? 0.864 : 0.106, 0.092), drop)
      line.subVectors(wrist, upper.position)
      const half = Math.min(0.2998, line.length() * 0.5)
      line.normalize()
      pole.set(s * (keeper ? 0.16 : 0.47), -1, -0.54 + 0.47 * drop)
      pole.addScaledVector(line, -pole.dot(line)).normalize()
      elbow
        .copy(upper.position)
        .addScaledVector(line, half)
        .addScaledVector(pole, Math.sqrt(0.09 - half * half))
      upper.quaternion.setFromUnitVectors(down, line.subVectors(elbow, upper.position).normalize())
      lower.position.set(0, -0.3, 0)
      lower.quaternion.setFromUnitVectors(down, line.subVectors(wrist, elbow).normalize())
      lower.quaternion.premultiply(inverse.copy(upper.quaternion).invert())
    })
    if (fell) {
      if (p === 1 && floorAtRest !== undefined) pelvis.position.y = floorAtRest
      else {
        restOnFloor(pelvis)
        if (p === 1) floorAtRest = pelvis.position.y
      }
    }
  })
  model.setPose('idle', 0)
  return model
}
