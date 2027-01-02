/**
 * The acts of a gondola from zone to zone (notes/design/13, "From zone to zone"): laid whole or changed, dressed, sold, and the last of it taken back, by today's rules of a line (frontback/lineAct.ts) on
 * every ground it goes over. Stations and towers stand on land of his; the cable goes over anything it does not strike. Pure.
 */
import { CABIN_KINDS, LINE, LINE_CABINS } from '../data/gondola.ts'
import { COASTER_CLEAR } from '../data/coaster.ts'
import type { HeartId } from '../data/areas.ts'
import type { Laid, Refusal } from '../frontback/actions.ts'
import { cabinsFirst, cabinsMost, ropeOf } from '../frontback/line.ts'
import { cableFault, dressed, extraCabinsM, fromCrate, lift, linePrice, postCells, postFault, reaches, same, soldM, turnFault, type LineSet } from '../frontback/lineAct.ts'
import { trackOver } from '../frontback/overhead.ts'
import { KIND, isPath, type Draft, type FbLine, type LinePost } from '../frontback/park.ts'
import { settled } from '../frontback/pieces.ts'
import { prune } from '../frontback/ways.ts'
import { FAR_ID, derived, frameOf, isFar, lineBy, parkOf, postBy, postsBy } from './farGround.ts'
import { readFar } from './farRead.ts'
import { outward } from './farWay.ts'
import { fromDraft, layPath, noneLaid, siteDraft } from './site.ts'
import { areaOf, withArea, type Area, type FarBack, type FarLine, type FarPost, type Isle } from './state.ts'

export type FarAct = { readonly do: 'far' } & (
  /** Built (`id` null) or changed: the whole line as it is to stand. `from`: a line of one zone's own that is gone on with out of it, and is the island's from then on. */
  | { readonly what: 'lay'; readonly id: number | null; readonly from?: { readonly area: HeartId; readonly line: number }; readonly posts: readonly FarPost[]; readonly ring: boolean; readonly set?: LineSet }
  | { readonly what: 'set'; readonly id: number; readonly set: LineSet }
  | { readonly what: 'sell'; readonly id: number }
  /** The last thing done to one, undone whole. */
  | { readonly what: 'back' }
)
/** Why it cannot be, and by whose squares its cell is one. */
export type FarRefusal = Refusal & { readonly zone?: HeartId }
export type FarDone = { readonly ok: true; readonly id: number; readonly isle: Isle; readonly priceM: number; readonly laid: Laid } | { readonly ok: false; readonly refusal: FarRefusal }

const no = (refusal: FarRefusal): FarDone => ({ ok: false, refusal })
const cents = (m: number): number => Math.round(m * 100) / 100
/** So many steps back are kept, as of a line of one zone's (lineAct.ts). */
const BACKS = 12

export const farById = (isle: Pick<Isle, 'far'>, id: number): FarLine | undefined => isle.far?.find((l) => l.id === id)
const zonesOf = (...lines: readonly (Pick<FarLine, 'posts'> | null)[]): HeartId[] => [...new Set(lines.flatMap((l) => l?.posts.map((p) => p.zone) ?? []))]
const samePost = (p: FarPost, q: FarPost): boolean => p.zone === q.zone && same(p.post, q.post)
const spansOf = ({ posts, ring }: Pick<FarLine, 'posts' | 'ring'>): (readonly [FarPost, FarPost])[] => posts.flatMap((p, i) => { const q = posts[i + 1] ?? (ring ? posts[0] : undefined); return q ? [[p, q] as const] : [] })

