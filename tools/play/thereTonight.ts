/**
 * What of the night a leg has for him to do or to come to, whether or not he does it: for neverComes.ts. No scripted player lights the lamp over the nest, knocks on a pipe or rolls her dinner, and so none of it comes in a night of theirs; whether it was
 * there is what can be asked. By the names of writtenFor.ts; a name without its word (`event cable`) stands for all of that kind.
 */
import type { BreachAct } from '../../src/contract/game.ts'
import { dinnerHatch } from '../../src/core/breach/dinnerAt.ts'
import { hallOwnOf } from '../../src/core/breach/hallAt.ts'
import { chestOf } from '../../src/core/breach/keeperChest.ts'
import { planOf } from '../../src/core/breach/roomPlace.ts'
import { hisWays } from '../../src/core/breach/hisWays.ts'
import { tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import { TROLLEY } from '../../src/core/data/trolley.ts'
import { namedWords } from './writtenFor.ts'

const LEFT = namedWords('LeftKind')

/** The names this can say something of: where one of them was there on no leg of any night, no reason holds for it. */
export const KNOWS = /^(event (unasked|hallHold|hallDone|behind what|chest|bottle|punched|way way|trolley|tunnel|dinner|pipeKnocked|cable|coaster|grateGives|grateGroans|growlsDown|breaksIn|climbsHole|find what|handled|jeep|townOwes|radio|wrecksFound|lockdown at=airfield|guardSaves)|line (shout|lost|gone|you\.(wreck|roads|gates))|scene (place|shut|field|passing|dear|home)|tide (one|he|it))\b/

/** Of a leg as he comes into it. */
export function thereOn({ level, journey, breach: b }: BreachAct): readonly string[] {
  const out: string[] = [], room = level.rooms?.[0], plan = room === undefined ? undefined : planOf(room), { road } = level, lines = level.own?.lines ?? []
  if (level.unasked !== undefined) out.push(`event unasked what=${level.unasked.what}`, 'event unasked')
  if (room !== undefined) {
    const work = plan?.work?.what, own = hallOwnOf(room)
    if (work !== undefined) out.push(`event hallHold what=${work}`, `event hallDone what=${work}`, 'event hallHold', 'event hallDone')
    if (own !== undefined) out.push(`event behind what=${own}`)
    if (chestOf(room) !== undefined) out.push('event chest')
    // The bottles stand where the young one cries.
    if (work === 'lamp') out.push('event bottle')
    if (room.hall === 'townroad' && room.plan === undefined) out.push('event punched')
    for (const w of room.ways) { if (w.own !== undefined) out.push(`event way way=${w.own}`); else if (tunnelMetres(w) >= TROLLEY.least) out.push('event trolley') }
    if (hisWays(level).length > 0 || room.ways.some((w) => w.own === undefined && tunnelMetres(w) >= 39)) out.push('event tunnel')
    if (dinnerHatch(level) !== null) out.push('event dinner')
  }
  // The airfield of the landing, with its radio and its wrecks.
  if (level.byRoad !== true && level.way !== undefined && level.road === undefined) out.push('event radio', 'event wrecksFound', 'event lockdown at=airfield', 'line you.wreck', 'line you.roads', 'line you.gates')
  // Whoever of his men is with him by now.
  if (b.withYou.length > 0) out.push('event guardSaves', 'line shout.', 'line lost.', 'line gone.')
  if (level.hallPipe !== undefined) out.push('event pipeKnocked')
  if (lines.length > 0) out.push('event cable')
  if ((level.own?.coasters?.length ?? 0) > 0) out.push('event coaster')
  if ((level.land?.below?.grates.length ?? 0) > 0) out.push('event grateGives', 'event grateGroans', 'event growlsDown', 'event breaksIn', 'event climbsHole')
  for (const f of level.finds ?? []) { out.push(`event find what=${f.kind}`); if (LEFT.includes(f.kind)) out.push(`event handled what=${f.kind}`, 'event handled') }
  if ((road?.jeeps?.length ?? 0) > 0) out.push('event jeep')
  if (road?.town !== undefined) out.push('event townOwes')
  for (const s of level.land?.stands ?? []) if (s.kind === 'place') out.push(`scene place ${s.place}`)
  for (const s of road?.stubs ?? []) out.push(`scene shut ${s.by}`)
  for (const t of road?.field?.things ?? []) out.push(`scene field ${t.kind}`)
  for (const k of level.passing?.kinds ?? []) out.push(`scene passing ${k}`)
  if ((road?.shut ?? []).some((g) => g.dear !== undefined)) out.push('scene dear')
  if ((level.loved?.length ?? 0) > 0) out.push('scene home')
  if (level.tide?.stands !== undefined) out.push('tide one stands before the gate', 'tide he sees it', 'tide it goes')
  if (journey !== undefined && journey.seen.length === 1) out.push('event rings')
  return [...new Set(out)]
}
