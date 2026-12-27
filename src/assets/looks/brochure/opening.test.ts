import { describe, expect, it } from 'vitest'
import { Group, Mesh, Raycaster, Vector3, Box3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { tile } from './ink.ts'
import { lookStock, shadowPass } from './index.ts'

const limits = [
  ['opening.dome', 4200, 3900, 1, 124],
  ['opening.claw', 1700, 1700, 7, 84],
  ['opening.tunnel', 3100, 2800, 1, 12],
  ['opening.door', 1600, 1500, 1, 12],
  ['opening.map', 90, 90, 1, 0],
  ['fp.map', 650, 650, 2, 0],
  ['fp.hands', 1650, 1650, 4, 0],
  ['fp.rifle', 900, 900, 2, 0],
  ['fp.flare', 330, 330, 2, 0],
] as const

for (const look of ['builder', 'breach'] as const)
  describe('opening ' + look, () => {
    function make(name: AssetName) {
      const a = getAsset(name, assetSpec(name).size, 0, look)
      new Group().add(a.root)
      return a
    }
    for (const [name, day, night, calls, shadow] of limits)
      it(name + ' shares all stock in every pose', () => {
        const a = make(name)
        let triangles = 0,
          draws = 0,
          casts = 0
        for (const clip of a.clips.length ? a.clips : [''])
          for (const t of [0, 0.39, 0.5, 0.56, 1.03, 3]) {
            a.setPose(clip, t)
            let count = 0,
              n = 0
            a.root.traverseVisible((m) => {
              if (!(m instanceof Mesh)) return
              expect(m.material).toBe(lookStock(look).stock)
              count += m.geometry.getAttribute('position').count / 3
              n++
            })
            triangles = Math.max(triangles, count)
            draws = Math.max(draws, n)
            if (look === 'builder') {
              const pass = shadowPass([a.root])
              casts = Math.max(casts, pass.mesh.geometry.getAttribute('position').count / 3)
              pass.dispose()
            }
          }

        expect(triangles).toBeGreaterThan(0)
        expect(triangles).toBeLessThanOrEqual(look === 'builder' ? day : night)
        expect(draws).toBeLessThanOrEqual(calls)
        expect(casts).toBeLessThanOrEqual(shadow)
        a.dispose()
      })

    it('leaves an escape route, a real hole above the desk, and a window through the door', () => {
      function cast(name: AssetName, x: number, y: number, z: number, dz: number, far: number) {
        const a = make(name),
          ray = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, dz), 0, far)
        const hit = (clip: string, t = 0) => {
          a.setPose(clip, t)
          a.root.updateMatrixWorld(true)
          const meshes: Mesh[] = []
          a.root.traverseVisible((m) => {
            if (m instanceof Mesh) meshes.push(m)
          })
          return ray.intersectObjects(meshes, false).length > 0
        }
        return { hit, dispose: a.dispose }
      }
      // Across the missing chart the lower courses must still stop the
      // view from the desk, including rays just to either side of it.
      for (const x of [-2.4, -1, 0, 1, 2.4]) for (const y of [0.22, 1.64, 1.93]) {
        const wall = cast('opening.dome', x, y, -7.04, -1, 1.4)
        expect(wall.hit('breached')).toBe(true)
        wall.dispose()
      }
      const tear = cast('opening.dome', 0, 2.26, -3.5, -1, 10)
      expect(['idle', 'breached', 'idle'].map((c) => tear.hit(c))).toEqual([true, false, true])
      tear.dispose()
      for (const x of [-0.95, 0, 0.95]) {
        const mouth = cast('opening.dome', x, 1.64, 0, 1, 12)
        expect(mouth.hit('breached')).toBe(false)
        mouth.dispose()
        const bore = cast('opening.tunnel', x, 1.64, -13, 1, 26)
        expect(bore.hit('')).toBe(false)
        bore.dispose()
      }
      const glass = cast('opening.door', 0, 1.64, 4, -1, 6)
      expect(glass.hit('closed', 3)).toBe(false)
      glass.dispose()
      const door = cast('opening.door', 0, 0.9, 4, -1, 6)
      expect([door.hit('open'), door.hit('closed', 0), door.hit('closed', 1), door.hit('open')]).toEqual([
        false,
        false,
        true,
        false,
      ])
      door.dispose()
    })

    it('times closure and the wet edge to the normalized sweep, including a rewind', () => {
      const claw = make('opening.claw')
      expect(claw.clipLength('attack')).toBe(1)
      function grip(t: number) {
        claw.setPose('attack', t)
        claw.root.updateMatrixWorld(true)
        let stains = 0
        const angles: number[] = []
        claw.root.traverseVisible((o) => {
          if (!(o instanceof Mesh)) return
          const paint = o.geometry.getAttribute('paint')
          if (paint.getW(paint.count - 1) === tile.enamelRed) stains++
          angles.push(...o.matrixWorld.elements)
        })
        return { stains, angles }
      }
      const open = grip(0)
      expect(grip(0.3)).toEqual(open)
      const shut = grip(0.5)
      expect(shut.stains).toBe(0)
      expect(shut.angles).not.toEqual(open.angles)
      expect(grip(0.8)).toEqual({ stains: look === 'breach' ? 3 : 0, angles: shut.angles })
      expect(grip(0.1)).toEqual(open)
      claw.dispose()
    })

    it('keeps the hinge at the same end through the swing and damps the impact', () => {
      const door = make('opening.door')
      function reach(t: number) {
        door.setPose('closed', t)
        return new Box3().setFromObject(door.root, true).max.z
      }
      expect(reach(0)).toBeGreaterThan(2.6)
      expect(reach(0.5)).toBeGreaterThan(2)
      const shut = reach(1)
      // As far as its dogs stand out: its wheel is a thing of its own, that turns (opening.wheel).
      expect(shut).toBeCloseTo(0.529, 2)
      expect(reach(1.03)).toBeGreaterThan(shut + 0.01)
      expect(reach(3)).toBeCloseTo(shut, 3)
      expect(reach(0)).toBeGreaterThan(2.6)
      door.dispose()
    })

    it('provides one rectangular, replaceable full-UV map face, and raises it in half a second', () => {
      const a = make('fp.map')
      const face = a.root.getObjectByName('face') as Mesh
      const pos = face.geometry.getAttribute('position'),
        uv = face.geometry.getAttribute('uv')
      const corners = new Set<string>()
      expect(pos.count).toBe(6)
      for (let i = 0; i < 6; i++) {
        expect(pos.getZ(i)).toBe(pos.getZ(0))
        corners.add([uv.getX(i), uv.getY(i)].join(','))
      }
      expect(corners).toEqual(new Set(['0,0', '1,0', '0,1', '1,1']))
      const height = (t: number) => {
        a.setPose('idle', t)
        return face.getWorldPosition(new Vector3()).y
      }
      expect(height(0.5) - height(0)).toBeCloseTo(0.26)
      expect(height(3)).toBeCloseTo(height(0.5))
      a.dispose()
    })
  })
