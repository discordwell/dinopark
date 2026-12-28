import * as T from 'three'
import { Cut, arc, cream, gold, ink, paper, PI, tau, tile, loft, type Press, type V } from './ink.ts'
import { LARGE } from '../../../core/data/animals.ts'
import { limpHerd, limpFoot, recoilHerd, recoilSeconds } from './answers.ts'
import { stunLengths } from './stun.ts'
import { kneel, type Kneel } from './kneel.ts'
import { refresh } from './batches.ts'
import { LIFE } from '../../../core/data/look.ts'
import { bearing } from './bodies/bearing.ts'
import { fillLimb, fillTrunk, girthOf, legApart, legWide } from './bodies/build.ts'
import { grown } from './bodies/crowns/index.ts'
import { dress, type Piece } from './bodies/markings.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { clamp, ease, sides, step, solveJoint, restOnFloor, warningDisplay, animalRig, shadowStep, life } from './motion.ts'

export function hide(press: Press, low = false) {
  const m = new Cut(press)
  // Use the wall grain on the herd and the finer scales on the hunters.
  m.surface = low && press.night ? tile.enamel : tile.hide
  return m
}

// A dark orbital patch with a high, off-centre pupil. Local light can
// catch it from the side. Browsing never needs the paired eye batch.
export function eyes(m: Cut, [x, y, z]: V, radius: number, yaw = 1.25) {
  const previous = m.surface
  for (const s of sides) {
    m.at(
      [s * x, y, z],
      s * yaw,
      () => {
        function disc(col: string, u: number, v: number, depth: number, w: number, h: number) {
          for (let i = 0; i < 8; i++) {
            const [a, b] = arc(i, 8),
              [c, d] = arc(i + 1, 8)
            m.tri(col, [u, v, depth + 0.12], [u + a * w, v + b * h, depth], [u + c * w, v + d * h, depth])
          }
        }
        disc('#211e33', 0, 0, 0, 1.36, 1.04)
        if (!m.night) {
          disc(gold, -s * 0.1, 0, 0.16, 0.88, 0.91)
          disc(ink, -s * 0.17, 0.06, 0.3, 0.61, 0.71)
        } else m.surface = tile.pin
        disc(paper, -s * 0.32, 0.31, m.night ? 0.45 : 0.43, m.night ? 0.37 : 0.27, m.night ? 0.34 : 0.25)
        m.surface = previous
      },
      radius,
    )
  }
}

interface Leg {
  x: number
  y: number
  z: number
  width: number
}
interface Frame {
  stun?: Kneel
  clip: string
  time: number
  cycle: number
  phase: number
  moving: boolean
  run: boolean
  alert: number
  eat: number
  hit: number
  fall: number
  dazed: number
  wave: number
  pulse: number
  trunk: T.Group
  neck: T.Mesh
  tail: T.Mesh
  head: T.Mesh
  stance: T.Group
}
interface Animal {
  kind: SpeciesId
  stun?: Parameters<typeof kneel>[0]
  trunk: Cut
  neck: Cut
  tail: Cut
  head: Cut
  withers: V
  poll: V
  rump: V
  height: number
  rear: Leg
  front?: Leg
  skin: string
  sock: string
  periods: [walk: number, run: number, speed: number]
  /** Where along its head the eyes are, and how far along the spine the head begins, where the neck is bent to its place (an animal of its own). */
  eyes: number
  reach?: number
  charge?: boolean
  swing?: boolean
  stamp?: boolean
  warn: number
  pose(frame: Frame): void
}

