import { nearestSurface } from './save-distance.ts'
import { clearSaveSide, stageSave } from './save.ts'
import { backAwayMetres } from './night-reads.ts'
import { expect, it } from 'vitest'
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'
import { nightBrowse } from './herbivores.ts'

// Edited by actors, R186 (2), 2026-12-20: these tests hold the night browse, drawn only when asked for.
nightBrowse.on = true

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')
const pack = ['animal.velociraptor', 'animal.dilophosaurus'] as const

for (const name of ['animal.stegosaurus', 'animal.triceratops', 'animal.gallimimus', 'animal.diplodocus'] as const) {
  it(name + ' crops low, shifts across its feet and raises its head to defend itself', () => {
    const a = make(name)
    const head = a.root.getObjectByName('head')!
    const position = new Vector3()
    for (const clip of ['idle', 'walk']) {
      let low = Infinity, high = -Infinity, across = 0
      for (let i = 0; i < 60; i++) {
        a.setPose(clip, a.clipLength(clip) * i / 60)
        head.getWorldPosition(position)
        high = Math.max(high, position.y)
        low = Math.min(low, position.y)
        across = Math.max(across, Math.abs(position.x))
        expect(bounds(a.root).min.y).toBeGreaterThan(-.01)
      }
      expect(high).toBeLessThan(name === 'animal.diplodocus' ? 3.1 : 1.85)
      expect(high - low).toBeGreaterThan(.08)
      expect(across).toBeGreaterThan(.16)
    }
    a.setPose('roar', .7)
    expect(head.getWorldPosition(position).y).toBeGreaterThan(1.5)
    a.dispose()
  })
}

for (const name of pack) {
  it(name + ' carries the limp across the hips and trails the tip at grade through every hitch', () => {
    const a = make(name)
    const tail = a.root.getObjectByName('tail') as Mesh
    const uv = tail.geometry.getAttribute('uv')
    for (const side of [-1, 1]) for (const clip of ['limpRun', 'limp']) {
      Object.assign(a.root.userData, { woundSide: side, travelYaw: side * 1.8 })
      let low = Infinity, high = -Infinity
      for (let f = 0; f <= 60; f++) {
        a.setPose(clip, a.clipLength(clip) * f / 60)
        const x = tail.parent!.getWorldPosition(new Vector3()).x
        high = Math.max(x, high)
        low = Math.min(x, low)
        const y = bounds(tail).min.y
        expect(y).toBeGreaterThan(0)
        expect(y).toBeLessThan(.25)
        expect(uv.getY(0)).toBe(5)
      }
      expect(high - low).toBeGreaterThan(.4)
    }
    delete a.root.userData.woundSide
    a.setPose('walk', 0)
    expect(uv.getY(0)).toBe(1)
    a.dispose()
  })
}

for (const name of pack) {
  it(name + ' clears the saved eye, including the frill and every toe between shot and launch', () => {
    const a = make(name), guard = make('person.detail', 12)
    const mark = new Vector3(3, .4, -5), eye = mark.clone()
    eye.y += 1.65
    for (const mirror of [false, true]) {
      let gap = Infinity, worst = 0, z = Infinity
      for (let i = -60; i <= 270; i++) {
        stageSave(guard, a, name, 'saveSide', mark, 0, i / 120, mirror)
        const d = nearestSurface(a.root, eye)
        z = Math.min(z, mark.z - bounds(a.root).max.z)
        if (d < gap) { gap = d; worst = i }
      }
      expect(gap, String(worst / 120)).toBeGreaterThan(2.2)
      expect(z).toBeGreaterThan(2.05)
    }
    a.dispose()
    guard.dispose()
  })

  it(name + ' restores clearance after the actor blends in from the strike mark', () => {
    const a = make(name), guard = make('person.detail', 12)
    const mark = new Vector3(-2, 1, 5), eye = mark.clone()
    eye.y += 1.65
    const yaw = .76
    for (const mirror of [false, true]) for (const t of [-.5, 0, .4, .53, .6]) {
      const head = a.root.getObjectByName('skull')!
      head.scale.z = 1.35
      stageSave(guard, a, name, 'saveSide', mark, yaw, t, mirror)
      expect(head.scale.z).toBe(1)
      expect(clearSaveSide(a, eye, yaw)).toBe(0)
      a.root.position.add(new Vector3(2 * Math.sin(yaw), 0, 2 * Math.cos(yaw)))
      head.rotation.y += mirror ? -.3 : .3
      expect(clearSaveSide(a, eye, yaw)).toBeGreaterThan(0)
      expect(nearestSurface(a.root, eye)).toBeGreaterThanOrEqual(2.04999)
      expect(clearSaveSide(a, eye, yaw)).toBeLessThan(1e-6)
    }
    a.dispose()
    guard.dispose()
  })
}

