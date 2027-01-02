/**
 * Animals of their own (R306, notes/design/round-13/bodies.md): whatever one was born with is cut into the pieces its kind has,
 * so twenty different ones cost what twenty alike do; a marking stays where it lies on the hide; nothing grown hangs in the air.
 */
import { InstancedMesh, Mesh, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { COPIES, cutKey, lookOf, type Crown, type Genes, type Marking } from '../../../../core/data/genes.ts'
import { SPECIES } from '../../../../core/data/species.ts'
import { rowsOf } from '../../../../game/areas/breedWords.ts'
import { modelOf } from '../../../../game/paper/pictures.ts'
import { getAsset } from '../../../registry.ts'
import { distantResident } from '../distant.ts'
import { lookStock } from '../press.ts'
import { SPANS, WEAR } from './markings.ts'

const KINDS = Object.keys(SPECIES) as SpeciesId[]
const twice = <T extends string>(what: T): readonly [T, T] => [what, what]
const make = (kind: SpeciesId, genes?: Genes, variant = 0): AssetInstance => getAsset(SPECIES[kind].asset, assetSpec(SPECIES[kind].asset).size, variant, 'builder', genes && lookOf(kind, genes))
function pieces(root: Object3D): Mesh[] { const out: Mesh[] = []; root.traverseVisible((o) => void (o instanceof Mesh && out.push(o))); return out }
/** Those of them that are hide: a jaw wears nothing. */
const hides = (root: Object3D): Mesh[] => pieces(root).filter((m) => m.geometry.hasAttribute('pelt'))
const triangles = (root: Object3D): number => pieces(root).reduce((n, m) => n + (m.geometry.getAttribute('position').count / 3) * (m instanceof InstancedMesh ? m.count : 1), 0)
const everything = (crown: Crown, marking: Marking): Genes => ({ size: twice('big'), marking: twice(marking), crown: twice(crown), build: twice('stout'), brood: twice('red'), temper: twice('fierce') })

const partOf = (m: Mesh): string => m.name || (m instanceof InstancedMesh ? 'leg' : m.parent instanceof Mesh ? 'tail' : 'trunk')

describe('an animal of its own', () => {
  it.each(KINDS)('%s with no genes on it is its kind\'s own, with nothing laid on its hide', (kind) => {
    const a = make(kind)
    for (const m of pieces(a.root)) expect(m.geometry.hasAttribute('pelt')).toBe(false)
    a.dispose()
  })

  it.each(KINDS)('%s with all of everything is still seven draws of the one stock, and one from far off', (kind) => {
    const plain = make(kind), usual = triangles(plain.root)
    for (const crown of COPIES.crown) {
      const a = make(kind, everything(crown, 'stripes')), far = make(kind, everything(crown, 'stripes'), distantResident)
      expect(pieces(a.root).length, crown).toBe(pieces(plain.root).length)
      expect(triangles(a.root) - usual, crown).toBeLessThanOrEqual(420)
      expect(pieces(far.root).length, crown).toBe(1)
      expect(triangles(far.root), crown).toBeLessThanOrEqual(1500)
      for (const m of [...pieces(a.root), ...pieces(far.root)]) {
        expect(m.material).toBe(lookStock('builder').stock)
        expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
      }
      a.dispose(); far.dispose()
    }
    plain.dispose()
  })

  it.each(KINDS)('%s: a crown stands on the animal, in one copy and in two', (kind) => {
    for (const crown of COPIES.crown) for (const genes of [{ crown: [crown, null] }, { crown: twice(crown) }] as Genes[]) {
      const a = make(kind, genes)
      for (const { geometry } of pieces(a.root)) {
        const [first, last] = (geometry.userData.crowned as readonly [number, number] | undefined) ?? [0, 0]
        if (last <= first) continue
        const at = geometry.getAttribute('position'), unit = SPANS[kind].unit
        let least = Infinity
        for (let i = first; i < last; i++) for (let j = 0; j < first; j++) least = Math.min(least, Math.hypot(at.getX(i) - at.getX(j), at.getY(i) - at.getY(j), at.getZ(i) - at.getZ(j)))
        expect(least, `${crown} of ${kind}`).toBeLessThan(0.42 * unit)
      }
      a.dispose()
    }
  })

  it.each(KINDS)('%s: its marking does not move on it as it walks, near or far', (kind) => {
    for (const variant of [0, distantResident]) {
      const a = make(kind, { marking: twice('stripes') }, variant)
      const laid = hides(a.root).map((m) => m.geometry.getAttribute('pelt').array.slice())
      expect(laid.some((l) => l.some((v, i) => i % 4 === 3 && v === WEAR.stripes))).toBe(true)
      for (const t of [0.2, 0.7, 1.1]) a.setPose('walk', t)
      hides(a.root).forEach((m, i) => expect(m.geometry.getAttribute('pelt').array).toEqual(laid[i]))
      a.dispose()
    }
  })

  it.each(KINDS)('%s: one copy of a marking is at the tail alone, and two are all over it', (kind) => {
    const worn = (genes: Genes): Set<string> => {
      const a = make(kind, genes), on = new Set<string>()
      for (const m of hides(a.root)) if (m.geometry.getAttribute('pelt').array.some((v, i) => i % 4 === 3 && v === WEAR.spots)) on.add(partOf(m))
      a.dispose()
      return on
    }
    expect([...worn({ marking: ['spots', null] })]).toEqual(['tail'])
    const all = worn({ marking: twice('spots') })
    for (const part of ['trunk', 'tail', 'leg']) expect(all.has(part), part).toBe(true)
  })

  // Two eggs of one clutch said 'A striped tail tip' and 'Dark over the tail' of a body whose shoulders were dark.
  it('has two different markings where its card says they are', () => {
    const TAIL = /tail/, SHOULDERS = /shoulders/
    const at = (what: Marking, other: Marking): string => {
      const a = make('triceratops', { marking: [other, what] }), pieces = hides(a.root).filter((m) => m.geometry.getAttribute('pelt').array.some((v, i) => i % 4 === 3 && v === WEAR[what as 'stripes' | 'spots' | 'back']))
      const on = pieces.map(partOf)
      a.dispose()
      return on.includes('tail') ? 'tail' : 'shoulders'
    }
    for (const what of ['stripes', 'spots', 'back'] as const) for (const other of ['stripes', 'spots', 'back', 'mask'] as const) {
      if (what === other) continue
      const said = rowsOf('triceratops', { marking: [other, what] }, ['marking']).map((r) => r.text).filter((t) => !/eyes/.test(t))
      expect(said.filter((t) => TAIL.test(t)).length, said.join()).toBe(1)
      expect(said.filter((t) => SHOULDERS.test(t)).length, said.join()).toBe(other === 'mask' ? 0 : 1)
      expect(at(what, other), `${other} and ${what}`).toBe(other === 'mask' ? 'tail' : 'shoulders')
    }
  })

  it.each(KINDS)('%s is as long and as wide by day as the night measures it against (SPANS)', (kind) => {
    const a = make(kind, { marking: twice('stripes') }), { unit, tip } = SPANS[kind]
    let from = Infinity, half = 0
    for (const m of hides(a.root)) if (!(m instanceof InstancedMesh)) {
      const pelt = m.geometry.getAttribute('pelt')
      from = Math.min(from, ...Array.from({ length: pelt.count }, (_, i) => pelt.getZ(i)))
      half = Math.max(half, (m.geometry.userData.half as number | undefined ?? 0) * Number(m.name === ''))
    }
    expect(Math.abs(half - unit) / unit).toBeLessThan(0.03)
    expect(Math.abs(from * half - tip) / unit).toBeLessThan(0.12)
    a.dispose()
  })

  it('twenty different animals cost what twenty alike do', () => {
    const crowns = COPIES.crown, marks = COPIES.marking
    const cost = (all: readonly AssetInstance[]): { draws: number; triangles: number } => { const c = { draws: 0, triangles: 0 }; for (const a of all) { c.draws += pieces(a.root).length; c.triangles += triangles(a.root); a.dispose() } return c }
    for (const kind of ['triceratops', 'velociraptor', 'diplodocus'] as const) for (const variant of [0, distantResident]) {
      const alike = cost(Array.from({ length: 20 }, () => make(kind, undefined, variant)))
      const own = cost(Array.from({ length: 20 }, (_, i) => make(kind, everything(crowns[i % 5]!, marks[i % 4]!), variant)))
      expect(own.draws).toBe(alike.draws)
      expect(own.triangles / alike.triangles).toBeLessThan(1.25)
    }
  })

  it('is cut again only for what changes its shape or its hide', () => {
    const key = (g: Genes): string => cutKey(lookOf('triceratops', g))
    expect(key({ size: twice('big'), voice: twice('deep'), temper: twice('fierce') })).toBe(key({}))
    expect(new Set([key({}), key({ marking: ['spots', null] }), key({ marking: twice('spots') }), key({ crown: twice('ruff') }), key({ build: ['stout', null] }), key({ brood: ['red', null] }), key({ glow: ['pale', null] })]).size).toBe(7)
  })

  it('is printed on the map as itself: a coat of two colours, which was lost there, and its crown', () => {
    const plain = modelOf({ asset: 'animal.triceratops', scale: 1 }), moss = modelOf({ asset: 'animal.triceratops', scale: 1, coat: 'moss' })
    const mixed = modelOf({ asset: 'animal.triceratops', scale: 1, coat: 'moss+rust', traits: lookOf('triceratops', { crown: twice('plates') }) })
    const code = (a: AssetInstance): number => pieces(a.root)[0]!.geometry.getAttribute('uv').getX(0)
    expect(new Set([plain, moss, mixed].map(code)).size).toBe(3)
    expect(triangles(mixed.root)).toBeGreaterThan(triangles(plain.root))
    for (const a of [plain, moss, mixed]) a.dispose()
  })
})