function legs(press: Press, spec: Animal) {
  // The four legs share three meshes. The shoulder bends the other way
  // to the hip. Forelimbs have their own radii and lengths.
  const upper = hide(press),
    lower = hide(press),
    foot = hide(press)
  const bird = !spec.front
  const column = spec.height > 3
  if (!bird && press.night) upper.surface = lower.surface = tile.joint
  upper.lathe(
    (i, j) => (j === 0 && i > 1 && i < 6 ? spec.sock : spec.skin),
    [
      [-1.12, 0.55, 0.6],
      [-0.84, 0.76, 0.82],
      [-0.23, 1, 1.22],
      [0.18, 0.88, 0.97],
      [0.37, 0.5, 0.57],
    ],
    8,
  )
  lower.lathe(
    (_, j) => (j === 0 ? spec.sock : spec.skin),
    [
      [-1.12, 0.53, 0.63],
      [-0.77, column ? 0.64 : 0.46, column ? 0.71 : 0.5],
      [-0.24, 0.66, 0.77],
      [0.14, 0.56, 0.62],
    ],
    7,
  )
  if (bird) {
    foot.lathe(
      spec.sock,
      [
        [0.03, 0.54, 0.77, 0, 0.88],
        [0.32, 0.42, 0.48, 0, 0.64],
        [1.06, 0.39, 0.43],
      ],
      6,
    )
    for (let i = -1; i <= 1; i++) {
      const z = 2.7 - Math.abs(i) * 0.55
      loft(
        foot,
        [
          [0.28, 0.15, 0.29, 0.14],
          [z, 0.14, 0.3, 0.13, i * 0.78],
          [z + 0.32, 0.06, 0.04, 0.04, i * 0.86],
        ],
        (j) => (j ? ink : spec.sock),
        4,
      )
    }
  } else {
    foot.lathe(
      (_, j) => (j ? spec.sock : '#47353f'),
      [
        [0, 0.7, 0.86, 0, 0.14],
        [0.22, 0.81, 0.95, 0, 0.15],
        [1.13, 0.55, 0.62],
      ],
      8,
    )
    if (column && press.night) {
      // A ragged waterline above the padded feet.
      for (let i = 0; i < 7; i++) {
        const [x, z] = arc(i, 7),
          [u, v] = arc(i + 1, 7)
        lower.tri(
          '#47353f',
          [0.66 * x, -0.76, 0.73 * z],
          [0.66 * u, -0.76, 0.73 * v],
          [0.674 * x, -0.69 + 0.08 * (i % 4), 0.75 * z],
        )
      }
    }
    for (const i of [-1, 0, 1])
      foot.lathe(
        press.night ? '#bba78e' : cream,
        [
          [0.012, 0.23, 0.28, i * 0.42, 0.96 - i * i * 0.17],
          [0.4, 0.17, 0.17, i * 0.38, 0.8 - i * i * 0.12],
        ],
        5,
      )
  }
  for (const cut of [upper, lower, foot])
    cut.shadowShape((m) => m.box(ink, 0, cut === foot ? 0.48 : -0.45, 0, 1.25, 1.16, 1.52))
  return [upper, lower, foot].map(
    (cut) => new T.InstancedMesh(cut.finish().geometry, press.stock, bird ? 2 : 4),
  )
}

// Edited by actors, R186 (2), 2026-12-20: the night browse is drawn only when asked for.
// The art's tests and proof pages ask; the played night never does.
export const nightBrowse = { on: false }

