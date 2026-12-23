/**
 * An island of areas as text, for the browser's storage (R254): the state's plain data, each site's cells written as
 * short runs (nine sites of 600 cells are about 30 KB), with the stamp of the rules it was built under: a save made
 * under other rules is not opened.
 */
import * as areas from '../data/areas.ts'
import * as scenery from '../data/scenery.ts'
import type { FbPark } from '../frontback/park.ts'
import { FB_RULES_STAMP, stampOf } from '../frontback/stamp.ts'
import type { Isle } from './state.ts'

/** This build's rules of the areas: every number they are played by, the zoo's among them. */
export const AREAS_STAMP = `${stampOf(areas)}.${FB_RULES_STAMP}.${stampOf(scenery)}`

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

export function encodeIsle(isle: Isle, savedAt: number): string {
  const sites = isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: runs(a.site.terrain), ...Object.fromEntries(PACKED.map((k) => [k, runs(a.site[k])])) } }))
  return JSON.stringify({ areas: 1, stamp: AREAS_STAMP, savedAt, isle: { ...isle, areas: sites } })
}

export type OpenedIsle = { readonly ok: true; readonly isle: Isle; readonly savedAt: number } | { readonly ok: false; readonly why: 'not-ours' | 'other-rules' }

export function decodeIsle(text: string): OpenedIsle {
  try {
    const s = JSON.parse(text)
    if (s?.areas !== 1 || !s.isle?.areas) return { ok: false, why: 'not-ours' }
    if (s.stamp !== AREAS_STAMP) return { ok: false, why: 'other-rules' }
    const isle = { ...s.isle, areas: s.isle.areas.map((a: { site: Record<string, unknown> }) => {
      const site = { ...a.site } as Record<string, unknown>
      site.terrain = unrun(site.terrain as string)
      site.kind = Uint8Array.from(unrun(site.kind as string).map(Number))
      for (const k of ['owner', 'pathParent', 'laneParent']) site[k] = Int16Array.from(unrun(site[k] as string).map(Number))
      return { ...a, site: site as unknown as FbPark }
    }) } as Isle
    return { ok: true, isle, savedAt: Number(s.savedAt) }
  } catch {
    return { ok: false, why: 'not-ours' }
  }
}
