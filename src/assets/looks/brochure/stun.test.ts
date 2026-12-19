import { expect, it } from 'vitest'
import { Box3, Group, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { bounds } from './measure.ts'
import { flinchHeld, flinchSeconds, hurtVariant } from './hurt.ts'
import { windUp, riseSeconds } from './save.ts'
import { breathSeconds, stageStun, stunBeats, stunTracks, raptorStun } from './stun.ts'

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')
const { meet, down } = stunBeats
const camera = new PerspectiveCamera(52, 1.6, 0.09, 34)
camera.position.y = 1.65
camera.rotation.x = -0.155
camera.updateMatrixWorld(true)

const tracks = { ...stunTracks, 'animal.velociraptor': raptorStun }
for (const name of Object.keys(tracks) as (keyof typeof tracks)[]) {
  const { man, clearance } = tracks[name]
  it(name + ' reaches the guard, clears the eye and stays inside its swept rectangle', () => {
    const animal = make(name), guard = make('person.detail', 12), stain = make('prop.fall')
    const at = (t: number, mirror = false) =>
      stageStun(guard, animal, name, new Vector3(), 0, t, mirror, stain, breathSeconds)
    const area = new Box3()
    const gun = guard.root.getObjectByName('detail rifle')!
    const cap = guard.root.getObjectByName('head')!
    const end = down + breathSeconds + riseSeconds
    let entry = Infinity
    // One full breath then recovery, measured at 40 Hz on the actual
    // vertices. All other breaths have exactly the same swept volume.
    for (let i = -20; i <= Math.ceil(end * 40); i++) {
      at(i / 40)
      if (Math.abs(cap.getWorldPosition(new Vector3()).project(camera).x) < 1) entry = Math.min(entry, i / 40)
      area.union(bounds(animal.root)).union(bounds(guard.root)).union(bounds(stain.root))
    }
    expect(entry).toBe(man === 'thrown' ? 0.325 : 0.35)
    const [left, right, ahead, behind, height] = clearance
    expect(-area.min.x).toBeLessThan(left)
    expect(area.max.x).toBeLessThan(right)
    expect(-area.min.z).toBeLessThan(ahead)
    expect(area.max.z).toBeLessThan(behind - 0.5)
    expect(area.max.y).toBeLessThan(height)
    expect(area.min.y).toBeGreaterThan(-0.01)
    expect(guard.clipLength(man)).toBe(down + windUp)
    expect(animal.clipLength('stunFall')).toBe(down + windUp)
    at(0)
    expect(Math.abs(gun.localToWorld(new Vector3(0, 0.005, 0.515)).project(camera).x)).toBeGreaterThan(1)
    at(meet)
    const hit = guard.root.position.clone()
    const point = (part: string, x: number, y: number, z: number) =>
      animal.root.getObjectByName(part)!.localToWorld(new Vector3(x, y, z))
    const target = cap.localToWorld(new Vector3(0, -0.13, 0))
    if (name === 'animal.triceratops') expect(point('head', -0.896, 1.019, 1.723).distanceTo(target)).toBeLessThan(0.33)
    if (name === 'animal.velociraptor') expect(point('skull', 0, -.1, .35).distanceTo(target)).toBeLessThan(.22)
    if (name === 'animal.apex') expect(point('skull', 0, -0.55, 2).distanceTo(target)).toBeLessThan(0.47)
    if (name === 'animal.stegosaurus') {
      const ribs = cap.localToWorld(new Vector3(0, -0.31, 0))
      expect(point('tail', 0.854, -0.244, -2.77).distanceTo(ribs)).toBeLessThan(0.33)
    }
    if (name === 'animal.diplodocus') {
      const feet = animal.root.getObjectByName('feet') as InstancedMesh
      const matrix = new Matrix4()
      feet.getMatrixAt(2, matrix)
      const sole = feet.localToWorld(new Vector3().setFromMatrixPosition(matrix))
      expect(sole.distanceTo(hit.clone().add(new Vector3(0, 0.9, 0)))).toBeLessThan(0.5)
    }
    at(meet + 0.28)
    expect(bounds(guard.root).min.y).toBeGreaterThan(0.25)
    at(down)
    expect(stain.root.visible).toBe(true)
    expect(bounds(guard.root).max.y).toBeLessThan(0.7)
    expect(bounds(gun).max.y).toBeLessThan(0.11)
    expect(Math.abs(cap.getWorldPosition(new Vector3()).project(camera).x)).toBeLessThan(0.95)
    const thrown = guard.root.position.distanceTo(hit)
    expect(thrown).toBeGreaterThan(1)
    expect(thrown).toBeLessThan(2)
    const body = bounds(guard.root)
    expect(at(end)).toBe(true)
    expect(bounds(guard.root)).toEqual(body)
    at(meet, true)
    expect(guard.root.position.x).toBeCloseTo(-hit.x)
    expect(animal.root.scale.x).toBe(-1)
    if (name === 'animal.triceratops') {
      const sweep = new Box3()
      for (let i = Math.floor(meet * 40); i <= down * 40; i++) {
        at(i / 40, true)
        sweep.union(bounds(guard.root)).union(bounds(stain.root))
      }
      expect(sweep.max.x).toBeLessThan(left)
      expect(-sweep.min.z).toBeLessThan(ahead)
      const screen = cap.getWorldPosition(new Vector3()).project(camera)
      expect(screen.x).toBeGreaterThan(.65)
      expect(screen.x).toBeLessThan(.92)
      expect(screen.y).toBeGreaterThan(-.14)
    }
    for (const a of [guard, animal, stain]) a.dispose()
  })

  it(name + ' breathes in place and joins fall, loop, rise and hurt walk on a seek', () => {
    const a = make(name)
    const pose = (clip: string, t: number) => {
      a.setPose(clip, t)
      return bounds(a.root)
    }
    const settled = pose('stunFall', windUp + down)
    expect(pose('stunHold', 0)).toEqual(settled)
    expect(pose('stunHold', breathSeconds)).toEqual(settled)
    const head = a.root.getObjectByName(name === 'animal.apex' || name === 'animal.velociraptor' ? 'skull' : 'head')!
    const low = head.getWorldPosition(new Vector3())
    pose('stunHold', 1.1)
    expect(head.getWorldPosition(new Vector3()).y - low.y).toBeGreaterThan(0.15)
    pose('death', 10)
    expect(pose('stunRise', 0)).toEqual(settled)
    const stood = pose('stunRise', riseSeconds)
    expect(stood.max.y).toBeGreaterThan(settled.max.y + 0.48)
    expect(pose('hurtWalk', 0)).toEqual(stood)
    for (const gait of ['hurtWalk', 'hurtRun']) {
      const initial = pose(gait, 0)
      const complete = pose(gait, a.clipLength(gait))
      expect(initial.max.distanceTo(complete.max)).toBeLessThan(1e-5)
      expect(initial.min.distanceTo(complete.min)).toBeLessThan(1e-5)
      expect(a.clipLength(gait)).toBeGreaterThan(a.clipLength(gait.slice(4).toLowerCase()))
    }
    a.dispose()
  })
}

it('keeps the same grips, geometry and eye through the flinch, with ink on both hands and the receiver', () => {
  const mount = new Group()
  const lens = new PerspectiveCamera(52, 1.6, 0.09, 34)
  lens.add(mount)
  const pieces = (variant: number) => [make('fp.hands', variant), make('fp.rifle', variant)]
  const clean = pieces(0), hurt = pieces(hurtVariant)
  for (const a of [...clean, ...hurt]) mount.add(a.root)
  for (const [i, a] of hurt.entries()) {
    const other = clean[i]!
    expect(a.clipLength('flinch')).toBeLessThan(0.5)
    let ink = 0, calls = 0, triangles = 0
    a.root.traverseVisible(node => {
      if (!(node instanceof Mesh)) return
      calls++
      triangles += node.geometry.getAttribute('position').count / 3
      if (node.geometry.getAttribute('uv').getY(0) < -8) ink++
    })
    expect(calls).toBe(i ? 2 : 4)
    expect(triangles).toBeLessThanOrEqual(i ? 872 : 1618)
    expect(ink).toBe(i ? 1 : 4)
    for (const clip of other.clips) {
      a.setPose(clip, 0.12)
      other.setPose(clip, 0.12)
      expect(bounds(a.root)).toEqual(bounds(other.root))
    }
    a.setPose('idle', 0)
    const initial = bounds(a.root)
    a.setPose('flinch', flinchSeconds)
    expect(bounds(a.root)).toEqual(initial)
  }
  const fists: Mesh[] = []
  hurt[0]!.root.traverseVisible(o => {
    if (o instanceof Mesh && o.geometry.getAttribute('position').count > 1000) fists.push(o)
  })
  expect(fists).toHaveLength(2)
  for (let i = 0; i <= 38; i++) {
    flinchHeld(mount, i / 100)
    for (const fist of fists) {
      fist.updateWorldMatrix(true, false)
      const p = fist.geometry.getAttribute('position'), v = new Vector3()
      let visible = 0
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(fist.matrixWorld).project(lens)
        if (v.y > -1 && v.y < 0 && Math.abs(v.x) < 1) visible++
      }
      expect(visible / p.count).toBeGreaterThan(0.35)
    }
  }
  expect(lens.quaternion.w).toBe(1)
  for (const a of [...clean, ...hurt]) a.dispose()
})
