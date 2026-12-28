/** The ten with something of their own to do on the island (data/folk.ts): three at the most on all of it together, in any area guests walk in; and what he has built for them so far, wherever it was. */
import { FOLK_THINGS, type FolkThing } from '../data/folk.ts'
import type { FbPark } from '../frontback/park.ts'
import { seenCells } from '../frontback/rules.ts'
import { folkOut, type FolkOut } from '../running/folk.ts'
import type { Isle } from './state.ts'

let last: { readonly areas: Isle['areas']; readonly seed: number; readonly day: number; readonly out: readonly FolkOut[] } | null = null
/** Those about now, each in his area. Asked every frame, and worked out again when some area's ground has changed. */
export function folkOnIsle({ areas, seed, day }: Pick<Isle, 'areas' | 'seed' | 'day'>): readonly FolkOut[] {
  if (last && last.seed === seed && last.day === day && last.areas.length === areas.length && areas.every((a, i) => a.site === last!.areas[i]!.site && a.ride === last!.areas[i]!.ride)) return last.out
  const out = folkOut(areas.map((a) => { const home = seenCells(a.site); return { on: a.id, site: a.site, reached: (c: number) => home[c]! >= 0, ride: a.ride } }), seed, day)
  last = { areas, seed, day, out }
  return out
}

/** The kinds that are in the garden's tray on the island: built in the zoo, in any area, or come along from the zoo's garden. */
export const askedOn = (isle: Pick<Isle, 'areas' | 'asked' | 'brought'>): readonly FolkThing[] =>
  FOLK_THINGS.filter((k) => isle.asked?.includes(k) || isle.areas.some((a) => a.site.asked?.includes(k)) || isle.brought?.some((b) => b.kind === k))
/** An area's ground with them, for the hand that lays the garden there. */
export const withAsked = <P extends Pick<FbPark, 'asked'>>(isle: Pick<Isle, 'areas' | 'asked' | 'brought'>, site: P): P => { const asked = askedOn(isle); return asked.length ? { ...site, asked } : site }
