/**
 * STAND-INS. Rough set pieces for the opening scene (R41, R51), built from plain geometry so the scene
 * plays before the artist's models exist. The artist model replaces each one by name (R49: the
 * opening's set is made right after the builder's park); nothing outside this file knows how they
 * are built. Each has one form and ignores `look`.
 *
 * Frames follow src/contract/asset-names.ts: metres, origin on the floor, front toward +Z, which the
 * scene turns to face out through the door. In the plan's words, local +Z is toward the door and
 * local +X is the right hand of a person walking in.
 */
import * as T from 'three'
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetDef, AssetInstance } from '../../contract/assets.ts'
import { canvasTexture, disposeTree } from '../kit/materials.ts'

// ---------------------------------------------------------------- small helpers

const matte = (colour: number, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: colour, roughness: 0.9, metalness: 0, ...more })
const glow = (colour: number, strength = 1) => new T.MeshStandardMaterial({ color: 0x000000, emissive: colour, emissiveIntensity: strength, roughness: 1 })

function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material | T.Material[], at: [number, number, number] = [0, 0, 0], name = ''): T.Mesh {
  const m = new T.Mesh(geometry, material)
  m.position.set(...at)
  m.name = name
  parent.add(m)
  return m
}
const box = (parent: T.Object3D, material: T.Material, size: [number, number, number], at: [number, number, number]) => mesh(parent, new T.BoxGeometry(...size), material, at)

/** An asset whose pose is a function of (clip, time) set by `pose`; `lengths` are its clips' durations. */
function standIn(name: AssetName, build: (root: T.Group) => (clip: string, t: number) => void, lengths: Readonly<Record<string, number>> = {}): AssetDef {
  const size = assetSpec(name).size
  return {
    name,
    size,
    make(): AssetInstance {
      const root = new T.Group()
      root.name = name
      const pose = build(root)
      pose(Object.keys(lengths)[0] ?? 'idle', 0)
      return {
        root,
        clips: Object.keys(lengths),
        setPose: (clip, t) => pose(clip, t),
        clipLength: (clip) => lengths[clip] ?? 0,
        dispose: () => disposeTree(root),
      }
    },
  }
}

const smooth = (x: number): number => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

// ---------------------------------------------------------------- the dome

const DOME_RADIUS = 8
/** The tear above the console: where it is on the dome (local -Z, low), and how wide. */
const TEAR = new T.Vector3(0, 2.78, -7.5)
const TEAR_RADIUS = 1.9
/** The tunnel's mouth in the dome wall at local +Z: half its width and its height. */
const MOUTH = { half: 1.25, height: 2.95 }

/** Splits a hemisphere's triangles into the shell, the patch the claw tears out, and the mouth (dropped). */
function domeShell(): { shell: T.BufferGeometry; patch: T.BufferGeometry } {
  const sphere = new T.SphereGeometry(DOME_RADIUS, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed()
  const pos = sphere.getAttribute('position') as T.BufferAttribute
  const shell: number[] = []
  const patch: number[] = []
  const a = new T.Vector3()
  const b = new T.Vector3()
  const c = new T.Vector3()
  const mid = new T.Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i)
    b.fromBufferAttribute(pos, i + 1)
    c.fromBufferAttribute(pos, i + 2)
    mid.copy(a).add(b).add(c).divideScalar(3)
    const into = [a, b, c].flatMap((v) => [v.x, v.y, v.z])
    if (mid.z > 0 && Math.abs(mid.x) < MOUTH.half && mid.y < MOUTH.height) continue
    // A ragged edge: the tear's reach wobbles with the angle round it.
    const off = mid.clone().sub(TEAR)
    const ragged = TEAR_RADIUS * (0.8 + 0.3 * Math.sin(Math.atan2(off.y, off.x) * 5 + 1))
    ;(off.length() < ragged ? patch : shell).push(...into)
  }
  const geometry = (xs: number[]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xs, 3))
    g.computeVertexNormals()
    return g
  }
  sphere.dispose()
  return { shell: geometry(shell), patch: geometry(patch) }
}

