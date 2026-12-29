/**
 * A sale taken back (R376, D68). "WORST: I SOLD THE HIGH LINE BY MISTAKE" (day-3, 2026-12-25): $13.5M of gondola for $6.5M, by a click that was
 * meant for the button that had stood there. What was sold today is kept as it was, with the ground it had, its walk and its lane, and the scenery
 * that went with it; for what the sale brought it stands again, the last sold first, unless something else has been put there since.
 */
import { linesClear } from './lineAct.ts'
import { coastersClear } from './coasterAct.ts'
import type { Outcome, Refusal } from './actions.ts'
import { N, doorOf, doorSquare, draftOf, penEnds, type Draft, type FbPark, type Sold, type SoldSquare } from './park.ts'
import { refusedAt } from './pieces.ts'

/** The most sales of a day that are kept. */
const KEPT = 8

/** The last sale of today, or null. */
export const lastSold = (park: Pick<FbPark, 'sold' | 'day'>): Sold | null => { const s = park.sold?.at(-1); return s && s.day === park.day ? s : null }
export const soldName = (s: Sold): string => s.pen?.name ?? s.line?.name ?? s.coaster?.name ?? ''

const dugAt = ({ below }: FbPark, cell: number): number => below?.[cell] ?? -2

/** What a sale took off the park, for the park as it leaves it. `priceM`: what it brought. */
export function withSold(before: FbPark, after: FbPark, id: number, priceM: number): FbPark {
  const ground: SoldSquare[] = []
  for (let cell = 0; cell < N; cell++) {
    if (before.kind[cell] === after.kind[cell] && before.owner[cell] === after.owner[cell] && before.pathParent[cell] === after.pathParent[cell] && before.laneParent[cell] === after.laneParent[cell] && dugAt(before, cell) === dugAt(after, cell)) continue
    ground.push({ cell, kind: before.kind[cell]!, owner: before.owner[cell]!, path: before.pathParent[cell]!, lane: before.laneParent[cell]!, then: after.kind[cell]!, ...(dugAt(before, cell) === dugAt(after, cell) ? {} : { below: dugAt(before, cell) }) })
  }
  const at = (all: readonly { readonly id: number }[] | undefined): number => all?.findIndex((x) => x.id === id) ?? -1
  const pen = before.pens[at(before.pens)], building = before.buildings[at(before.buildings)], line = before.lines?.[at(before.lines)], coaster = before.coasters?.[at(before.coasters)]
  const walks = (before.walks ?? []).filter((c) => !after.walks?.includes(c)), now = new Map(after.decor?.map((d) => [d.id, d])), decor = (before.decor ?? []).filter((d) => now.get(d.id) !== d)
  const s: Sold = {
    day: before.day, priceM, at: Math.max(at(before.pens), at(before.buildings), at(before.lines), at(before.coasters)), ground,
    ...(pen ? { pen } : {}), ...(building ? { building } : {}), ...(line ? { line } : {}), ...(coaster ? { coaster } : {}), ...(decor.length ? { decor } : {}), ...(walks.length ? { walks } : {}), ...(before.broken.includes(id) ? { broken: true as const } : {}),
  }
  return { ...after, sold: [...(before.sold ?? []).filter((x) => x.day === before.day), s].slice(-KEPT) }
}

/** Whether a square of a network leads to its root. */
function leads(parent: Int16Array, from: number): boolean {
  let c = from
  for (let n = 0; n < N && c >= 0 && parent[c] !== -2; n++) { if (parent[c] === -1) return true; c = parent[c]! }
  return false
}

