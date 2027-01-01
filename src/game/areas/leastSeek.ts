/** What the things of the island's lists cost at the least in the zone in view, their ways with them (core/areas/leastOn.ts, builder/leastKept.ts). */
import { leastOf, ownM, type Sought } from '../../core/areas/leastOn.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { createLeastKept } from '../builder/leastKept.ts'
import type { AreaAct } from '../../core/areas/acts.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { Turn } from '../../core/frontback/park.ts'
import type { Tool } from './areasUi.ts'

/** A thing of the lists as something to look for; null for what has its price wherever it stands. */
export function soughtOf(isle: Isle, t: Tool, id: HeartId): Sought | null {
  const site = (action: Extract<AreaAct, { do: 'site' }>['action']): AreaAct => ({ do: 'site', area: id, action })
  const as = (part: Sought['part'], act: (corner: number, turn: Turn) => AreaAct, ignore = -1): Sought => ({ part, ignore, act })
  switch (t.kind) {
    case 'pen': return as({ pen: t.species }, (corner, turn) => site({ type: 'pen', species: t.species, corner, turn, fence: 'wire' }))
    case 'building': return as({ building: true }, (corner, turn) => site({ type: 'building', kind: t.what, corner, turn }))
    case 'resort': return as({ resort: true }, (corner, turn) => ({ do: 'resort', area: id, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }), t.moving)
    case 'nursery': return as({ nursery: true }, (corner, turn) => ({ do: 'nursery', area: id, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }), t.moving)
    case 'lookout': return as({ lookout: true }, (corner, turn) => ({ do: 'lookout', area: id, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }), t.moving)
    case 'move': {
      const from = areaOf(isle, t.from)?.site, pen = from?.pens.find((p) => p.id === t.id)
      if (t.from !== id && !pen) return null
      return as(pen ? { pen: pen.species, genes: pen.genes } : { building: true }, (corner, turn) => (t.from === id ? site({ type: 'move', id: t.id, corner, turn }) : { do: 'rehouse', area: id, from: t.from, pen: t.id, corner, turn }), t.from === id ? t.id : -1)
    }
    default: return null
  }
}

export interface LeastSeek {
  /** $M; null: it has one price wherever it stands, or fits nowhere here; undefined: it is being worked out. */
  of(isle: Isle, id: HeartId, t: Tool): number | null | undefined
  step(): void
}
export function createLeastSeek(): LeastSeek {
  const kept = createLeastKept()
  return {
    of(isle, id, t) {
      const area = areaOf(isle, id), sought = area && soughtOf(isle, t, id)
      return sought ? kept.of(`${id}:${JSON.stringify(t)}`, [area], ownM(isle, sought), () => leastOf(isle, id, sought)) : null
    },
    step: kept.step,
  }
}