/** The first thing wrong with a whole line, or null. What of it stands already and stays as it is, is not asked about again. `isle`: without the line it was, where that was one zone's own. */
function lineFault(isle: Isle, line: Pick<FarLine, 'posts' | 'ring'>, was: Pick<FarLine, 'posts' | 'ring'> | null, own: number): FarRefusal | null {
  const { posts, ring } = line
  if (posts[0]?.post.what !== 'station' || (!ring && posts.at(-1)?.post.what !== 'station') || posts.length < (ring ? 3 : 2)) return { code: 'half-line' }
  for (const [i, { zone, post }] of posts.entries()) {
    const area = areaOf(isle, zone)
    if (!area) return { code: 'off-site' }
    const before = postsBy(isle, posts.slice(0, i), frameOf(zone)), fault = postFault(parkOf(area), post, own, before) ?? turnFault(parkOf(area), before, post, own)
    if (fault) return { ...fault, zone }
  }
  if (ring) { const { zone, post } = posts[0]!, fault = turnFault(parkOf(areaOf(isle, zone)!), postsBy(isle, posts.slice(-2), frameOf(zone)), post, own); if (fault) return { ...fault, zone } }
  const stood = was ? spansOf(was) : []
  for (const [a, b] of spansOf(line)) {
    if (stood.some(([p, q]) => (samePost(p, a) && samePost(q, b)) || (samePost(p, b) && samePost(q, a)))) continue
    const park = outward(isle, a.zone), to = postBy(isle, b.post, b.zone, frameOf(a.zone))
    if (!reaches(a.post, to, park)) return { code: 'span', cell: postCells(to)[0] ?? -1, zone: a.zone }
    const fault = cableFault(park, a.post, to, own)
    if (fault) return { ...fault, zone: a.zone }
  }
  return ropeOf(isle.areas[0]!.site, { posts: postsBy(isle, posts, frameOf(posts[0]!.zone)), ring }).long < LINE.least ? { code: 'half-line' } : null
}

const groundOf = ({ kind, owner, pathParent, laneParent, decor, crated, lines }: Area['site']): FarBack['grounds'][number]['was'] => ({ kind, owner, pathParent, laneParent, ...(decor ? { decor } : {}), ...(crated ? { crated } : {}), ...(lines ? { lines } : {}) })
/** The island with the ground of these zones laid anew, each by `lay` on a draft of its site; and what the scenery it was laid over brings back. */
function relaid(isle: Isle, zones: readonly HeartId[], lay: (draft: Draft, zone: HeartId) => Refusal | null): { readonly isle: Isle; readonly backM: number } | Refusal {
  let out = isle, backM = 0
  for (const zone of zones) {
    const area = areaOf(out, zone)!, draft = siteDraft(area), fault = lay(draft, zone)
    if (fault) return fault
    prune(draft)
    // What was last done to a ride of the zone's own cannot be taken back over this.
    draft.lineBack = undefined
    draft.coasterBack = undefined
    const site = fromDraft(area, draft), left = settled({ ...site, day: isle.day })
    backM += left.backM
    out = withArea(out, { ...area, site: left.decor && left.decor !== site.decor ? { ...site, decor: left.decor, ...(left.crated ? { crated: left.crated } : {}) } : site })
  }
  return { isle: out, backM }
}
/** What to come back to, on top of what was done to the same line before. */
function backTo(isle: Isle, id: number, zones: readonly HeartId[], priceM: number): FarBack {
  const earlier = isle.farBack?.id === id ? isle.farBack : undefined, short = (b: FarBack, n: number): FarBack => { const { before, ...rest } = b; return before && n > 1 ? { ...rest, before: short(before, n - 1) } : rest }
  return { id, priceM, far: isle.far ?? [], grounds: zones.map((zone) => ({ zone, was: groundOf(areaOf(isle, zone)!.site) })), ...(earlier ? { before: short(earlier, BACKS) } : {}) }
}
const withFar = (isle: Isle, far: readonly FarLine[]): Isle => derived({ ...isle, far })
/** What a line shows, by the things themselves: something new of it is news. */
const shown = (isle: Isle, l: FarLine): string => readFar(isle, l).marks.flatMap((m) => (m.mark === 'sight' ? [m.thing.key] : [])).sort().join()