const dome = standIn('opening.dome', (root) => {
  const concrete = matte(0x9a9c94, { side: T.DoubleSide })
  const rib = matte(0x3c4044)
  const { shell, patch } = domeShell()
  mesh(root, shell, concrete, [0, 0, 0], 'shell')
  const whole = mesh(root, patch, concrete, [0, 0, 0], 'patch')
  // The floor, a shade lighter than the walls, with a darker ring at the wall.
  mesh(root, new T.CircleGeometry(DOME_RADIUS, 48).rotateX(-Math.PI / 2), matte(0x6f736e), [0, 0.04, 0])
  mesh(root, new T.RingGeometry(DOME_RADIUS - 0.8, DOME_RADIUS, 48).rotateX(-Math.PI / 2), matte(0x2e3134), [0, 0.05, 0])
  // Ribs over the dome, so its curve reads from inside, and a ring where the wall meets the floor.
  for (let i = 0; i < 6; i++) {
    const arc = mesh(root, new T.TorusGeometry(DOME_RADIUS - 0.06, 0.09, 4, 32, Math.PI), rib)
    arc.rotation.y = (i / 6) * Math.PI
  }
  mesh(root, new T.TorusGeometry(DOME_RADIUS - 0.4, 0.12, 4, 48), rib, [0, 2.2, 0]).rotation.x = Math.PI / 2
  // The way out: a frame round the tunnel's mouth and a lit strip over it.
  const frame = matte(0x24282b)
  box(root, frame, [0.35, MOUTH.height, 0.5], [-MOUTH.half - 0.15, MOUTH.height / 2, DOME_RADIUS - 0.75])
  box(root, frame, [0.35, MOUTH.height, 0.5], [MOUTH.half + 0.15, MOUTH.height / 2, DOME_RADIUS - 0.75])
  box(root, frame, [MOUTH.half * 2 + 0.65, 0.35, 0.5], [0, MOUTH.height + 0.1, DOME_RADIUS - 0.75])
  box(root, glow(0xf4f1d8, 2.2), [MOUTH.half * 2, 0.12, 0.08], [0, MOUTH.height + 0.38, DOME_RADIUS - 1.02])
  // Red emergency lamps on the wall either side, the one colour the night print keeps.
  for (const x of [-4.6, 4.6]) box(root, glow(0xff2a10, 2.5), [0.3, 0.2, 0.15], [x, 3.4, -Math.sqrt(DOME_RADIUS ** 2 - x * x - 3.4 ** 2) + 0.2])
  // Torn: the patch is gone, shards of the shell hang in round the hole, rubble lies under it.
  const torn = new T.Group()
  root.add(torn)
  // Small, dark and bent in at the rim, so the hole's edge reads ragged rather than as boards in the air.
  const shard = matte(0x4a4c48, { side: T.DoubleSide })
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.3
    const s = box(torn, shard, [0.35 + (i % 3) * 0.15, 0.06, 0.3 + (i % 2) * 0.2], [TEAR.x + Math.cos(angle) * TEAR_RADIUS * 0.85, TEAR.y + Math.sin(angle) * TEAR_RADIUS * 0.75, TEAR.z + 0.25])
    s.rotation.set(1.3 + (i % 3) * 0.2, angle, 0.4 * Math.sin(i * 2.1))
  }
  const rubble = matte(0x5d605c)
  for (let i = 0; i < 9; i++) box(torn, rubble, [0.3 + (i % 3) * 0.2, 0.2 + (i % 2) * 0.15, 0.35 + (i % 4) * 0.1], [Math.sin(i * 2.4) * 1.6, 0.15, TEAR.z + 1.2 + Math.cos(i * 1.7) * 0.7]).rotation.y = i
  return (clip) => {
    const breached = clip === 'breached'
    whole.visible = !breached
    torn.visible = breached
  }
}, { idle: 0, breached: 0 })

