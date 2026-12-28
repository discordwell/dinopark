/**
 * A house as he keeps it (R444, a calm night visited): the same plan the great night has, with its panes whole, its tables on their feet and nothing torn, dripping or lying about. What it stops is as it
 * was: only what is seen changes.
 */
import type { DressName, Part, Plan } from '../../../contract/houses.ts'

/** An entity of `built.house` whose variant is its plan's and so much more is drawn as he keeps it. */
export const KEPT = 1000

const LITTER: ReadonlySet<DressName> = new Set(['shards', 'paper', 'smear', 'claws', 'leaves', 'cables', 'streamer', 'eggShells', 'drip', 'planks', 'lampOut', 'wingDead'])

function keptPart(p: Part): Part | null {
  if (p.k === 'dress') return LITTER.has(p.what) ? null : p
  if (p.k === 'prop') return p.what === 'tableOver' ? { ...p, what: 'table' } : p.what === 'carcass' ? null : p
  if (p.k !== 'wall' || p.open === undefined) return p
  // A pane is whole; one down to the floor was a glass door, and stands open.
  return { ...p, open: p.open.map((o) => (o.fill === 'broken' ? { ...o, fill: o.from < 0.5 ? ('open' as const) : ('glass' as const) } : o)) }
}
export const keptPlan = (plan: Plan): Plan => ({ ...plan, parts: plan.parts.flatMap((p) => { const k = keptPart(p); return k === null ? [] : [k] }) })
