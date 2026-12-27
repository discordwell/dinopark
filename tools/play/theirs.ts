// What his men say of the animals they look after by day (R413, src/core/breach/ofTheirs.ts), over whole nights played by script: which lines, how many a night, on which leg, how far apart,
// and whether anything was after him as one was said. `--policy=looks`: he raises the gun at an animal he can see, for two seconds, now and then, and fires none.
//
//   node tools/play/theirs.ts [--seeds=1-8] [--days=14] [--policy=sneak|driver|looks] [--minutes=70] [--why]
import type { BreachAct } from '../../src/contract/game.ts'
import { carersMet } from '../../src/core/areas/carers.ts'
import { whereIs } from '../../src/core/breach/atHome.ts'
import { manNear } from '../../src/core/breach/hits.ts'
import { nothingAfterHim } from '../../src/core/breach/mapNight.ts'
import { offLook } from '../../src/core/breach/usable.ts'
import { ROSTER } from '../../src/core/data/risk.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { LINES } from '../../src/core/data/speech.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { youSee } from '../../src/core/ground/sight.ts'
import { spoken } from '../../src/core/view/speech.ts'
import { isleOf, playJourney } from './journey.ts'

const flags = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k!, v ?? ''] as const }))
const [from, to] = (flags.get('seeds') ?? '1-8').split('-').map(Number) as [number, number | undefined], days = Number(flags.get('days') ?? 14), policy = flags.get('policy') ?? 'sneak', most = Number(flags.get('minutes') ?? 70)

let nights = 0, total = 0, silent = 0
const count = new Map<string, number>()
for (let seed = from; seed <= (to ?? from); seed++) {
  const isle = carersMet(isleOf(seed, days, undefined)), said: { readonly line: string; readonly at: number; readonly leg: string }[] = []
  const where = new Map<string, { readonly near: string; readonly kept: number; readonly his: string; readonly closest: number; readonly by: number; readonly looks: number; readonly seen: number; readonly seconds: number }>()
  let ticks = 0, bad = 0, raisedAt = -Infinity
  const looks = (act: BreachAct): { aim?: boolean } => {
    const { breach: b } = act
    if (ticks - raisedAt < 2 * TICK_HZ) return { aim: true }
    if (ticks - raisedAt < 45 * TICK_HZ || !nothingAfterHim(b)) return {}
    if (!b.actors.some((a) => a.mode !== 'dead' && distance(a.at, b.player.at) < 45 && offLook(b.player.at, b.player.yaw, a.at) < 0.09)) return {}
    raisedAt = ticks
    return { aim: true }
  }
  const row = playJourney(isle, seed, days, policy === 'looks' ? 'sneak' : policy, most, undefined, (act, events) => {
    ticks++
    const leg = act.journey!.leg, name = leg.kind === 'area' ? leg.area : 'road'
    if (name !== 'road' && ticks % TICK_HZ === 0) {
      // Whether the man who is near has any of his own here at all, and how long one of them was before the player's eyes.
      const near = manNear(act.level, act.breach) as number | undefined, own = (act.level.kept ?? []).filter((l) => l.carer === near), you = act.breach.player
      const w = where.get(name) ?? { near: 'nobody', kept: act.level.kept?.length ?? 0, his: '', closest: Infinity, by: 0, looks: 0, seen: 0, seconds: 0 }
      const spots = own.map((l) => ({ l, at: whereIs(act.level, act.breach, l) })), far = (p: { readonly x: number; readonly z: number }): number => distance(p, you.at)
      const by = spots.flatMap((s) => ('at' in s.at && far(s.at.at) < 50 ? [s.at.at] : [])), looksAt = by.filter((p) => offLook(you.at, you.yaw, p) < 0.44), eyes = looksAt.some((p) => youSee(act.level, you, { at: p }, 1))
      where.set(name, {
        ...w, ...(near === undefined ? {} : { near: ROSTER[near]!, his: spots.map((s) => `${s.l.species} ${s.at.is}`).join(', ') }), closest: Math.min(w.closest, ...spots.flatMap((s) => ('at' in s.at ? [far(s.at.at)] : []))),
        by: w.by + (by.length ? 1 : 0), looks: w.looks + (looksAt.length ? 1 : 0), seen: w.seen + (eyes && nothingAfterHim(act.breach) ? 1 : 0), seconds: w.seconds + 1,
      })
    }
    for (const e of events) if (e.kind === 'ofTheirs') {
      const line = spoken(act, [e], []).at(-1)!.line!, l = act.journey!.leg
      if (!nothingAfterHim(act.breach)) bad++
      said.push({ line, at: ticks / TICK_HZ, leg: l.kind === 'area' ? l.area : 'road' })
      count.set(line.split('.')[0] === 'own' ? line : line.split('.')[0]!, (count.get(line.split('.')[0] === 'own' ? line : line.split('.')[0]!) ?? 0) + 1)
    }
  }, policy === 'looks' ? looks : undefined)
  nights++
  total += said.length
  if (!said.length) silent++
  const near = said.slice(1).map((s, i) => s.at - said[i]!.at)
  console.log(`${seed}: ${row.ended ?? 'NOT OUT'} in ${row.minutes} min, ${row.areas.length} areas; ${said.length} said, nearest ${near.length ? Math.min(...near).toFixed(0) : '-'} s apart${bad ? `, ${bad} WITH SOMETHING AFTER HIM` : ''}`)
  for (const s of said) console.log(`     ${(s.at / 60).toFixed(1)} min, ${s.leg}: ${ROSTER[Number(s.line.split('.').at(-1))]}: "${LINES[s.line]!.text}"`)
  if (flags.has('why')) for (const [name, w] of where) console.log(`     ${name}: ${w.near} near, his (of ${w.kept}): ${w.his || 'none'}; closest ${w.closest.toFixed(0)} m; ${w.seconds} s, of them within 50 m ${w.by}, looking that way ${w.looks}, seen in peace ${w.seen}`)
}
console.log(`${policy}: ${nights} nights, ${(total / nights).toFixed(1)} a night, ${silent} without any; ${[...count].sort().map(([k, n]) => `${k} ${n}`).join(', ')}`)
