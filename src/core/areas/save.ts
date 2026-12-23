/**
 * An island of areas as text, for the browser's storage (R254, R272): the island at its last dawn as plain data, each
 * site's cells written as short runs (nine sites of 600 cells are about 30 KB), what was done since with its ticks, and the
 * stamp of the rules it was built under: a save made under other rules is not opened.
 */
import * as areas from '../data/areas.ts'
import type { FbPark } from '../frontback/park.ts'
import { stampOf } from '../frontback/stamp.ts'
import { RUN_RULES_STAMP } from '../running/step.ts'
import type { IsleLog } from './run.ts'
import type { Isle } from './state.ts'

/** This build's rules of the areas: every number they are played by, the zoo's, its clock's and the scenery's among them. */
export const AREAS_STAMP = `${stampOf(areas)}.${RUN_RULES_STAMP}`

/** Values as "value*count" runs. */
const runs = (values: ArrayLike<number | string>): string => {
  const out: string[] = []
  for (let i = 0; i < values.length;) {
    let n = 1
    while (values[i + n] === values[i]) n++
    out.push(n > 1 ? `${values[i]}*${n}` : String(values[i]))
    i += n
  }
  return out.join(' ')
}
const unrun = (text: string): string[] => text.split(' ').flatMap((r) => { const [v, n] = r.split('*'); return Array.from({ length: n ? Number(n) : 1 }, () => v!) })

const PACKED = ['kind', 'owner', 'pathParent', 'laneParent'] as const

export function encodeIsle({ began, entries, tick, fight }: IsleLog, savedAt: number): string {
  const sites = began.areas.map((a) => ({ ...a, site: { ...a.site, terrain: runs(a.site.terrain), ...Object.fromEntries(PACKED.map((k) => [k, runs(a.site[k])])) } }))
  return JSON.stringify({ areas: 2, stamp: AREAS_STAMP, savedAt, isle: { ...began, areas: sites }, entries, tick, fight })
}

export type OpenedIsle = { readonly ok: true; readonly log: IsleLog; readonly savedAt: number } | { readonly ok: false; readonly why: 'not-ours' | 'other-rules' }

export function decodeIsle(text: string): OpenedIsle {
  try {
    const s = JSON.parse(text)
    if (!s?.areas || !s.isle?.areas) return { ok: false, why: 'not-ours' }
    if (s.stamp !== AREAS_STAMP) return { ok: false, why: 'other-rules' }
    const isle = { ...s.isle, areas: s.isle.areas.map((a: { site: Record<string, unknown> }) => {
      const site = { ...a.site } as Record<string, unknown>
      site.terrain = unrun(site.terrain as string)
      site.kind = Uint8Array.from(unrun(site.kind as string).map(Number))
      for (const k of ['owner', 'pathParent', 'laneParent']) site[k] = Int16Array.from(unrun(site[k] as string).map(Number))
      return { ...a, site: site as unknown as FbPark }
    }) } as Isle
    return { ok: true, log: { began: isle, entries: s.entries, tick: Number(s.tick), ...(s.fight ? { fight: s.fight } : {}) }, savedAt: Number(s.savedAt) }
  } catch {
    return { ok: false, why: 'not-ours' }
  }
}
