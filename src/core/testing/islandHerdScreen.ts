/**
 * 07's build order, step 8's check made runnable over the screen's acts alone: section 6's three herd cases and the
 * sweep of starts, played by clicks through `islandClick` and read back from `islandView` (the sign's counts, its red
 * heads, its keep and the suggestion it marks), never from the island's state. The rows printed are the lines 07
 * section 6 prints, so the check is that they are the same, line for line (tools/island-table.ts makes the same lines
 * from the rules' functions directly; this makes them through the screen).
 *
 * The stage is island 2, whose landing touches grass, scrub and forest. The zone is taken, given its fields, set to
 * Tours and left until the sign counts its fields (FIELD.months and the sign's month after), and only then stocked:
 * section 6's cases start on ripe land. The zoo that lands is the stage's: no crates, money enough for every click,
 * and its lease set so far off that no letter's bell ends the day inside the sweep's 36 months (a day on the island
 * lasts about 20).
 */
import { FIELD, TERRAIN, type IslandTerrain, type PreyKind } from '../data/island.ts'
import { islandStart } from '../island/start.ts'
import type { Island, ZooAtTheMove } from '../island/state.ts'
import { islandClick, islandView, type IslandClick, type IslandView } from '../island/view.ts'

/** The stage's seed: its landing touches grass (24), scrub (25) and forest (26). */
export const HERD_STAGE_SEED = 2
const STAGE_ZOO: ZooAtTheMove = { cashM: 1_000_000, crates: [], leaseMonth: 100, movedMonth: 0 }

function click(island: Island, c: IslandClick): Island {
  const r = islandClick(island, c)
  if (!r.ok) throw new Error(`refused: ${JSON.stringify(c)} ${JSON.stringify(r.refusal)}`)
  return r.island
}

/** A zone of this land next to the landing, taken, with its fields, on Tours, the fields counted on its sign. */
export function herdStage(terrain: IslandTerrain, fields: 0 | 2): { readonly island: Island; readonly zone: number } {
  let island = islandStart(HERD_STAGE_SEED, STAGE_ZOO)
  const z = islandView(island).zones.find((x) => x.terrain === terrain && x.take.ok)
  if (!z) throw new Error(`no ${terrain} zone to take next to the landing on island ${HERD_STAGE_SEED}`)
  island = click(island, { do: 'take', zone: z.zone })
  for (let f = 0; f < fields; f++) island = click(island, { do: 'plant', zone: z.zone })
  island = click(island, { do: 'set', zone: z.zone, to: 'tours' })
  // The fields feed FIELD.months after the month they were planted in, and the sign counts them from the month after.
  for (let m = 0; m <= FIELD.months; m++) island = click(island, { do: 'endMonth' })
  return { island, zone: z.zone }
}

/** The zone's sign, read from the screen: prey and meat-eaters now, red heads, the keep (null: off) and the suggestion. */
export function signRead(v: IslandView, zone: number): { readonly prey: number; readonly hunters: number; readonly red: number; readonly keep: number | null; readonly suggested: number | null; readonly suggest: IslandClick | null } {
  const sign = v.zones[zone]!.open!.sign
  return {
    prey: sign?.prey?.n ?? 0,
    hunters: sign?.pack?.n ?? 0,
    red: sign?.pack?.red ?? 0,
    keep: sign?.keep?.n ?? null,
    suggested: sign?.keep?.suggested ?? null,
    suggest: sign?.keep?.suggest.click ?? null,
  }
}

const stock = (zone: number, kind: PreyKind | 'velociraptor', n: number): IslandClick =>
  kind === 'velociraptor' ? { do: 'pack', zone, kind, n } : { do: 'herd', zone, kind, n }

/** A case's clicks in a month: its stocking, then (on the sign as the stocking left it) its keep. */
interface Script {
  readonly stock: (m: number, zone: number) => IslandClick[]
  readonly keep?: (m: number, v: IslandView, zone: number) => IslandClick[]
}

function herdCase(script: Script, fields: 0 | 2): string[] {
  let { island, zone } = herdStage('grass', fields)
  const row: string[] = []
  for (let m = 0; m <= 24; m++) {
    for (const c of script.stock(m, zone)) island = click(island, c)
    for (const c of script.keep?.(m, islandView(island), zone) ?? []) island = click(island, c)
    const s = signRead(islandView(island), zone)
    row.push(`${s.prey}/${s.hunters}`)
    island = click(island, { do: 'endMonth' })
  }
  return row
}

