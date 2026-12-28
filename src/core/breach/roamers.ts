/**
 * Whoever of his has a name and ran loose on a range by day is out there by night under its name (R425), as an animal of a pen is. What a range has at night is what it had: its
 * hunters are the packs of that ground, and the first of them that is somebody leads the first of those packs of its kind; of what eats plants some of the herd are there (animals/herd.ts), and nobody with a name is met but by him who
 * stands by its ground a while (atHome.ts, "out"), for it is the men's and his to have something to say of (journey/loved.ts, kept.ts). A tyrannosaur of a range answers nobody.
 *
 * Undo: `withRoamers` as given.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal, LevelPack } from '../../contract/level.ts'
import type { ParkRoamer, ParkState } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { huntsBySight } from './sight.ts'

/**
 * A piece of the range for each of them, where it is found: two squares by two that belong to it whole and lie at its fence, the first by its gate and every other as far from
 * those before it as there is ground. Of a range too narrow for that, a square.
 */
export function placesOn(cells: readonly SiteCell[], front: SiteCell | null, n: number): readonly (readonly SiteCell[])[] {
  const has = new Set<number>(cells), W = SITE.width, x = (c: number): number => c % W, y = (c: number): number => Math.floor(c / W), far = (a: number, b: number): number => Math.max(Math.abs(x(a) - x(b)), Math.abs(y(a) - y(b)))
  const inside = (c: number): boolean => x(c) > 0 && x(c) < W - 1 && [c - 1, c + 1, c - W, c + W].every((q) => has.has(q))
  const fours = cells.flatMap((c) => { const all = [c, c + 1, c + W, c + W + 1]; return x(c) < W - 1 && all.every((q) => has.has(q)) && !all.every(inside) ? [all as SiteCell[]] : [] }), all = fours.length ? fours : cells.map((c) => [c])
  const out: (readonly SiteCell[])[] = []
  for (let i = 0; i < n && all.length; i++) {
    const free = (p: readonly SiteCell[]): number => (out.length ? Math.min(...out.map((o) => far(o[0]!, p[0]!))) : front === null ? 0 : -far(front, p[0]!))
    out.push(all.reduce((a, b) => (free(b) > free(a) ? b : a)))
  }
  return out
}

export function withRoamers(level: BreachLevel, park: Pick<ParkState, 'roamers' | 'grounds'>): BreachLevel {
  const all = park.roamers ?? []
  if (!all.length) return level
  let packs: readonly LevelPack[] = level.packs
  // R427: where each of them is somebody, it is said already which pair one with a name leads (hisHunters.ts).
  const told = packs.some((p) => p.who !== undefined)
  const animals = (park.grounds ?? []).flatMap((g): LevelAnimal[] => {
    const here = all.filter((r) => r.ground === g.id), places = placesOn(g.cells, g.front, here.length)
    return here.flatMap((r: ParkRoamer, i): LevelAnimal[] => {
      const hunts = SPECIES[r.species].breach.role.kind === 'fodder', leads = hunts && !told ? packs.find((p) => p.species === r.species && p.cause.kind === 'ground' && p.cause.ground === g.id) : undefined
      if (leads) packs = packs.map((p) => (p === leads ? { ...p, cause: { kind: 'fence', pen: r.pen } } : p))
      return [{ pen: r.pen, species: r.species, state: 'held', roams: true, ...(SPECIES[r.species].breach.role.kind === 'large' && huntsBySight(r.species) ? { away: true as const } : {}), cause: { kind: 'fence', pen: r.pen }, cells: places[i]!, ...(r.coat ? { coat: r.coat } : {}), ...(r.genes ? { genes: r.genes } : {}) }]
    })
  })
  return { ...level, animals: [...level.animals, ...animals], packs }
}