/** The last thing sold today put back as it was, for what it brought. */
export function unsell(park: FbPark, finish: (draft: Draft, priceM: number) => Outcome): Outcome {
  const no = (refusal: Refusal): Outcome => ({ ok: false, refusal }), s = lastSold(park)
  if (!s) return no({ code: 'same' })
  const draft = draftOf(park)
  const below = s.ground.some((q) => q.below !== undefined) ? (draft.below ??= new Int16Array(N).fill(-2)) : undefined
  for (const q of s.ground) {
    if (q.below !== undefined && below![q.cell] === -2) below![q.cell] = q.below
    // A walk that was laid there again since is as good as the one there was.
    if (draft.kind[q.cell] === q.kind && draft.owner[q.cell] === q.owner && (q.path === -2 || draft.pathParent[q.cell] !== -2) && (q.lane === -2 || draft.laneParent[q.cell] !== -2)) continue
    if (draft.kind[q.cell] !== q.then) return no({ code: 'occupied', cell: q.cell })
    draft.kind[q.cell] = q.kind
    draft.owner[q.cell] = q.owner
    if (draft.pathParent[q.cell] === -2) draft.pathParent[q.cell] = q.path
    if (draft.laneParent[q.cell] === -2) draft.laneParent[q.cell] = q.lane
  }
  const into = <T>(all: readonly T[], x: T): T[] => [...all.slice(0, s.at), x, ...all.slice(s.at)]
  if (s.pen) {
    // Its place may stand as it was, with nobody in it (left.ts).
    draft.grounds = draft.grounds.filter((g) => g.id !== s.pen!.id)
    draft.pens = into(draft.pens, s.pen)
  }
  if (s.walks) draft.walks = [...(draft.walks ?? []), ...s.walks]
  if (s.building) draft.buildings = into(draft.buildings, s.building)
  if (s.line) draft.lines = into(draft.lines ?? [], s.line)
  if (s.coaster) draft.coasters = into(draft.coasters ?? [], s.coaster)
  if (s.broken && s.pen) draft.broken = [...park.broken, s.pen.id]
  if (s.decor) {
    const was = new Map(s.decor.map((d) => [d.id, d]))
    draft.decor = (park.decor ?? []).filter((d) => !was.has(d.id))
    // One that has gone into a crate since, or out of it to another place, is where it is now, and its animal's again.
    const now = new Map(park.decor?.map((d) => [d.id, d])), boxed = new Set(park.crated?.map((d) => d.id))
    for (const { spot, turn, ...d } of s.decor) {
      if (boxed.has(d.id)) continue
      const there = { ...d, spot: now.get(d.id)?.spot ?? spot, turn: now.get(d.id)?.turn ?? turn }, hit = refusedAt(draft, there)
      if (hit) return no({ code: 'occupied', cell: 'cell' in hit ? hit.cell : -1 })
      draft.decor = [...draft.decor, there]
    }
    if (boxed.size) draft.crated = park.crated!.map((d) => was.get(d.id) ?? d)
    draft.decor = [...draft.decor].sort((a, b) => a.id - b.id)
  }
  // Its walk and its lane have to come out somewhere still: what they joined may have been taken up since.
  const lanes = s.ground.some((q) => q.lane !== -2), dug = s.pen?.tunnel ? doorSquare(s.pen) : s.building?.tunnel ? doorOf(s.building) : -1, walks = s.pen ? [penEnds(s.pen).front] : [...(s.line?.posts.flatMap((p) => (p.what === 'station' ? [p.door] : [])) ?? []), ...(s.coaster ? [s.coaster.station.door] : [])]
  for (const c of walks) if (c >= 0 && !leads(draft.pathParent, c)) return no({ code: 'no-path', cell: c })
  if (below && dug >= 0 && !leads(below, dug)) return no({ code: 'no-lane', cell: dug })
  const back = s.pen && !s.pen.tunnel ? penEnds(s.pen).back : s.building ? doorOf(s.building) : -1
  if (lanes && back >= 0 && !leads(draft.laneParent, back)) return no({ code: 'no-lane', cell: back })
  draft.sold = park.sold!.slice(0, -1)
  const struck = linesClear(draft, park) ?? coastersClear(draft, park)
  return struck ? no(struck) : finish(draft, s.priceM)
}