export function layFar(isle: Isle, a: Extract<FarAct, { what: 'lay' }>): FarDone {
  const was = a.id === null ? null : farById(isle, a.id) ?? null, home = a.from && areaOf(isle, a.from.area), local = home?.site.lines?.find((l) => l.id === a.from!.line)
  if (a.id !== null && !was) return no({ code: 'unknown', id: a.id })
  if (a.from && (!local || local.posts.some((p) => p.what === 'mouth'))) return no({ code: 'unknown', id: a.from.line })
  const id = was?.id ?? Math.max(FAR_ID - 1, ...(isle.far ?? []).map((l) => l.id)) + 1
  const stood: FarLine | null = was ?? (local ? { ...local, id, posts: local.posts.map((post) => ({ zone: home!.id, post: post as FarPost['post'] })) } : null)
  if (was && was.ring === a.ring && was.posts.length === a.posts.length && was.posts.every((p, i) => samePost(p, a.posts[i]!))) return no({ code: 'same' })
  // A line of one zone's own is the island's from here on: its ground goes by the island's number for it.
  const base = local ? withArea(isle, { ...home!, site: { ...home!.site, lines: home!.site.lines!.filter((l) => l !== local), owner: home!.site.owner.map((o) => (o === local.id ? id : o)) } }) : isle
  const fault = lineFault(base, a, stood, id)
  if (fault) return no(fault)

  const at = frameOf(a.posts[0]!.zone), land = areaOf(base, at.zone!)!.site, framed = { posts: postsBy(base, a.posts, at), ring: a.ring }, { long } = ropeOf(land, framed)
  const { priceM, costM } = linePrice(land, framed.posts, a.ring, stood && lineBy(base, stood, at))
  const plain: FbLine = stood
    ? { ...stood, ...framed, costM, cabins: Math.min(Math.max(stood.cabins, cabinsFirst(long)), cabinsMost(framed, long)) }
    : { id, ...framed, name: '', cabin: CABIN_KINDS[0], cabins: cabinsFirst(long), ink: { cabins: 'red', towers: 'cream', lamps: 'gold' }, tune: 'waltz', costM, best: 0, news: isle.day }
  // The first gondola on the island hangs the cabins that came over from the zoo (acts.ts): it is called by where it goes, unless he had given it a name.
  const crate = !stood && !isle.far?.length && !isle.areas.some((q) => q.site.lines?.length) ? isle.gondola : undefined, { name, ...its } = crate ? fromCrate(crate) : {}
  const made = dressed(plain, { ...its, ...(crate?.named && name !== undefined ? { name } : {}), ...a.set })
  if (!made) return no({ code: 'name' })
  const { glass: _g, theme: _t, posts: _p, ...rest } = made, line: FarLine = { ...rest, posts: a.posts, ...(crate ? { zoo: true as const } : {}) }

  const zones = zonesOf(stood, line), far = was ? isle.far!.map((l) => (l === was ? line : l)) : [...(isle.far ?? []), line], path: number[] = []
  let pathM = 0
  const laid = relaid(base, zones, (draft, zone) => {
    lift(draft, id)
    const own = a.posts.filter((p) => p.zone === zone).map((p) => p.post as LinePost)
    draft.farLines = [...(draft.farLines ?? []).filter((l) => l.id !== id), { ...made, posts: own }]
    for (const c of own.flatMap(postCells)) { draft.kind[c] = KIND.building; draft.owner[c] = id }
    for (const p of own) {
      if (p.what !== 'station' || isPath(draft.kind[p.door]!)) continue
      const way = layPath(draft, p.door)
      if (!way) return { code: 'no-path', cell: p.door }
      for (const c of way.cells) { const under = trackOver(draft, c, COASTER_CLEAR.path); if (under) return under }
      path.push(...way.cells)
      pathM += way.priceM
    }
    return null
  })
  if ('code' in laid) return no(laid)
  const stands = withFar(laid.isle, far), news = stood === null || !stood.open || shown(stands, line) !== (was ? shown(isle, was) : '') ? isle.day : stood.news
  const weighed = withFar(stands, far.map((l) => (l === line ? { ...line, news, best: line.open ? Math.max(stood?.best ?? 0, readFar(stands, line).view) : 0 } : l))), allM = cents(priceM + pathM - laid.backM)
  return { ok: true, id, isle: { ...weighed, farBack: backTo(isle, id, zones, allM) }, priceM: allM, laid: { path, lane: [], pathM, laneM: 0 } }
}

function setFar(isle: Isle, id: number, set: LineSet): FarDone {
  const was = farById(isle, id)
  if (!was) return no({ code: 'unknown', id })
  const at = frameOf(was.posts[0]!.zone), framed = lineBy(isle, was, at), dress = dressed({ ...framed, name: was.name }, set), { long } = ropeOf(isle.areas[0]!.site, framed)
  if (!dress) return no({ code: 'name' })
  if (set.cabins !== undefined && (set.cabins < 1 || set.cabins > cabinsMost(framed, long))) return no({ code: 'same' })
  const moreM = extraCabinsM(dress.cabins, long) - extraCabinsM(was.cabins, long), priceM = cents((moreM > 0 ? moreM : moreM * LINE.sellShare) + (dress.cabin !== was.cabin ? dress.cabins * LINE_CABINS.kindM[dress.cabin] : 0))
  const opens = dress.open && !was.open, { glass: _g, theme: _t, posts: _p, ...rest } = dress, bare: FarLine = { ...rest, posts: was.posts, costM: cents(was.costM + moreM) }
  const line: FarLine = opens ? { ...bare, news: isle.day, best: readFar(isle, bare).view } : bare, next = withFar(isle, isle.far!.map((l) => (l === was ? line : l)))
  // Open, the cabins from the zoo are hung for good. Paint is no thing to take back; a cabin bought is.
  const { gondola, ...hung } = next, done: Isle = opens && line.zoo && gondola ? hung : next
  return { ok: true, id, isle: priceM === 0 ? done : { ...done, farBack: backTo(isle, id, [], priceM) }, priceM, laid: noneLaid }
}

