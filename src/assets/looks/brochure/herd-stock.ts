import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Cut, arc, cream, gold, ink, instance, paper, PI, tau, tile, type Press, type V } from './ink.ts'

export const sides = [-1, 1]
export function hide(press: Press, low = false) {
  const m = new Cut(press)
  // The apex hide falls almost to black below 2.45 m. Use the press's worn
  // monochrome separation for parts that have to read in the player's light.
  m.surface = low && press.night ? tile.enamel : tile.hide
  return m
}

type Ring = [z: number, y: number, rx: number, ry: number, x?: number]
export function barrel(
  m: Cut,
  rings: Ring[],
  color: string | ((strip: number, sector: number) => string),
  n = 10,
) {
  const paint = (j: number, i: number) => (typeof color === 'string' ? color : color(j, i))
  const loops = rings.map(([z, y, w, h, x = 0]) =>
    Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i, n)
      return [x + w * s, y + h * c, z]
    }),
  )
  for (let j = 1; j < loops.length; j++) {
    const a = loops[j - 1]!,
      b = loops[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      m.quad(paint(j - 1, i), a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
  for (const j of [0, loops.length - 1]) {
    const a = loops[j]!
    for (let i = 1; i < n - 1; i++)
      m.tri(paint(j ? j - 1 : 0, i), a[0]!, a[j ? i + 1 : i]!, a[j ? i : i + 1]!)
  }
}

// A dark orbital patch with a high, off-centre pupil. Only the small catchlight
// prints white in the dark. The eyes sit to the sides even on the charger.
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
  clip: string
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
  charge?: boolean
  swing?: boolean
  pose(frame: Frame): void
}

function legs(press: Press, spec: Animal) {
  // The four legs share three meshes. The shoulder bends the other way
  // to the hip. Forelimbs have their own radii and lengths.
  const upper = hide(press, true),
    lower = hide(press, true),
    foot = hide(press, true)
  const bird = !spec.front
  const column = spec.height > 3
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
      barrel(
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

const clamp = (n: number) => Math.min(1, Math.max(0, n))
function ease(t: number) {
  const p = clamp(t)
  return p * p * (3 - 2 * p)
}

export function animal(press: Press, spec: Animal) {
  const root = new T.Group(),
    stance = new T.Group(),
    trunk = new T.Group()
  const neck = spec.neck.finish(),
    head = spec.head.finish(),
    tail = spec.tail.finish()
  head.name = 'head'
  neck.name = 'neck'
  tail.name = 'tail'
  const parts = legs(press, spec)
  parts[2]!.name = 'feet'
  root.add(stance)
  stance.add(trunk, ...parts)
  trunk.add(spec.trunk.finish(), neck, tail)
  neck.add(head)
  neck.position.set(...spec.withers)
  tail.position.set(...spec.rump)
  head.position.set(...spec.poll)

  const [walk, runPeriod, speed] = spec.periods
  const lengths: Record<string, number> = {
    idle: 4.6,
    walk,
    run: runPeriod,
    attack: spec.swing ? 0.6 : 1.3,
    roar: 2,
    death: spec.height > 3 ? 2.9 : 1.64,
    eat: 5.2,
    ...(spec.charge ? { charge: runPeriod } : {}),
    stunned: 2.6,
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
  const model = instance(root, lengths, (clip, time) => {
    const running = clip === 'run' || clip === 'charge',
      moving = running || clip === 'walk'
    const duration = lengths[clip] ?? 4
    // firstPersonView supplies remaining seconds for the swing and the charge.
    const elapsed = clip === 'charge' || (spec.swing && clip === 'attack') ? duration - time : time
    const cycle =
      clip === 'death' ? clamp(time / duration) : elapsed / duration - Math.floor(elapsed / duration)
    const phase = tau * cycle,
      wave = Math.sin(phase),
      pulse = Math.sin(phase * 2)
    const alert = clip === 'roar' ? 0.87 - 0.13 * Math.cos(phase) : 0
    const eat = clip === 'eat' ? ease(Math.min(cycle, 1 - cycle) * 4) : 0
    const hit = clip === 'attack' ? (spec.swing ? ease(1 - time / duration) : Math.sin(phase / 2) ** 6) : 0
    const fall = clip === 'death' ? ease(cycle / 0.88) : 0
    const dazed = clip === 'stunned' ? 0.87 + wave * 0.05 + Math.sin(phase * 7) * 0.03 : 0
    const h = spec.height
    const bob = moving ? (running ? 0.061 : 0.027) * Math.cos(phase * 2 + 0.4) : 0.014 * wave
    trunk.position.set(
      (moving ? 0.047 : 0.014) * h * wave,
      h * (1 + bob - 0.32 * dazed - 0.3 * fall - 0.043 * alert),
      0,
    )
    trunk.rotation.set(
      moving ? pulse * 0.027 : 0.011 * wave,
      (moving ? 0.057 : 0.018) * wave,
      (moving ? 0.045 : 0.009) * wave,
    )
    stance.rotation.set(0, 0, fall * 1.51)
    stance.position.set(0, 0, 0)
    spec.pose({
      clip,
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
    trunk.updateMatrix()

    limbs.forEach(({ leg, sign, front }, i) => {
      const w = leg.width,
        height = leg.y,
        sole = bird ? 0.26 * height : w * 0.83
      const offset = front ? (running ? 0.55 : 0.72) : 0
      const stride = (cycle + (sign > 0 ? 0.5 : 0) + offset) % 1
      const contact = running ? (bird ? 0.32 : 0.39) : 0.62
      const swing = clamp((stride - contact) / (1 - contact))
      const lift = Math.sin(PI * swing) ** 2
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
      const d = hip.distanceTo(ankle)
      const along = (a * a - b * b + d * d) / (2 * d)
      const out = Math.sqrt(Math.max(0, a * a - along * along))
      direction.subVectors(ankle, hip).normalize()
      bend.set(0, 0, front ? -1 : 1)
      bend.addScaledVector(direction, -bend.dot(direction)).normalize()
      joint.copy(hip).addScaledVector(direction, along).addScaledVector(bend, out)
      function link(index: number, from: T.Vector3, to: T.Vector3) {
        direction.subVectors(to, from)
        size.set(w, direction.length(), w)
        rotation.setFromUnitVectors(down, direction.normalize())
        parts[index]!.setMatrixAt(i, matrix.compose(from, rotation, size))
      }
      link(0, hip, joint)
      link(1, joint, ankle)
      rotation.setFromAxisAngle(lateral, moving ? 0.29 * lift : 0)
      ankle.sub(direction.set(0, sole, 0).applyQuaternion(rotation))
      parts[2]!.setMatrixAt(i, matrix.compose(ankle, rotation, size.set(w, sole, w)))
    })
    for (const mesh of parts) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingBox = null
      mesh.computeBoundingSphere()
    }
    // Contact changes from the soles to the shoulder as the animal rolls.
    if (fall) {
      stance.updateMatrix()
      stance.matrixWorld.copy(stance.matrix)
      for (const child of stance.children) child.updateMatrixWorld(true)
      let bottom = Infinity
      stance.traverse((node) => {
        if (!(node instanceof T.Mesh)) return
        const p = node.geometry.getAttribute('position')
        for (let i = 0; i < (node instanceof T.InstancedMesh ? node.count : 1); i++) {
          if (node instanceof T.InstancedMesh) {
            node.getMatrixAt(i, matrix)
            matrix.premultiply(node.matrixWorld)
          } else matrix.copy(node.matrixWorld)
          for (let j = 0; j < p.count; j++)
            bottom = Math.min(bottom, direction.fromBufferAttribute(p, j).applyMatrix4(matrix).y)
        }
      })
      stance.position.y = -bottom
    }
  })
  model.setPose('idle', 0)
  return model
}

// batchCopies handles ordinary meshes. Here each source leg is itself
// instanced. Flatten both levels into one matrix array per joint type.
// Pass detached gallimimus copies of one look and keep them through disposal.
// Each part must be rigid. A diplodocus has its own bending neck and tail.
export function flock(animals: AssetInstance[]) {
  const root = new T.Group()
  const rows: T.Mesh[][] = []
  for (const a of animals) {
    let part = 0
    a.root.traverseVisible((n) => {
      if (n instanceof T.Mesh) (rows[part++] ??= []).push(n)
    })
  }
  const matrix = new T.Matrix4()
  const groups = rows.map((row) => {
    const first = row[0]!
    const count = first instanceof T.InstancedMesh ? first.count : 1
    const mesh = new T.InstancedMesh(first.geometry, first.material, row.length * count)
    mesh.name = first.name
    root.add(mesh)
    return { row, mesh }
  })
  function update() {
    for (const a of animals) a.root.updateMatrixWorld(true)
    for (const { row, mesh } of groups) {
      let slot = 0
      for (const n of row) {
        if (n instanceof T.InstancedMesh) {
          for (let i = 0; i < n.count; i++) {
            n.getMatrixAt(i, matrix)
            mesh.setMatrixAt(slot++, matrix.premultiply(n.matrixWorld))
          }
        } else mesh.setMatrixAt(slot++, n.matrixWorld)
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
      for (const { mesh } of groups) mesh.dispose()
    },
  }
}
