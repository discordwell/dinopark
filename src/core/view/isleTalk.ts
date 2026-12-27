/** What the six keepers have to speak of on the island (R417; keeperTalk.ts has which sentence it is): their animals in all its areas, in pens and loose on a range (R425), the eggs those have lying, and, after the night, whoever did not come back. */
import { CREW } from '../data/areas.ts'
import { ROSTER } from '../data/risk.ts'
import { isFamily } from '../areas/bred.ts'
import { asPen, livingIn, looseIn } from '../areas/roamers.ts'
import type { Isle } from '../areas/state.ts'
import { hourAt } from '../running/clock.ts'
import { deedsOf, nightsWith, type Stands, type Talk } from './keeperTalk.ts'
import { aboutOf, looselyOf } from './carerWords.ts'

const DANA = ROSTER.indexOf('Dana')
/** Two that are of one family, or have young together: of them she does not say that they have never met. */
const haveMet = ({ bred }: Isle, a: number | undefined, b: number | undefined): boolean => isFamily(bred, a, b) || (a !== undefined && b !== undefined && bred.kin.some((k) => k.of?.includes(a) && k.of.includes(b)))

export function isleTalk(isle: Isle, tick: number, out: readonly { readonly area: string; readonly pen: number }[] = []): Talk {
  const heard = isle.heard ?? [], { crew, day } = isle, here = (name: string): boolean => isle.areas.some((a) => livingIn(a).some((p) => p.name === name))
  return {
    heard, day, hour: hourAt(tick),
    of: (who) => isle.areas.flatMap((a) => [
      ...a.site.pens.filter((p) => p.carer === who && !out.some((o) => o.area === a.id && o.pen === p.id)).map((pen): Stands => {
        const lies = a.brood?.clutches.find((c) => c.parents.includes(pen.name)), { calls, ...did } = deedsOf(a.site, pen, a.id, heard, day, lies ? { egg: { w: '', nights: lies.days } } : {})
        const strangers = calls && !(who === DANA && haveMet(isle, pen.who, a.site.pens.find((p) => p.name === calls.w)?.who))
        return { on: a.id, pen, nights: nightsWith(pen, day), about: aboutOf({ park: a.site, holds: isle.holds?.filter((h) => h.area === a.id) }, pen), did: strangers ? { ...did, calls } : did }
      }),
      // It has no pen of its own: of what the player did for it only its coat is there to be spoken of.
      ...looseIn(a).filter((l) => l.who.carer === who).map((l): Stands => {
        const pen = asPen(l), { painted } = deedsOf(a.site, pen, a.id, heard, day)
        return { on: a.id, pen, nights: nightsWith(l.who, day), about: looselyOf(pen.id), did: painted ? { painted } : {} }
      }),
    ]),
    ...(crew ? { after: {
      speaks: day - crew.day >= CREW.speaks, lost: crew.lost.map((l) => ROSTER.indexOf(l.name)).filter((i) => i >= 0),
      theirs: (who: number) => crew.theirs?.find((t) => t.was === ROSTER[who] && here(t.animal))?.animal ?? null,
    } } : {}),
  }
}