// ---------------------------------------------------------------- the tunnel

const TUNNEL = { length: 24, half: 1.2, height: 3 } as const

const tunnel = standIn('opening.tunnel', (root) => {
  const wall = matte(0x7d807a)
  const dark = matte(0x2b2e30)
  const L = TUNNEL.length
  box(root, matte(0x55585a), [TUNNEL.half * 2 + 0.6, 0.08, L], [0, 0.04, 0])
  box(root, wall, [0.3, TUNNEL.height, L], [-TUNNEL.half - 0.15, TUNNEL.height / 2, 0])
  box(root, wall, [0.3, TUNNEL.height, L], [TUNNEL.half + 0.15, TUNNEL.height / 2, 0])
  box(root, matte(0x5f625e), [TUNNEL.half * 2 + 0.6, 0.3, L], [0, TUNNEL.height + 0.15, 0])
  // Ribs every 3 m, pipes along the right wall, dark bands across the floor: you see yourself run.
  for (let z = -L / 2 + 1.5; z < L / 2; z += 3) {
    box(root, dark, [0.18, TUNNEL.height, 0.25], [-TUNNEL.half + 0.02, TUNNEL.height / 2, z])
    box(root, dark, [0.18, TUNNEL.height, 0.25], [TUNNEL.half - 0.02, TUNNEL.height / 2, z])
    box(root, dark, [TUNNEL.half * 2, 0.18, 0.25], [0, TUNNEL.height - 0.08, z])
    box(root, dark, [TUNNEL.half * 2, 0.012, 0.5], [0, 0.09, z + 1.5])
  }
  for (const y of [2.3, 2.55]) {
    const pipe = mesh(root, new T.CylinderGeometry(0.07, 0.07, L, 6), matte(0x3d4245), [TUNNEL.half - 0.18, y, 0])
    pipe.rotation.x = Math.PI / 2
  }
  // Strip lights on the ceiling, every 4 m.
  const strip = glow(0xfff6dc, 1.6)
  for (let z = -L / 2 + 2; z < L / 2; z += 4) box(root, strip, [0.25, 0.06, 1.2], [0, TUNNEL.height - 0.03, z])
  // Outside: an earth berm over the tunnel, and a concrete face round the doorway at the door's end.
  const earth = matte(0x3f4a32)
  const berm = mesh(root, new T.CylinderGeometry(3.6, 3.6, L, 18, 1, true, -Math.PI / 2, Math.PI), earth, [0, 0, 0])
  // The half above the ground, its axis along the tunnel.
  berm.rotation.x = -Math.PI / 2
  const face = matte(0x8d8f88)
  box(root, face, [2.2, 3.6, 0.6], [-TUNNEL.half - 1.1 - 0.2, 1.8, L / 2])
  box(root, face, [2.2, 3.6, 0.6], [TUNNEL.half + 1.1 + 0.2, 1.8, L / 2])
  box(root, face, [TUNNEL.half * 2 + 0.4, 0.6, 0.6], [0, TUNNEL.height + 0.3, L / 2])
  return () => {}
})

// ---------------------------------------------------------------- the door

const DOOR = { width: 2.4, height: 2.6, thick: 0.16, openDegrees: 100 } as const

