/**
 * A pen's name beside it, on the one night (2026-12-23): boards hung out over the walk from its fence, or from a post on its wall where guests look in
 * over it, so that whoever goes along it in the dark reads by the light he carries which one it is. A fresh player walked beside one fence for three
 * minutes, "dull and confusing", and never knew whose it was: its name stood on its gate and its deck and nowhere else. The words are the printed map's.
 */
import type { PaperPen } from '../../contract/paper.ts'
import type { EntityView, PenSignView } from '../../contract/view.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PEN_SIGN } from '../data/land.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { groundOf, insideRim, sampleAt, sideOf } from '../land/ground.ts'
import { v3 } from './parkPlan.ts'

type Sample = ReturnType<typeof sampleAt>
/** How far along from where one is due a board may hang: there, then a metre to either side, and so on. */
const ASIDE = Array.from({ length: PEN_SIGN.every }, (_, i) => (i % 2 === 0 ? -i / 2 : (i + 1) / 2))

/** `n`: which of its boards; along a range the names of those that run there take turns (R425). */
const wordsOf = (p: PaperPen, n = 0): Pick<PenSignView, 'name' | 'kind'> => {
  const his = p.named?.[n % p.named.length]
  if (his) return { name: his.name, kind: SPECIES[his.species].name }
  const kind = p.breed === undefined ? SPECIES[p.species].name : `${p.breed} ${SPECIES[p.species].name}`
  return p.name === null ? { name: kind, kind: null } : { name: p.name, kind }
}

/** `still`: the night's scenery, of which a pen's fence lies broken where its broken bays are. */
export function penSignsOf(level: BreachLevel, still: readonly EntityView[]): PenSignView[] {
  const { land, paper } = level
  if (land === undefined || paper === undefined) return []
  const g = groundOf(land)
  const w = worldOf(level)
  const { every, look, gate, clear, tall } = PEN_SIGN
  return [...stallSigns(level, paper.pens), ...paper.pens.flatMap((pen) => {
    const pit = land.pits.find((q) => (q.pen as number | undefined) === pen.id)
    const open = land.haha.find((h) => (h.pen as number) === pen.id)?.sides ?? []
    const fenced = pen.kind === 'pen' && !still.some((e) => e.key.startsWith(`pen:${pen.id}:broken:`))
    let hung = 0
    return pen.outline.flatMap((a, i) => {
      const b = pen.outline[(i + 1) % pen.outline.length]!
      const long = distance(a, b)
      if (long < every / 2) return []
      const along = scale({ x: b.x - a.x, z: b.z - a.z }, 1 / long)
      const left = { x: along.z, z: -along.x }
      const out = insideRim(pen.outline, add(add(a, scale(along, long / 2)), scale(left, 0.5))) ? scale(left, -1) : left
      const n = Math.max(1, Math.round(long / every))
      return Array.from({ length: n }, (_, k) => ((k + 0.5) * long) / n).flatMap((due): PenSignView[] => {
        // At the place it is due, or the nearest beside it where there is ground to read it from.
        for (const off of ASIDE) {
          if (Math.abs(due + off - long / 2) > long / 2 - 1.5) continue
          const at = add(a, scale(along, due + off))
          if (pen.gates.some((q) => distance(q.at, at) < gate)) continue
          const [near, far] = look.map((o) => sampleAt(g, at.x + out.x * o, at.z + out.z * o)) as [Sample, Sample]
          if (near.out < 0.3 || near.out > 90 || far.out < 0.3) continue
          // Out over the walk where one goes along it; flat to the fence where a bank's foot or a hedge comes up to it.
          const flat = Math.abs(near.top - far.top) > 0.9 || !fitsAt(w, add(at, scale(out, (look[0] + look[1]) / 2)), near.top, clear, tall)
          const post = !fenced || (pit !== undefined && open.includes(sideOf(pit, at)))
          return [{ at: v3(at.x, near.top, at.z), out: exact.atan2(out.x, out.z), from: post ? 0 : PEN_SIGN.fence[pen.fence], post, flat, ...wordsOf(pen, hung++) }]
        }
        return []
      })
    })
  })]
}

/** By the half door of a heart's stall the name of whose it is (R370): who sleeps in it, or who is out tonight and has left it empty. */
function stallSigns(level: BreachLevel, pens: readonly PaperPen[]): PenSignView[] {
  return (level.rooms ?? []).flatMap((r) => r.hatches).flatMap((h): PenSignView[] => {
    const pen = h.whose === undefined ? undefined : pens.find((p) => p.id === (h.whose!.pen as number))
    if (pen === undefined) return []
    const { at, outside, inside } = h.gate, long = distance(outside, inside), out = { x: (outside.x - inside.x) / long, z: (outside.z - inside.z) / long }
    const by = add(at, add(scale({ x: out.z, z: -out.x }, STALL_SIGN.aside), scale(out, STALL_SIGN.before)))
    return [{ at: v3(by.x, groundAt(level, by), by.z), out: exact.atan2(out.x, out.z), from: 0, post: true, flat: true, ...wordsOf(pen) }]
  })
}
const STALL_SIGN = { aside: -1.65, before: 0.3 } as const
