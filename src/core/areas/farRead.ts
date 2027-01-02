/**
 * What a gondola from zone to zone shows and brings (notes/design/13, "From zone to zone"): today's reading of a ride (frontback/rideSight.ts, line.ts) over its whole length, each stretch by what lies under
 * it, a zone of his or land nobody has, and then weighed as one ride: a second of a kind counts half whichever zone it lives in, and a long way over nothing new is dull. Places are in squares of the
 * island. Pure.
 */
import { PEN } from '../data/areas.ts'
import { drawsBy, readLines, ropeOf, samplesOf, thrillsOf, thrillsUnder, type LineReading, type Rope, type ThrillMark } from '../frontback/line.ts'
import { passingOn, weighed, type Mark, type Passing, type Sample, type SightMark, type WorksMark } from '../frontback/rideSight.ts'
import { xOf, yOf } from '../frontback/park.ts'
import { sightName } from '../view/lineView.ts'
import { ISLAND, groundAt, hisOn, parkOf, postsBy, type Frame } from './farGround.ts'
import { areaOf, type Area, type FarLine, type FarPost, type Isle } from './state.ts'

/** One that stands, or one that is only drawn. */
export type FarDrawn = Pick<FarLine, 'posts' | 'ring' | 'cabin' | 'cabins'> & Partial<Pick<FarLine, 'id' | 'fareM' | 'news' | 'zoo'>>
type On = Pick<Isle, 'areas' | 'seed' | 'day'> & Partial<Pick<Isle, 'far'>>

/** The cable by the island's squares, and what of it lies over each ground, by that ground's own. */
interface Cut { readonly key: string; readonly rope: Rope; readonly on: readonly { readonly at: Frame; readonly samples: readonly Sample[] }[] }
const cuts = new WeakMap<readonly FarPost[], Cut>()
function cutOf(isle: On, line: Pick<FarLine, 'posts' | 'ring'>): Cut {
  const posts = postsBy(isle, line.posts, ISLAND), key = `${line.ring}${JSON.stringify(posts)}${[...hisOn(isle)].join()}`, known = cuts.get(line.posts)
  if (known?.key === key) return known
  const rope = ropeOf(isle.areas[0]!.site, { posts, ring: line.ring }), on = new Map<string, { readonly at: Frame; readonly samples: Sample[] }>()
  for (const p of samplesOf(rope)) {
    const { at } = groundAt(isle, p), is = `${at.x},${at.y},${at.zone}`
    let there = on.get(is)
    if (!there) on.set(is, (there = { at, samples: [] }))
    there.samples.push({ ...p, x: p.x - at.x, y: p.y - at.y })
  }
  const out: Cut = { key, rope, on: [...on.values()] }
  cuts.set(line.posts, out)
  return out
}

/** What of the land itself is one thing however often it is come by, where nobody owns it: its water, its woods, its rocks. */
const bestOf = (all: readonly Passing['seen'][number][]): Passing['seen'] => {
  const best = new Map<string, Passing['seen'][number]>()
  for (const m of all) { const b = best.get(m.thing.key); if (!b || m.worth > b.worth) best.set(m.thing.key, m) }
  return [...best.values()]
}

const known = new WeakMap<readonly FarPost[], { readonly of: readonly unknown[]; readonly reading: LineReading }>()
/** One of these lines as the island stands. What stands in it is told by its name, and where by the island's squares. */
export function readFar(isle: On, line: FarDrawn): LineReading {
  const { rope, on } = cutOf(isle, line), before = (isle.far ?? []).filter((l) => l.id < (line.id ?? Infinity)), zones = on.flatMap(({ at }): Area[] => (at.zone === null ? [] : [areaOf(isle, at.zone)!]))
  const of = [rope, line.cabin, line.cabins, line.fareM, line.news, line.zoo, line.id, isle.day, ...before, ...zones, ...(before.length ? isle.areas : [])], was = known.get(line.posts)
  if (was && was.of.length === of.length && of.every((x, i) => x === was.of[i])) return was.reading
  // What another line shows already: those of the zones it passes, and those of its own kind that stood before it.
  const older = new Set<string>()
  for (const a of zones) if (a.site.lines?.length) for (const r of readLines(parkOf(a)).values()) for (const m of r.marks) if (m.mark === 'sight') older.add(`${a.id}/${m.thing.key}`)
  for (const l of before) for (const m of readFar(isle, l).marks) if (m.mark === 'sight') older.add(m.thing.key)

  const seen: Passing['seen'][number][] = [], wild: Passing['seen'][number][] = [], works: WorksMark[] = [], beds: number[] = [], thrills: ThrillMark[] = []
  for (const { at, samples } of on) {
    const { park } = groundAt(isle, { x: samples[0]!.x + at.x, y: samples[0]!.y + at.y }), part = passingOn(park, samples, { glass: line.cabin === 'glass' }), whose = at.zone ?? 'land'
    const there = part.seen.map((m) => ({ ...m, thing: { ...m.thing, key: `${whose}/${m.thing.key}`, name: sightName(park, m), boxes: m.thing.boxes.map(([x0, y0, x1, y1]) => [x0 + at.x, y0 + at.y, x1 + at.x, y1 + at.y] as const) } }))
    ;(at.zone === null ? wild : seen).push(...there)
    works.push(...part.works.map((m) => ({ ...m, cell: -1, cells: [], spot: { x: xOf(m.cell) + 0.5 + at.x, y: yOf(m.cell) + 0.5 + at.y } })))
    beds.push(...part.beds)
    thrills.push(...thrillsUnder(park, part.seen).map((t) => ({ ...t, pen: null, name: t.name ?? park.pens.find((p) => p.id === t.pen)?.name ?? '' })))
  }
  seen.push(...bestOf(wild))
  seen.sort((a, b) => a.at - b.at || (a.thing.key < b.thing.key ? -1 : 1))
  const { marks, best, worst, view } = weighed({ seen, behind: [], works: works.sort((a, b) => a.at - b.at), beds }, rope.long, { ring: line.ring, older })
  const all = [...thrills, ...thrillsOf(rope, { posts: postsBy(isle, line.posts, ISLAND), cabin: line.cabin })].sort((a, b) => a.at - b.at), { id: _i, posts: _p, ...rest } = line
  const reading: LineReading = { id: line.id ?? -1, long: rope.long, view, marks, thrills: all, hidden: [], best, worst, themes: [], answers: [], quiet: [], ...drawsBy({ ...rest, posts: postsBy(isle, line.posts, ISLAND) }, rope.long, view, all, isle.day, [], PEN.per) }
  known.set(line.posts, { of, reading })
  return reading
}

/** The same with its places by the squares of one ground, for whoever draws there. */
export function readingBy(r: LineReading, to: Pick<Frame, 'x' | 'y'>): LineReading {
  const sight = (m: SightMark): SightMark => ({ ...m, thing: { ...m.thing, boxes: m.thing.boxes.map(([x0, y0, x1, y1]) => [x0 - to.x, y0 - to.y, x1 - to.x, y1 - to.y] as const) } })
  const by = (m: Mark): Mark => (m.mark === 'sight' ? sight(m) : m.mark === 'works' && m.spot ? { ...m, spot: { x: m.spot.x - to.x, y: m.spot.y - to.y } } : m)
  return { ...r, marks: r.marks.map(by), best: r.best && sight(r.best) }
}