export function animal(press: Press, spec: Animal) {
  const root = new T.Group(),
    stance = new T.Group(),
    trunk = new T.Group()
  grown(press, spec.kind, spec)
  const girth = girthOf(press.traits), bent = !spec.front
  if (girth !== 1) {
    fillTrunk(spec.trunk, girth)
    fillLimb(spec.neck, girth, bent ? spec.poll[1] : spec.reach ?? spec.poll[2], bent ? 1 : 2)
    fillLimb(spec.tail, girth, spec.tail.behind())
    for (const leg of [spec.rear, spec.front]) if (leg) { leg.x *= legApart(girth); leg.width *= legWide(girth) }
  }
  const neck = spec.neck.finish(),
    head = spec.head.finish(),
    tail = spec.tail.finish()
  head.name = 'head'
  neck.name = 'neck'
  tail.name = 'tail'
  const parts = legs(press, spec)
  parts[2]!.name = 'feet'
  const body = spec.trunk.finish()
  if (press.traits) {
    const [, , withers] = spec.withers, unit = body.geometry.userData.half as number
    const headFrom = withers + (spec.reach ?? (bent ? spec.poll[1] : spec.poll[2]))
    dress(press.traits, { unit, rump: spec.rump[2], withers, eyes: headFrom + spec.eyes }, [
      { mesh: body, where: 'trunk', from: 0 }, { mesh: tail, where: 'tail', from: spec.rump[2] },
      { mesh: neck, where: 'neck', from: withers, cut: bent ? 'upright' : 'along' }, { mesh: head, where: 'head', from: headFrom },
      ...parts.map((mesh, i): Piece => ({ mesh, where: i === 2 ? 'foot' : 'leg', from: 0, cut: 'limb', metres: spec.height / 2 })),
    ])
  }
  root.add(stance)
  stance.add(trunk, ...parts)
  const display = press.night ? warningDisplay([body, neck, head, tail]) : null
  trunk.add(body, neck, tail)
  neck.add(head)
  neck.position.set(...spec.withers)
  tail.position.set(...spec.rump)
  head.position.set(...spec.poll)

  const [walk, runPeriod, speed] = spec.periods
  const species = spec.stun
  const extra = species && stunLengths(walk, runPeriod)
  const lengths: Record<string, number> = {
    idle: 4.6,
    walk,
    run: runPeriod,
    attack: spec.swing || spec.stamp ? 0.6 : 1.3,
    roar: 2,
    death: spec.height > 3 ? 2.9 : 1.64,
    eat: 5.2,
    ...(spec.charge ? { charge: runPeriod } : {}),
    stunned: 2.6,
    warn: spec.warn,
    ...(spec.kind === 'gallimimus' && { sleep: 2.5 }),
    ...extra,
    ...(species && { flinch: recoilSeconds, limp: walk * .8, stumble: walk * 1.2 }),
  }
  const hip = new T.Vector3(),
    ankle = new T.Vector3(),
    joint = new T.Vector3()
  const up = new T.Vector3(0, 1, 0),
    lateral = new T.Vector3(1, 0, 0)
  const down = new T.Vector3(0, -1, 0),
    direction = new T.Vector3(),
    bend = new T.Vector3()
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion(),
    size = new T.Vector3()
  const limbs = [spec.rear, spec.front].flatMap((leg, axle) =>
    !leg ? [] : sides.map((sign) => ({ leg, sign, front: axle === 1 })),
  )
  const bird = !spec.front
  const rest = { neck: neck.rotation.clone(), tail: tail.rotation.clone(), head: head.rotation.clone() }
  const model = animalRig(root, lengths, (clip, time, shadow) => {
    const running = clip === 'run' || clip === 'charge',
      moving = running || clip === 'walk'
    const duration = lengths[clip] ?? 4
    // Only the tail swing and the charge count down. Stamp is a
    // one-shot in elapsed seconds, held at contact on overshoot.
    const stamping = spec.stamp && clip === 'attack'
    const elapsed = clip === 'charge' || (spec.swing && clip === 'attack') ? duration - time : time
    const cycle =
      clip === 'flinch' ? 0 : clip === 'death' || stamping ? clamp(time / duration) : elapsed / duration - Math.floor(elapsed / duration)
    const phase = tau * cycle,
      wave = Math.sin(phase),
      pulse = Math.sin(phase * 2)
    const alert = clip === 'roar' ? 0.87 - 0.13 * Math.cos(phase) : 0
    // A browsing herd works one patch at a time. Walk lifts the snout
    // just enough for the next plant. Keep the threat and fall clocks free.
    const browsing = press.night && nightBrowse.on && (clip === 'idle' || clip === 'walk')
    const eat = browsing
      ? (clip === 'idle' ? .88 : .71) + .04 * pulse
      : clip === 'eat' ? ease(Math.min(cycle, 1 - cycle) * 4) : 0
    // Push off after loading the hindquarters, then accelerate all
    // the way to contact. An eased landing reads as a careful step.
    const hit = stamping
      ? cycle < 0.5 ? ease((cycle - 0.08) / 0.42) : 1 - (2 * cycle - 1) ** 2
      : clip === 'attack' ? (spec.swing ? ease(1 - time / duration) : Math.sin(phase / 2) ** 6) : 0
    const fall = clip === 'death' ? ease(cycle / 0.88) : 0
    // Down on its folded legs. By night it lies as src/game/horror/sleeper.ts has it.
    const asleep = Number(clip === 'sleep')
    const dazed = clip === 'stunned' ? 0.87 + wave * 0.05 + Math.sin(phase * 7) * 0.03 : 0
    const h = spec.height
    const bob = moving ? (running ? 0.061 : 0.027) * Math.cos(phase * 2 + 0.4) : 0.014 * wave
    trunk.position.set(
      (moving ? 0.047 : 0.014) * h * wave,
      h * (1 + bob - 0.32 * dazed - 0.3 * fall - 0.043 * alert - 0.62 * asleep),
      0,
    )
    trunk.rotation.set(
      moving ? pulse * 0.027 : 0.011 * wave,
      (moving ? 0.057 : 0.018) * wave,
      (moving ? 0.045 : 0.009) * wave,
    )
    stance.rotation.set(0, 0, fall * 1.51)
    stance.position.set(0, 0, 0)
    display?.(clip === 'warn')
    // A pose is a pure function of (clip, time): what a species' pose leaves alone starts where it was built, so the life below never adds up.
    neck.rotation.copy(rest.neck)
    tail.rotation.copy(rest.tail)
    head.rotation.copy(rest.head)
    const stun = species && extra && Object.hasOwn(extra, clip) ? kneel(species, clip, time, clip === 'hurtRun' ? extra.hurtRun : extra.hurtWalk) : undefined
    if (stun) stun.pose(h, trunk, neck, head, tail)
    const leaving = clip === 'limp' || clip === 'stumble'
    if (species && leaving) limpHerd(species, cycle, h, trunk, neck, head, tail)
    if ((!stun && !leaving) || species === 'animal.diplodocus') spec.pose({
      stun,
      clip,
      time,
      cycle,
      moving,
      run: running,
      phase,
      wave,
      pulse,
      hit,
      alert,
      eat,
      dazed,
      fall,
      stance,
      trunk,
      neck,
      tail,
      head,
    })
    const temper = press.traits?.temper ?? 0
    if (temper && (clip === 'idle' || clip === 'walk')) bearing(temper, spec.kind, { trunk, neck, head, tail }, wave)
    if (press.night && (clip === 'idle' || clip === 'eat' || clip === 'warn')) {
      // Lane/actors round four (LIFE): a large one standing shifts its weight, swings its tail and turns
      // and lifts its head, slower and smaller than a runner. Leave the neck free while browsing.
      const alive = life(time + ((root.userData.lifeSeed as number | undefined) ?? 0), LIFE.largeSlow)
      const k = LIFE.largeShare
      trunk.rotation.z += k * LIFE.shift * alive.shift
      trunk.rotation.y += 0.5 * k * LIFE.shift * alive.shift
      tail.rotation.y += k * LIFE.flick * alive.flick
      if (clip !== 'warn') {
        neck.rotation.y += 0.6 * k * LIFE.glance * alive.look
        head.rotation.y += 0.4 * k * LIFE.glance * alive.look
        neck.rotation.x -= 0.25 * k * LIFE.glance * Math.abs(alive.look)
      }
    }
    if (browsing) {
      const shift = clip === 'walk' ? .34 * wave : wave
      trunk.position.x += .052 * h * shift
      trunk.rotation.z += .046 * shift
      // Sweep across the shoots, with no prolonged eye contact.
      if (species !== 'animal.diplodocus') {
        neck.rotation.y += .15 * shift
        head.rotation.y += .24 * shift
      }
    }
    if (species && clip === 'flinch') recoilHerd(species, time, h, trunk, neck, head, tail)
    if (clip === 'stumble') {
      // Let the weight spill to the other side on the recovery step.
      trunk.rotation.z += .12 * wave
      trunk.position.y -= .065 * h * (1 - pulse)
      head.rotation.z += .22 * wave
    }
    trunk.updateMatrix()

    limbs.forEach(({ leg, sign, front }, i) => {
      const w = leg.width,
        height = leg.y,
        sole = bird ? 0.26 * height : w * 0.83
      const offset = front ? (running ? 0.55 : 0.72) : 0
      const stride = (cycle + (sign > 0 ? 0.5 : 0) + offset) % 1
      const contact = running ? (bird ? 0.32 : 0.39) : 0.62
      const { swing, lift } = step(stride, contact)
      // Constant speed in stance, easing through the airborne return.
      const travel = duration * (running ? speed : press.night ? 1.5 : 2.2)
      const reach = moving
        ? travel * (contact / 2 - stride + ease(swing))
        : sign * height * (front ? -0.113 : 0.092)
      hip.set(sign * leg.x, height - h, leg.z).applyMatrix4(trunk.matrix)
      ankle.set(
        sign * (leg.x + w * (dazed * 0.49 + fall * 0.84)),
        sole + (moving ? lift * height * (running ? 0.26 : 0.127) : 0),
        leg.z + reach + (front ? 1 : -1) * height * fall * 0.24,
      )
      if (leaving) {
        const foot = limpFoot(cycle, sign, duration * LARGE.wanderSpeed, false, front)
        ankle.set(sign * leg.x - (foot.weak ? .12 * height * foot.lift : 0),
          sole + height * foot.lift * (foot.weak ? .26 : .134), leg.z + foot.reach)
      }
      if (stun) {
        const foot = stun.foot(front, sign, height)
        ankle.set(sign * (leg.x + w * foot.spread), sole + foot.y, leg.z + foot.reach)
      }
      if (shadow) {
        const foot = shadowStep(shadow, walk * 1.5, (sign > 0 ? 0.5 : 0) + offset)
        // The stegosaurus shuffles sideways behind the raised tail.
        // Project travel into stance space so its planted feet don't drift.
        ankle.x -= Math.sin(stance.rotation.y) * foot.reach
        ankle.z += Math.cos(stance.rotation.y) * foot.reach
        ankle.y += foot.lift * height * 0.127
      }
      if (stamping && front) {
        // Fold the wrists on ascent and reach forward as the shoulders
        // descend. The hind soles keep their original contact points.
        ankle.y += 1.96 * hit
        ankle.z -= hit * (0.4 + 0.31 * wave)
      }
      if (spec.swing && clip === 'attack') {
        // Pivot in two diagonal steps. While one pair takes its step the
        // other stays at a fixed angle in the world, countering body yaw.
        const first = front === sign > 0
        const step = ease((hit - (first ? 0 : 0.38)) / 0.62)
        ankle.applyAxisAngle(up, (step - hit) * 1.56)
        ankle.y += 0.236 * Math.sin(PI * step)
      }
      const span = height - sole
      const a = span * (bird ? 0.68 : 0.536),
        b = span * (bird ? 0.63 : 0.506)
      solveJoint(joint, hip, ankle, a, b, bend.set(0, 0, front ? -1 : 1), direction)
      function link(index: number, from: T.Vector3, to: T.Vector3) {
        direction.subVectors(to, from)
        size.set(w, direction.length(), w)
        rotation.setFromUnitVectors(down, direction.normalize())
        parts[index]!.setMatrixAt(i, matrix.compose(from, rotation, size))
      }
      link(0, hip, joint)
      link(1, joint, ankle)
      rotation.setFromAxisAngle(lateral, moving ? 0.29 * lift : stamping && front ? 0.26 * hit : 0)
      ankle.sub(direction.set(0, sole, 0).applyQuaternion(rotation))
      parts[2]!.setMatrixAt(i, matrix.compose(ankle, rotation, size.set(w, sole, w)))
    })
    parts.forEach(refresh)
    if (fall || stun || asleep || clip === 'stumble') restOnFloor(stance)
  })
  model.setPose('idle', 0)
  return model
}
