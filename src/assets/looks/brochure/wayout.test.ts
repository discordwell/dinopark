import { Mesh, Object3D, InstancedMesh } from 'three'
import { expect, it, vi } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { bounds } from './measure.ts'
import { wayOutPicture, relayInk, wayOutInk, parkBanners, penPlateVariant, socketVariant, tile, worldLights } from './index.ts'
import { portrait } from './wildlife.ts'
import { JOB_LAMP_INK } from './wayout.ts'

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')
function cost(root: Object3D) {
  let calls = 0, triangles = 0
  root.traverseVisible(node => {
    if (!(node instanceof Mesh)) return
    const g = node.geometry, { start, count } = g.drawRange
    triangles += Math.min(count, g.getAttribute('position').count - start) / 3 *
      (node instanceof InstancedMesh ? node.count : 1)
    calls++
  })
  return [triangles, calls]
}

it('uses the same cut paths on paper and in the corner, including both states of the lamp', () => {
  const paths: string[] = []
  vi.stubGlobal('Path2D', class { d: string; constructor(d: string) { this.d = d } })
  try {
    const c = {
      save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, stroke() {},
      fill({d}: {d: string}) { paths.push(d) },
    } as unknown as CanvasRenderingContext2D
    wayOutInk(c, 14, 12)
    relayInk(c, 24, 8, 16, true)
    relayInk(c, 40, 8)
    const { svg } = wayOutPicture(2, 1)
    expect(paths).toHaveLength(6)
    expect([...svg.matchAll(/path d="([^"]+)"/g)].map(m => m[1])).toEqual(paths)
    expect(paths[2]).toEqual(paths[5])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('puts exactly K sockets on the shelter, near and far, in sync with the SVG', () => {
  for (let k = 1; k <= 6; k++) for (let n = 0; n <= k; n++) {
    const { svg, width, height } = wayOutPicture(k, n)
    expect(width).toBe(28+14*k)
    expect(height).toBe(22)
    expect(svg.match(/fill="#ffe496"/g) ?? []).toHaveLength(n)
    expect(svg.match(new RegExp(`fill="${JOB_LAMP_INK.todo.bezel}"`, 'g')) ?? []).toHaveLength(k-n)
    const a = make('building.strongpoint',socketVariant(Array.from({length:k},(_,i)=>i<n?'lever':null)))
    a.setPose(n === k ? 'open' : 'closed',0)
    a.root.traverseVisible(node => {
      if (!(node instanceof Mesh)) return
      const paint = node.geometry.getAttribute('paint')
      const boards = []
      for(let i = 0; i < paint.count; i++) {
        if (paint.getW(i) !== tile.wayOut && paint.getW(i) !== tile.frontage) continue
        if (Math.round(paint.getX(i)*255) !== k) continue
        boards.push(Math.round(paint.getY(i)*255))
      }
      expect(boards).toEqual(Array(12).fill(n))
    })
    a.dispose()
  }
})

it('starts and finishes each four-second flight at the same light and blade phase', () => {
  const a = make('vehicle.helicopter')
  const hull = a.root.children[0] as Mesh
  for (const [clip, triangles, calls] of [
    ['heliNear',1458,3], ['heliFar',6,1], ['heliWait',1434,3], ['heliNear',1458,3],
  ] as const) {
    expect(a.clipLength(clip)).toBe(4)
    a.setPose(clip,0)
    expect(cost(a.root)).toEqual([triangles,calls])
    expect(worldLights(a.root)).toHaveLength(clip === 'heliFar'?0:1)
    const paint = hull.geometry.getAttribute('paint')
    const initial = paint.array.slice()
    const start = bounds(a.root)
    a.setPose(clip,.5)
    expect(paint.array).not.toEqual(initial)
    a.setPose(clip,4)
    const finish = bounds(a.root)
    expect(start.min.distanceTo(finish.min) + start.max.distanceTo(finish.max)).toBeLessThan(1e-5)
    expect(paint.array).toEqual(initial)
  }
  a.dispose()
})

it('lands both grips at idle with the magazine seated, even after seeking back from reload', () => {
  for (const name of ['fp.hands','fp.rifle'] as const) {
    const a = make(name)
    expect(a.clipLength('armAtDoor')).toBe(1.5)
    a.setPose('idle',0)
    const ready = bounds(a.root)
    const [budget, calls] = cost(a.root)
    expect([budget, calls]).toEqual(name === 'fp.hands' ? [1618,4] : [872,2])
    a.setPose('reload',.71)
    for (let frame=0;frame<=90;frame++) {
      a.setPose('armAtDoor',frame/60)
      const [t,c] = cost(a.root)
      expect(t).toBeLessThanOrEqual(budget!)
      expect(c).toBe(calls)
    }
    const end = bounds(a.root)
    expect(end.min.distanceTo(ready.min) + end.max.distanceTo(ready.max)).toBeLessThan(1e-6)
    a.dispose()
  }
})

it('deals only the animals this park owns, with the same face on the fallen plate', () => {
  const herd = ['diplodocus','gallimimus','velociraptor','triceratops','stegosaurus','dilophosaurus','tyrannosaurus'] as const
  const all = parkBanners(80,herd)
  expect(parkBanners(80,[...herd,...herd].reverse())).toEqual(all)
  expect(parkBanners(81,herd)).not.toEqual(all)
  expect(parkBanners(81,[])).toEqual([])
  expect(parkBanners(123,['diplodocus'])).toEqual([penPlateVariant('diplodocus')])
  expect(new Set(all)).toEqual(new Set([200,201,202,203,204,205,206]))
  for (const id of all) {
    const [x,y,w] = portrait(id)
    expect(portrait(id,true)).toEqual([x,y+12,w,w])
    for (const name of ['fence.broken','gate.pen'] as const) {
      const a = make(name,id)
      if (name === 'gate.pen') {
        a.setPose('closed',0)
        expect(cost(a.root)[0]).toBe(512)
        a.setPose('open',0)
        expect(cost(a.root)[0]).toBe(552)
      } else expect(cost(a.root)[0]).toBe(225)
      const printed: number[][] = []
      a.root.traverseVisible(node=>{
        if (!(node instanceof Mesh)) return
        const paint = node.geometry.getAttribute('paint'), uv = node.geometry.getAttribute('uv')
        for(let i=0;i<paint.count;i+=6) if (paint.getW(i) === tile.number)
          printed.push([uv.getX(i)*1024,(1-uv.getY(i))*1024])
      })
      expect(printed).toEqual(Array(name==='gate.pen'?4:2).fill([x,y+12+w]))
      a.dispose()
    }
  }
})

it('keeps the cost comparison against the old pickup and lamp post reproducible', () => {
  for (const [name, expected] of [
    ['prop.rifle',[200,1]], ['prop.keycap',[24,1]], ['marker.relay',[312,2]],
  ] as const) {
    const a = make(name)
    expect(cost(a.root)).toEqual(expected)
    a.dispose()
  }
})
