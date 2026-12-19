import { expect, it } from 'vitest'
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'
import { tile } from './ink.ts'
import { fightFrames, riseAdvance } from './second-fight.ts'
import { animalGaze, watcherGaze } from './gaze.ts'

for (const name of ['animal.velociraptor', 'animal.dilophosaurus'] as const) {
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  const small = name === 'animal.velociraptor'
  it(name + ' joins the actual stance, feet, wrists and raised crest, even after a seek', () => {
    const a = make()
    const pose = (clip: string, t: number) => {
      a.setPose(clip, t)
      a.root.updateMatrixWorld(true)
      const data: number[] = []
      a.root.traverse(o => {
        data.push(...o.matrixWorld.elements)
        if (o instanceof InstancedMesh) data.push(...o.instanceMatrix.array)
        if (o instanceof Mesh) for (const attribute of ['position', 'paint']) {
          for (const n of o.geometry.getAttribute(attribute).array) data.push(n)
        }
      })
      return data
    }
    function same(first: number[], second: number[]) {
      let error = 0
      for (let i = 0; i < first.length; i++) error = Math.max(error, Math.abs(first[i]! - second[i]!))
      expect(error).toBeLessThan(1e-5)
    }
    for (const side of [-1, 1]) {
      Object.assign(a.root.userData, { packFocus: true, stance: side + 1, lifeSeed: 1.37, packSide: side, woundSide: side })
      same(pose('watch', 0), pose('rise', 0))
      for (const [clip, next] of [['rise', 'warn'], ['mourn', 'warn'], ['struck', 'limpRun'], ['pace', 'pace']] as const) {
        const end = pose(clip, a.clipLength(clip))
        a.setPose('mourn', .96)
        same(end, pose(next, 0))
        same(end, pose(clip, a.clipLength(clip) * (clip === 'pace' ? 3 : 2.1)))
      }
    }
    a.dispose()
  })

  it(name + ' keeps a foot on grade throughout both versions of the gestures', () => {
    const a = make()
    let low = Infinity, high = -Infinity
    for (const side of [-1, 0, 1]) {
      Object.assign(a.root.userData, { packSide: side, woundSide: side, packFocus: true })
      for (const clip of ['watch', 'pace', 'mourn', 'struck', 'rise', 'limpRun']) {
        for (let f = 0; f <= 64; f++) {
          a.setPose(clip, a.clipLength(clip) * f / 64)
          const floor = bounds(a.root).min.y
          low = Math.min(low, floor)
          high = Math.max(high, floor)
        }
      }
    }
    expect(low).toBeGreaterThan(-.018)
    expect(high).toBeLessThan(.036)
    expect(a.root.matrix.equals(new Matrix4())).toBe(true)
    a.dispose()
  })

  it(name + ' touches the fallen head twice, opens the jaw uphill and faces you again', () => {
    const a = make()
    const skull = a.root.getObjectByName('skull')!
    const chin = a.root.getObjectByName('mandible')!
    const contact = (f: number) => {
      a.setPose('mourn', f / 30)
      return skull.localToWorld(new Vector3(0, -.17, .46))
    }
    for (const side of [-1, 1]) {
      a.root.userData.packSide = side
      for (const f of fightFrames.touches) {
        const tip = contact(f)
        const target = small ? new Vector3(side * 1.415, .53, .506) : new Vector3(side * 2.22, .86, .99)
        expect(tip.distanceTo(target)).toBeLessThan(.04)
        expect(chin.rotation.x).toBeLessThan(.1)
        expect(contact(13).y - tip.y).toBeGreaterThan(.6)
      }
      for (const f of [fightFrames.cry, 40, 53]) {
        contact(f)
        expect(skull.getWorldDirection(new Vector3()).y).toBeGreaterThan(.82)
        expect(chin.rotation.x).toBeGreaterThan(1.1)
        expect(skull.userData.flushed).toBe(true)
      }
      contact(64)
      expect(skull.getWorldDirection(new Vector3()).z).toBeGreaterThan(.95)
    }
    a.dispose()
  })

  it(name + ' throws the chest away from the round, catches the weak knee and looks back at it', () => {
    const a = make()
    const skull = a.root.getObjectByName('skull')!
    const chest = skull.parent!
    for (const side of [-1, 1]) {
      a.root.userData.woundSide = side
      a.setPose('struck', 2 / 30)
      expect(chest.position.x * side).toBeLessThan(-.14)
      expect(skull.getWorldDirection(new Vector3()).x * side).toBeLessThan(-.4)
      const high = chest.position.y
      a.setPose('struck', 8 / 30)
      expect(high - chest.position.y).toBeGreaterThan(.2)
      expect(skull.getWorldDirection(new Vector3()).x * side).toBeGreaterThan(.6)
      const low = chest.position.y
      a.setPose('struck', 12 / 30)
      expect(chest.position.y - low).toBeGreaterThan(.1)
    }
    a.dispose()
  })

  it(name + ' stains only the hit flank and removes the stain on restore', () => {
    const a = make()
    const chest = a.root.getObjectByName('skull')!.parent as Mesh
    const colour = chest.geometry.getAttribute('paint')
    const p = chest.geometry.getAttribute('position')
    for (const side of [-1, 1, 0]) {
      a.root.userData.woundSide = side
      for (const clip of ['struck', 'limpRun', 'watch']) {
        a.setPose(clip, .21)
        let count = 0
        for (let i = 0; i < colour.count; i++) {
          if (colour.getW(i) !== tile.flushed) continue
          expect(p.getX(i) * side).toBeGreaterThan(0)
          count++
        }
        expect(count > 0).toBe(!!side)
      }
    }
    a.dispose()
  })

  it(name + ' plants on the long step and at both walking stops', () => {
    const a = make()
    const legs: InstancedMesh[] = []
    a.root.traverse(o => { if (o instanceof InstancedMesh) legs.push(o) })
    const feet = legs[2]!
    function ankle(clip: string, t: number, i: number) {
      a.root.position.z = clip === 'rise' ? riseAdvance(name, t) : t
      a.setPose(clip, t)
      a.root.updateMatrixWorld(true)
      const m = new Matrix4()
      feet.getMatrixAt(i, m)
      return new Vector3().setFromMatrixPosition(m.premultiply(feet.matrixWorld))
    }
    const plant = fightFrames.plant / 30
    expect(ankle('rise', 0, 0).distanceTo(ankle('rise', plant, 0))).toBeLessThan(.001)
    expect(ankle('rise', plant, 1).distanceTo(ankle('rise', .8, 1))).toBeLessThan(.001)
    const period = a.clipLength('pace')
    for (const i of [0, 1]) {
      const t = i * period / 2
      expect(ankle('pace', t, i).distanceTo(ankle('pace', t + .55 * period, i))).toBeLessThan(.001)
    }
    a.dispose()
  })

  it(name + ' keeps the actual pin centres, drops the hurt side, blinks and looks away', () => {
    const a = make()
    const eye = new Vector3(0, 1.65, 24)
    const read = (t = 0) => watcherGaze(name, a.root, eye, t)
    a.root.userData.packFocus = true
    a.setPose('watch', 0)
    const whole = read()!
    expect(whole.watcher).toBe(true)
    expect(whole.left).toEqual(animalGaze(name, a.root).left)
    expect(read(3.22)).toBeNull()
    expect(read(3.35)).toEqual(whole)
    for (const side of [-1, 1]) {
      a.root.userData.woundSide = side
      a.setPose('watch', 0)
      const hurt = read()!
      expect((hurt.left.y + hurt.right.y) / 2).toBeLessThan(whole.left.y - .4)
      expect((hurt.left.y - hurt.right.y) * side).toBeGreaterThan(.18)
      a.root.rotation.y = -side * Math.PI / 2
      a.root.userData.packSide = side
      for (const u of [0, .25, .5, .75]) {
        a.setPose('pace', u * a.clipLength('pace'))
        expect(read()).not.toBeNull()
      }
      a.root.rotation.y = 0
      expect(read()).toBeNull()
    }
    a.dispose()
  })
}