for (const name of [...pack, 'animal.apex'] as const) {
  it(name + ' leads with the head, plants by 12 and holds its call through the unseen second', () => {
    const a = make(name)
    const head = a.root.getObjectByName('skull')!
    const jaw = head.children.find(o => o instanceof Mesh)!
    expect(a.clipLength('turnCall')).toBe(2)
    for (const yaw of [-Math.PI, -1.7, 0, .7, Math.PI]) {
      a.root.userData.callYaw = yaw
      for (let f = 0; f <= 60; f++) {
        a.setPose('turnCall', f / 30)
        const forward = head.getWorldDirection(new Vector3())
        if (f === 0) expect(forward.z * Math.cos(yaw) - forward.x * Math.sin(yaw)).toBeGreaterThan(.9)
        if (f >= 12) {
          expect(forward.z).toBeGreaterThan(.92)
          expect(jaw.rotation.x).toBeGreaterThan(.95)
        }
        expect(Math.abs(bounds(a.root).min.y)).toBeLessThan(.04)
      }
      a.setPose('wait', .4)
      expect(jaw.rotation.x).toBeLessThan(.1)
      for (const side of [-1, 1]) {
        a.root.userData.packSide = side
        for (let i = 0; i < 12; i++) {
          a.setPose('circleCall', i * .1)
          expect(head.getWorldDirection(new Vector3()).x * side).toBeGreaterThan(.92)
          expect(Math.abs(bounds(a.root).min.y)).toBeLessThan(.04)
        }
      }
    }
    a.dispose()
  })
}

for (const name of pack) {
  it(name + ' steps back on planted feet, turns and transfers the heading and gait at frame 54', () => {
    const a = make(name)
    const legs: InstancedMesh[] = []
    a.root.traverse(o => { if (o instanceof InstancedMesh) legs.push(o) })
    const feet = legs[2]!
    const at = (f: number, foot: number) => {
      a.root.position.z = -backAwayMetres(name, f / 30)
      a.setPose('backAway', f / 30)
      a.root.updateMatrixWorld(true)
      const m = new Matrix4()
      feet.getMatrixAt(foot, m)
      return new Vector3().setFromMatrixPosition(m.premultiply(feet.matrixWorld))
    }
    const world = () => {
      a.root.updateMatrixWorld(true)
      const result: number[] = []
      a.root.traverse(o => {
        if (o instanceof Mesh) result.push(...o.matrixWorld.elements)
        if (o instanceof InstancedMesh) result.push(...o.instanceMatrix.array)
      })
      return result
    }
    for (const side of [-1, 1]) for (const woundSide of [0, side, -side]) {
      Object.assign(a.root.userData, { packSide: side, woundSide, packFocus: true })
      a.root.rotation.y = 0
      expect(at(0, 1).distanceTo(at(5, 1))).toBeLessThan(.002)
      expect(at(5, 0).distanceTo(at(10, 0))).toBeLessThan(.002)
      for (let f = 0; f <= 54; f++) {
        at(f, 0)
        expect(bounds(a.root).min.y, String(f)).toBeGreaterThan(-.02)
        expect(a.root.position.x).toBe(0)
      }
      const end = world()
      a.root.rotation.y = side * Math.PI
      a.setPose(woundSide ? 'limp' : 'walk', 1 / (woundSide ? 1.5 : name === 'animal.velociraptor' ? 7 : 6))
      const start = world()
      expect(Math.max(...start.map((n, i) => Math.abs(n - end[i]!)))).toBeLessThan(1e-5)
    }
    a.dispose()
  })
}
