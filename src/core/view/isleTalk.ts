/** What the six keepers have to speak of on the island (R417; keeperTalk.ts has which sentence it is): their animals in all its areas, the eggs those have lying, and, after the night, whoever did not come back. */
import { CREW } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import type { Isle } from '../areas/state.ts'
import { hourAt } from '../running/clock.ts'
import { deedsOf, type Stands, type Talk } from './keeperTalk.ts'
import { aboutOf } from './carerWords.ts'

export function isleTalk(isle: Isle, tick: number, out: readonly { readonly area: string; readonly pen: number }[] = []): Talk {
  const heard = isle.heard ?? [], { crew } = isle, here = (name: string): boolean => isle.areas.some((a) => a.site.pens.some((p) => p.name === name))
  return {
    heard, day: isle.day, hour: hourAt(tick),
    of: (who) => isle.areas.flatMap((a) => a.site.pens.filter((p) => p.carer === who && !out.some((o) => o.area === a.id && o.pen === p.id)).map((pen): Stands => ({
      on: a.id, pen, about: aboutOf({ park: a.site, holds: isle.holds?.filter((h) => h.area === a.id) }, pen),
      did: deedsOf(a.site, pen, a.id, heard, a.brood?.clutches.some((c) => c.parents.includes(pen.name)) ? { egg: '' } : {}),
    }))),
    ...(crew ? { after: {
      speaks: isle.day - crew.day >= CREW.speaks, lost: crew.lost.map((l) => ROSTER.indexOf(l.name)).filter((i) => i >= 0),
      theirs: (who: number) => crew.theirs?.find((t) => t.was === ROSTER[who] && here(t.animal))?.animal ?? null,
    } } : {}),
  }
}
