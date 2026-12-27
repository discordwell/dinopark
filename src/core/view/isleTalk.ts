/** What the six keepers have to speak of on the island (R417; keeperTalk.ts has which sentence it is): their animals in all its areas, the eggs those have lying, and, after the night, whoever did not come back. */
import { CREW } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import type { Isle } from '../areas/state.ts'
import { hourAt } from '../running/clock.ts'
import { deedsOf, nightsWith, type Stands, type Talk } from './keeperTalk.ts'
import { aboutOf, carerSelf } from './carerWords.ts'

export function isleTalk(isle: Isle, tick: number, out: readonly { readonly area: string; readonly pen: number }[] = []): Talk {
  const heard = isle.heard ?? [], { crew, day } = isle, here = (name: string): boolean => isle.areas.some((a) => a.site.pens.some((p) => p.name === name))
  return {
    heard, day, hour: hourAt(tick), self: (who) => carerSelf(who, { pens: isle.areas.flatMap((a) => a.site.pens) }),
    of: (who) => isle.areas.flatMap((a) => a.site.pens.filter((p) => p.carer === who && !out.some((o) => o.area === a.id && o.pen === p.id)).map((pen): Stands => {
      const lies = a.brood?.clutches.find((c) => c.parents.includes(pen.name))
      return { on: a.id, pen, nights: nightsWith(pen, day), about: aboutOf({ park: a.site, holds: isle.holds?.filter((h) => h.area === a.id) }, pen), did: deedsOf(a.site, pen, a.id, heard, day, lies ? { egg: { w: '', nights: lies.days } } : {}) }
    })),
    ...(crew ? { after: {
      speaks: day - crew.day >= CREW.speaks, lost: crew.lost.map((l) => ROSTER.indexOf(l.name)).filter((i) => i >= 0),
      theirs: (who: number) => crew.theirs?.find((t) => t.was === ROSTER[who] && here(t.animal))?.animal ?? null,
    } } : {}),
  }
}
