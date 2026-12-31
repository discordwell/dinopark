/** Who of a crowd is drawn, and when (R464): nobody who cannot be seen, whoever can as he is now, and on a slow computer those far off not in every picture. */
import { Group, InstancedMesh, Matrix4 } from 'three'
import { describe, expect, it } from 'vitest'
import { createCrowd, type Walker } from './crowd.ts'

const walks = (n: number, at = 0): readonly Walker[] => Array.from({ length: n }, (_, i) => ({ x: i * 10 + at, z: 0, facing: 0, variant: i }) as Walker)
const parts = (root: Group): readonly InstancedMesh[] => { const out: InstancedMesh[] = []; root.traverse((o) => { if (o instanceof InstancedMesh) out.push(o) }); return out }
/** Where each part of each copy is drawn, left out those that are drawn nowhere. */
const drawn = (root: Group): readonly number[] => {
  const at = new Matrix4()
  return parts(root).flatMap((m) => Array.from({ length: m.count }, (_, i) => { m.getMatrixAt(i, at); return [...at.elements] })).filter((e) => e[5] !== 0 || e[6] !== 0).map((e) => Math.round(e[12]! / 10) * 10)
}

describe('a crowd', () => {
  it('draws nobody who cannot be seen, and him again in the picture in which he can', () => {
    const root = new Group(), crowd = createCrowd(root, 'person.guest', 12, 50), people = walks(6)
    crowd.draw(people, 1, 1)
    const all = drawn(root).length
    crowd.draw(people, 1.1, 1, (x) => x < 25)
    expect(new Set(drawn(root))).toEqual(new Set([0, 10, 20]))
    expect(drawn(root).length).toBe(all / 2)
    crowd.draw(people, 1.2, 1, (x) => x > 25)
    expect(new Set(drawn(root))).toEqual(new Set([30, 40, 50]))
    crowd.draw(people, 1.3, 1)
    expect(drawn(root).length).toBe(all)
    crowd.dispose()
  })
  it('asks nothing of the card for one of which nobody can be seen, and is there at once when somebody can', () => {
    const root = new Group(), crowd = createCrowd(root, 'person.guest', 12, 50), people = walks(3)
    crowd.draw(people, 1, 1, () => false)
    expect(parts(root).every((m) => m.layers.mask === 0)).toBe(true)
    crowd.draw(people, 1, 1, () => true)
    expect(parts(root).every((m) => m.layers.mask === 1)).toBe(true)
    expect(new Set(drawn(root))).toEqual(new Set([0, 10, 20]))
    crowd.dispose()
  })
  it('has nobody in its lists who cannot be seen, and leaves everyone his own skin as others come and go', () => {
    const root = new Group(), crowd = createCrowd(root, 'person.guest', 12, 50), people = walks(9), at = new Matrix4()
    /** Of every part, where each copy of it is and in which skin. */
    const skins = (): ReadonlyMap<string, string> => new Map(parts(root).flatMap((m, k) => Array.from({ length: m.count }, (_, i) => { m.getMatrixAt(i, at); return [`${k} ${Math.round(at.elements[12]! / 10)} ${at.elements[13]!.toFixed(2)} ${at.elements[12]!.toFixed(3)}`, m.instanceColor ? [...m.instanceColor.array.slice(i * 3, i * 3 + 3)].map((v) => v.toFixed(3)).join() : ''] as const })))
    crowd.draw(people, 1, 1)
    const all = skins(), many = parts(root).reduce((n, m) => n + m.count, 0)
    for (const sees of [(x: number) => x > 45, (x: number) => x % 20 === 0, (x: number) => x < 30, () => false, (x: number) => x === 70, () => true]) {
      crowd.draw(people, 1, 1, sees)
      const there = people.filter((p) => sees(p.x)).length
      expect(parts(root).reduce((n, m) => n + m.count, 0)).toBe((many / people.length) * there)
      for (const [where, skin] of skins()) expect(all.get(where), where).toBe(skin)
    }
    expect(skins().size).toBe(all.size)
    crowd.dispose()
  })
  it('lets those far off take a step in every third picture, each in his turn, and nobody be left where he was', () => {
    const root = new Group(), crowd = createCrowd(root, 'person.guest', 12, 50), far = (x: number): number => (x % 1000 < 25 ? 1 : 3)
    crowd.draw(walks(6), 1, 1, () => true, far)
    const at = (): number => new Set(drawn(root).filter((x) => x >= 1000)).size
    // All of them go a kilometre on: who is near is there at once, the others within three pictures.
    crowd.draw(walks(6, 1000), 1, 1, () => true, far)
    const first = at()
    expect(first).toBeGreaterThanOrEqual(3)
    expect(first).toBeLessThan(6)
    for (let i = 0; i < 2; i++) crowd.draw(walks(6, 1000), 1, 1, () => true, far)
    expect(at()).toBe(6)
    expect(drawn(root).every((x) => x >= 1000)).toBe(true)
    crowd.dispose()
  })
})