const preyAt0RaptorsAt4 = (m: number, zone: number): IslandClick[] =>
  m === 0 ? [stock(zone, 'gallimimus', 10)] : m === 4 ? [stock(zone, 'velociraptor', 6)] : []
/** Prey first, the keep set at the first red head the sign shows, to the suggestion it marks (07 section 6). */
const held: Script = {
  stock: preyAt0RaptorsAt4,
  keep: (m, v, zone) => {
    const s = signRead(v, zone)
    return m >= 4 && s.keep === null && s.red > 0 && s.suggest ? [s.suggest] : []
  },
}
const raptorsFirst: Script = { stock: (m, zone) => (m === 0 ? [stock(zone, 'velociraptor', 6)] : m === 2 ? [stock(zone, 'gallimimus', 10)] : []) }
const alone: Script = { stock: preyAt0RaptorsAt4 }

function sweep(terrain: IslandTerrain, fields: 0 | 2): string {
  const stage = herdStage(terrain, fields)
  // What the land feeds, for the starts and for judging a start held: the tester's number, not the screen's (the sign shows no plants count).
  const C = TERRAIN[terrain].feeds + fields * FIELD.feeds
  const play1 = (P0: number, R0: number, how: 'once' | 'reads' | 'alone'): { holds: boolean; low: number } => {
    const zone = stage.zone
    let island = click(click(stage.island, stock(zone, 'gallimimus', P0)), stock(zone, 'velociraptor', R0))
    let first: number | null = null
    let low = Infinity
    for (let mo = 0; mo < 36; mo++) {
      const s = signRead(islandView(island), zone)
      if (how !== 'alone' && s.keep === null && s.red > 0) { first = s.suggested!; island = click(island, s.suggest!) }
      else if (how === 'reads' && s.keep !== null && s.red > 0) {
        // A dozen prey while the herd is under half what the land feeds (none to add to once the herd is gone), else the keep 2 lower.
        if (s.prey > 0 && s.prey < C / 2) island = click(island, stock(zone, 'gallimimus', 12))
        else island = click(island, { do: 'keep', zone, n: Math.max(2, s.keep - 2) })
      }
      island = click(island, { do: 'endMonth' })
      if (mo >= 24) low = Math.min(low, signRead(islandView(island), zone).hunters)
    }
    const prey = signRead(islandView(island), zone).prey
    return { holds: low >= Math.max(2, 0.75 * (first ?? Math.max(2, Math.floor(C / 10)))) && prey >= C / 4, low }
  }
  const starts: [number, number][] = []
  for (const P0 of [12, Math.round(C / 4), Math.round(C / 2), Math.round(0.9 * C)]) for (const R0 of [2, 6, 12]) starts.push([P0, R0])
  const n = (how: 'once' | 'reads'): number => starts.filter(([p, r]) => play1(p, r, how).holds).length
  const lo = starts.filter(([p, r]) => play1(p, r, 'alone').low <= 6).length
  return `set at the first red head ${n('once')}/12; reading on (a dozen prey, or the keep 2 lower, under red) ${n('reads')}/12; left alone, 6 or fewer by month 24 to 36: ${lo}/12`
}

/** Section 6's block as the screen plays it: the lines 07 prints between its fences. */
export function herdLinesOnScreen(): string[] {
  const lines: string[] = []
  for (const [name, script, fields] of [['prey first, keep at first red', held, 2], ['raptors first, bare grass (prey at month 2)', raptorsFirst, 0], ['prey first, pack left alone', alone, 2]] as const) {
    lines.push(`  ${name.padEnd(43)} ${herdCase(script, fields).filter((_, i) => i <= 12 || i % 3 === 0).join(' ')}`)
  }
  lines.push(`  ${''.padEnd(43)} (months 0-12, then 15, 18, 21, 24)`)
  return lines
}

/** The sweep's four lands as the screen plays them, in 07's order and words. */
export function sweepLinesOnScreen(): string[] {
  return ([['grass', 0], ['grass', 2], ['forest', 2], ['scrub', 2]] as const).map(([t, f]) => `    ${t}${f ? ' with 2 fields' : ''}, keep ${Math.floor((TERRAIN[t].feeds + f * FIELD.feeds) / 10)}: ${sweep(t, f)}`)
}

/** The block between section 6's fences in 07, as lines. */
export function section6Printed(doc: string): string[] {
  const block = doc.slice(doc.indexOf('The three cases, prey/raptors'))
  return block.slice(block.indexOf('```\n') + 4, block.indexOf('\n```', block.indexOf('```\n') + 4)).split('\n')
}
