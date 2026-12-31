/**
 * Where a message leads: to whom or what it names. "Molly is grown up: sell it or move it to a pen." did nothing when it was pressed, and the one before it had led to its eggs (b 21 of the fourth
 * jobs, 2026-12-30). It is read off the words, so that a line somebody writes tomorrow leads somewhere too; one that is to lead elsewhere says so itself (areasGame.ts `leads`).
 */
import { livingIn } from '../../core/areas/roamers.ts'
import { inWords, nameOf, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { emptyPens } from '../../core/frontback/left.ts'
import { firstNamed, nameAt, toBuild, toShield, trayNamed, type Asked } from '../../core/view/nameAt.ts'

export type LineGoes =
  | { readonly to: 'pen'; readonly area: HeartId; readonly id: number; /** What it tells him to build for that one. */ readonly asks?: Asked }
  | { readonly to: 'flyer' | 'empty'; readonly area: HeartId; readonly id: number }
  | { readonly to: 'young'; readonly area: HeartId; readonly id: number }
  | { readonly to: 'crate'; readonly id: number }
  | { readonly to: 'zone'; readonly area: HeartId }
  | { readonly to: 'tab'; readonly tab: 'build' | 'garden' | 'rides' }
  | { readonly to: 'money' } | { readonly to: 'threat' }

/** A tray or a window that a line names; and what one builds. */
const PLACES: readonly (readonly [RegExp, LineGoes])[] = [
  [/\bunder Money\b/, { to: 'money' }],
  [/^Build an? /, { to: 'tab', tab: 'build' }],
]
const BUILDS = /\bbuild (a|another) (hotel|keeper yard|security station|nursery)\b/i

/** Null for a line that names nothing of his. */
export function lineGoes(isle: Isle, text: string): LineGoes | null {
  if (toShield(text)) return { to: 'threat' }
  const place = PLACES.find(([says]) => says.test(text))
  if (place) return place[1]
  const tray = trayNamed(text)
  if (tray) return { to: 'tab', tab: tray }
  const named: readonly (readonly [string, LineGoes])[] = [
    ...isle.areas.flatMap((a) => [
      ...livingIn(a).map((p) => [p.name, { to: 'pen', area: a.id, id: p.id }] as const), ...(a.brood?.young ?? []).map((y) => [y.name, { to: 'young', area: a.id, id: y.key }] as const),
      ...(a.sky?.flyers ?? []).map((f) => [f.name, { to: 'flyer', area: a.id, id: f.id }] as const), ...emptyPens(a.site).map((g) => [g.empty.pen.name, { to: 'empty', area: a.id, id: g.id }] as const),
    ]),
    ...isle.crates.map((c) => [c.name, { to: 'crate', id: c.key }] as const),
  ]
  const first = firstNamed(text, named, ([name]) => name)
  const asks = first?.[1].to === 'pen' ? toBuild(text) : null
  if (first) return asks ? { ...first[1], asks } as LineGoes : first[1]
  if (BUILDS.test(text)) return { to: 'tab', tab: 'build' }
  // The longest name first: "Resort 2" is not "Resort".
  const zone = [...isle.areas].sort((p, q) => nameOf(q).length - nameOf(p).length).find((a) => nameAt(text, nameOf(a)) >= 0 || nameAt(text, inWords(nameOf(a))) >= 0)
  return zone ? { to: 'zone', area: zone.id } : null
}