const door = standIn('opening.door', (root) => {
  const steel = matte(0x6b7174, { metalness: 0.2, roughness: 0.6 })
  const frame = matte(0x2a2d2f)
  box(root, frame, [0.4, DOOR.height, 0.6], [-DOOR.width / 2 - 0.2, DOOR.height / 2, 0])
  box(root, frame, [0.4, DOOR.height, 0.6], [DOOR.width / 2 + 0.2, DOOR.height / 2, 0])
  box(root, frame, [DOOR.width + 0.8, 0.6, 0.6], [0, DOOR.height + 0.3, 0])
  // A red lamp over the door, on both faces.
  box(root, glow(0xff2a10, 2.4), [0.35, 0.18, 0.7], [0, DOOR.height + 0.4, 0])
  // The leaf hangs on a hinge at the right jamb (seen walking in) and swings out to lie against the face.
  const hinge = new T.Group()
  hinge.position.set(DOOR.width / 2, 0, 0.32)
  root.add(hinge)
  const leaf = new T.Group()
  leaf.position.set(-DOOR.width / 2, 0, 0)
  hinge.add(leaf)
  box(leaf, steel, [DOOR.width - 0.04, DOOR.height - 0.04, DOOR.thick], [0, DOOR.height / 2, 0])
  // Hazard bands and a wheel on both faces: dark on the steel, so the leaf reads as a door.
  const band = matte(0x1d1f21)
  for (let i = 0; i < 4; i++) box(leaf, band, [DOOR.width - 0.1, 0.16, DOOR.thick + 0.02], [0, 0.35 + i * 0.6, 0])
  for (const z of [-1, 1]) {
    const wheel = mesh(leaf, new T.TorusGeometry(0.32, 0.05, 6, 14), band, [0.4, 1.35, z * (DOOR.thick / 2 + 0.06)])
    wheel.rotation.y = 0
  }
  return (clip, t) => {
    if (clip === 'open') {
      hinge.rotation.y = (DOOR.openDegrees * Math.PI) / 180
      return
    }
    // closed: 0 to 1 swings it shut; after that it shakes as something hits it, dying away.
    const swing = 1 - smooth(Math.min(t, 1))
    const after = Math.max(0, t - 1)
    const rattle = after > 0 ? 0.035 * Math.sin(after * 47) * Math.exp(-after * 3) : 0
    hinge.rotation.y = ((DOOR.openDegrees * Math.PI) / 180) * swing + rattle
  }
}, { open: 0, closed: 1 })

// ---------------------------------------------------------------- the claw

const claw = standIn('opening.claw', (root) => {
  const hide = matte(0x2c3528)
  const scute = matte(0x151a13)
  const bone = matte(0xe9e3cd)
  const blood = matte(0x9a0e06)
  // The arm comes down from behind and above to the wrist; thick at the shoulder (its top, turned back and up).
  const arm = mesh(root, new T.CylinderGeometry(0.5, 0.26, 5, 9), hide)
  arm.position.set(0, 1.55, -3.2)
  arm.rotation.x = -1.15
  for (let i = 0; i < 7; i++) {
    const s = mesh(root, new T.ConeGeometry(0.1, 0.42, 4), scute, [0, 0.95 + i * 0.36, -1.0 - i * 0.66])
    s.rotation.x = -0.5
  }
  const wrist = mesh(root, new T.SphereGeometry(0.36, 9, 7), hide, [0, 0.55, -0.6])
  wrist.scale.set(1.25, 0.8, 1.3)
  // Three long talons and a short thumb, each two pieces, on a knuckle that curls in as the claw closes.
  const talons: { knuckle: T.Group; spread: number; thumb: boolean }[] = []
  const tips: T.Mesh[] = []
  for (const [x, spread, thumb] of [[-0.3, -0.42, false], [0, 0, false], [0.3, 0.42, false], [0, Math.PI, true]] as const) {
    const knuckle = new T.Group()
    knuckle.position.set(x, 0.55, -0.35)
    root.add(knuckle)
    const length = thumb ? 0.6 : 1
    const base = mesh(knuckle, new T.CylinderGeometry(0.1, 0.15, length, 6), bone, [0, 0, length / 2])
    base.rotation.x = Math.PI / 2
    const bend = new T.Group()
    bend.position.set(0, 0, length)
    bend.rotation.x = 0.7
    knuckle.add(bend)
    const point = mesh(bend, new T.ConeGeometry(0.1, length * 0.9, 6), bone, [0, 0, length * 0.45])
    point.rotation.x = Math.PI / 2
    const tip = mesh(bend, new T.ConeGeometry(0.06, 0.3, 5), blood, [0, 0, length * 0.8])
    tip.rotation.x = Math.PI / 2
    tips.push(tip)
    talons.push({ knuckle, spread, thumb })
  }
  return (_clip, t) => {
    // attack: open wide as it comes in, shut on the man at half, held shut as it leaves.
    const shut = smooth((t - 0.3) / 0.2)
    for (const { knuckle, spread, thumb } of talons) {
      if (thumb) knuckle.rotation.set(-0.9 + shut * 0.8, Math.PI, 0)
      else knuckle.rotation.set(-0.35 + shut * 1.25, spread * (1 - shut * 0.55), 0)
    }
    for (const tip of tips) tip.visible = t > 0.5
  }
}, { attack: 1 })