/** The island without some of its lines, their ground free and the paths only they used taken up; and what that brings. */
function without(isle: Isle, gone: readonly FarLine[]): { readonly isle: Isle; readonly backM: number } {
  if (!gone.length) return { isle, backM: 0 }
  const laid = relaid(isle, zonesOf(...gone), (draft) => { for (const { id } of gone) { lift(draft, id); draft.farLines = draft.farLines?.filter((l) => l.id !== id) ?? [] } return null })
  if ('code' in laid) throw new Error(`a line is taken down whatever stands: ${laid.code}`)
  return { isle: withFar(laid.isle, isle.far!.filter((l) => !gone.includes(l))), backM: gone.reduce((n, l) => n + soldM(l as unknown as FbLine), 0) + laid.backM }
}
/** The island without the lines that stand in a zone: it is sold, and they with it. */
export const farOff = (isle: Isle, zone: HeartId): ReturnType<typeof without> => without(isle, (isle.far ?? []).filter((l) => l.posts.some((p) => p.zone === zone)))

/** An island read from a save, with every line of it that does not stand by today's ground taken down (`gone`), and the ground of those that could not be read free again. */
export function farFitted(read: Isle): { readonly isle: Isle; readonly gone: readonly FarLine[] } {
  const all = read.far ?? [], left = new Set(read.areas.flatMap((a) => [...a.site.owner].filter((o) => isFar(o) && !all.some((l) => l.id === o))))
  let isle = read
  if (left.size) for (const a of read.areas) if (a.site.owner.some((o) => left.has(o))) { const draft = siteDraft(a); for (const id of left) lift(draft, id); prune(draft); isle = withArea(isle, { ...a, site: fromDraft(a, draft) }) }
  const stands = (l: FarLine): boolean => {
    if (!l.posts.every(({ zone, post }) => { const site = areaOf(isle, zone)?.site; return site !== undefined && postCells(post).every((c) => site.owner[c] === l.id) && (post.what !== 'station' || isPath(site.kind[post.door]!)) })) return false
    try { return readFar(isle, l).long > 0 } catch { return false }
  }
  const gone = all.filter((l) => !stands(l))
  if (!gone.length) return { isle, gone }
  const there = gone.filter((l) => l.posts.every((p) => areaOf(isle, p.zone))), out = without(isle, there).isle
  return { isle: withFar(out, (out.far ?? []).filter((l) => !gone.includes(l))), gone }
}

function backFar(isle: Isle): FarDone {
  const { farBack: back, ...rest } = isle
  if (!back) return no({ code: 'same' })
  const areas = isle.areas.map((a) => { const g = back.grounds.find((x) => x.zone === a.id); if (!g) return a; const { decor: _d, crated: _c, lines: _l, ...site } = a.site; return { ...a, site: { ...site, ...g.was } } })
  return { ok: true, id: back.id, isle: { ...withFar({ ...rest, areas }, back.far), ...(back.before ? { farBack: back.before } : {}) }, priceM: -back.priceM, laid: noneLaid }
}

export function farDone(isle: Isle, a: FarAct): FarDone {
  switch (a.what) {
    case 'lay': return layFar(isle, a)
    case 'set': return setFar(isle, a.id, a.set)
    case 'back': return backFar(isle)
    case 'sell': {
      const l = farById(isle, a.id)
      if (!l) return no({ code: 'unknown', id: a.id })
      const { farBack: _b, ...now } = isle, out = without(now, [l])
      return { ok: true, id: a.id, isle: out.isle, priceM: -cents(out.backM), laid: noneLaid }
    }
  }
}