// ---------------------------------------------------------------- the map

/** A picture of a park from above, the same on the ground and in the hand: green, paths, pens, a dome. */
const parkPicture = () =>
  canvasTexture(256, 192, (ctx) => {
    ctx.fillStyle = '#e9e2c8'
    ctx.fillRect(0, 0, 256, 192)
    ctx.fillStyle = '#9cbf86'
    ctx.fillRect(14, 14, 228, 164)
    ctx.strokeStyle = '#6d5b3a'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(30, 160)
    ctx.lineTo(90, 120)
    ctx.lineTo(160, 130)
    ctx.lineTo(220, 60)
    ctx.moveTo(90, 120)
    ctx.lineTo(70, 40)
    ctx.stroke()
    ctx.strokeStyle = '#2f3b2a'
    ctx.lineWidth = 3
    for (const [x, y, w, h] of [[40, 30, 50, 40], [150, 40, 50, 45], [170, 140, 50, 30]]) ctx.strokeRect(x!, y!, w!, h!)
    ctx.fillStyle = '#c7c9c2'
    ctx.beginPath()
    ctx.arc(110, 150, 12, Math.PI, 0)
    ctx.fill()
    ctx.strokeStyle = '#b01c10'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 244, 180)
  })

const mapOnGround = standIn('opening.map', (root) => {
  const paper = new T.MeshStandardMaterial({ map: parkPicture(), roughness: 1, emissive: 0x2a2820 })
  const folded = mesh(root, new T.BoxGeometry(0.42, 0.03, 0.3), [matte(0xd9d1b4), matte(0xd9d1b4), paper, matte(0xd9d1b4), matte(0xd9d1b4), matte(0xd9d1b4)], [0, 0.03, 0])
  folded.rotation.y = 0.2
  box(root, matte(0xb01c10), [0.42, 0.035, 0.04], [0, 0.035, 0.13]).rotation.y = 0.2
  return () => {}
})

const mapInHand = standIn('fp.map', (root) => {
  const sheet = new T.Group()
  root.add(sheet)
  const paper = new T.MeshStandardMaterial({ map: parkPicture(), roughness: 1, side: T.DoubleSide, emissive: 0x3a362a })
  const left = mesh(sheet, new T.PlaneGeometry(0.26, 0.36), paper, [-0.13, 0, 0])
  const right = mesh(sheet, new T.PlaneGeometry(0.26, 0.36), paper, [0.13, 0, 0])
  // The fold: two halves of one picture, a little open toward you.
  const uv = (m: T.Mesh, from: number) => {
    const at = m.geometry.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < at.count; i++) at.setX(i, from + at.getX(i) * 0.5)
  }
  uv(left, 0)
  uv(right, 0.5)
  left.rotation.y = 0.18
  right.rotation.y = -0.18
  return (_clip, t) => {
    // Raised from the hands to the eye over the first half second.
    const up = smooth(t / 0.5)
    sheet.position.set(0, -0.38 + up * 0.26, -0.46)
    sheet.rotation.x = -0.55 + up * 0.35
  }
}, { idle: 3 })

/** The opening's stand-ins, registered by src/assets/registry.ts until the artist's models replace them by name. */
export const assets: AssetDef[] = [dome, tunnel, door, claw, mapOnGround, mapInHand]
