// Usage: node tools/island-settings.ts [--seeds 1-20] [--zoo research|live] [--players shown,follower] [--undo] [--undo-hunt]
// Core seventeen, step 2 ("one right answer"; stranger X: "every square ends the same ... because Tours wins on every
// number shown"). For the six scripted players of 07 section 20 and a seventh who sets each zone by the best number its
// switch shows (players.ts shownPlan), over the seeds: the share of zones ending on each setting at the cut (zones of
// ours holding animals, the landing aside), the seeds whose zones end on two settings or more, and for every setting
// clicked, what its switch showed before the click (pay a month, guests in beds) beside what the zone then brought
// (the next month's end, and each month it stayed so). --undo plays with core seventeen's step 2 mend at its undo
// (islandSettingsUndo.ts).
import { SETTING_NOTE } from './islandSettingsUndo.ts'
import { SETTINGS, type Setting } from '../src/core/data/island.ts'
import { SEVEN_PLAYERS } from '../src/core/data/islandPlayers.ts'
import { playIsland, type IslandGame } from '../src/core/island/play.ts'
import type { Island, OurZone } from '../src/core/island/state.ts'
import { islandClick, switchOf } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'research')
const PLAYERS = arg('--players', SEVEN_PLAYERS.join(',')).split(',') as typeof SEVEN_PLAYERS[number][]

interface SetClick { setting: Setting; shownPayM: number; shownGuests: number; nextPayM: number | null; nextGuests: number | null; lifePayM: number[]; lifeGuests: number[] }

/** Replays a game's clicks, reading each set's switch before the click and following the zone afterward. */
function study(g: IslandGame): { sets: SetClick[]; endings: Setting[] } {
  let island: Island = g.landed
  const sets: SetClick[] = []
  const open = new Map<number, SetClick>()
  for (const made of g.clicks) {
    for (const a of made) {
      if (a.do === 'set') {
        const sw = switchOf(island, a.zone).find((s) => s.setting === a.to)!
        const c: SetClick = { setting: a.to, shownPayM: sw.payM, shownGuests: sw.guests, nextPayM: null, nextGuests: null, lifePayM: [], lifeGuests: [] }
        sets.push(c)
        open.set(a.zone, c)
      }
      const r = islandClick(island, a)
      if (!r.ok) throw new Error(`replay: ${r.refusal.code}`)
      island = r.island
    }
    if (island.cut) break
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    island = e.island
    for (const zm of e.month!.zones) {
      const c = open.get(zm.zone)
      if (!c) continue
      if (c.nextPayM === null) { c.nextPayM = zm.takingsM; c.nextGuests = zm.guests }
      c.lifePayM.push(zm.takingsM)
      c.lifeGuests.push(zm.guests)
    }
  }
  const endings = g.island.zones
    .filter((z, i): z is OurZone => z.land === 'ours' && i !== g.island.landing && !!(z.herd || z.pack || z.pens.length))
    .map((z) => z.use.setting)
  return { sets, endings }
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-')
const t0 = Date.now()
console.log(`core seventeen step 2: the settings zones end on, and what each switch showed against what it brought; seeds ${s0}-${s1} (${ZOO} zoo; ${SETTING_NOTE})`)
console.log('player      | zones at the cut locked/tours/roam/hunt % (n) | seeds with 2+ settings | seeds that set Hunt | per setting clicked: n, shown pay / next month / a month after, $M; shown guests / next / after')
const all: Record<Setting, SetClick[]> = { locked: [], tours: [], roam: [], hunt: [] }
for (const p of PLAYERS) {
  const games = SEEDS.map((seed) => playIsland(p, seed, ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed)))
  const studied = games.map(study)
  const ends = studied.flatMap((s) => s.endings)
  const share = SETTINGS.map((k) => Math.round((100 * ends.filter((e) => e === k).length) / Math.max(1, ends.length))).join('/')
  const two = studied.filter((s) => new Set(s.endings).size >= 2).length
  const hunts = studied.filter((s) => s.sets.some((c) => c.setting === 'hunt')).length
  const by = SETTINGS.map((k) => {
    const cs = studied.flatMap((s) => s.sets.filter((c) => c.setting === k))
    all[k].push(...cs)
    if (!cs.length) return `${k} 0`
    return `${k} ${cs.length}: ${f1(mean(cs.map((c) => c.shownPayM)))}/${f1(mean(cs.flatMap((c) => (c.nextPayM === null ? [] : [c.nextPayM]))))}/${f1(mean(cs.flatMap((c) => c.lifePayM)))}; ${f1(mean(cs.map((c) => c.shownGuests)))}/${f1(mean(cs.flatMap((c) => (c.nextGuests === null ? [] : [c.nextGuests]))))}/${f1(mean(cs.flatMap((c) => c.lifeGuests)))}`
  }).join('  ')
  console.log(`${p.padEnd(11)} | ${`${share} (${ends.length})`.padEnd(45)} | ${`${two}/${SEEDS.length}`.padEnd(22)} | ${`${hunts}/${SEEDS.length}`.padEnd(18)} | ${by}`)
}
console.log(`all seven   | per setting clicked: ${SETTINGS.map((k) => `${k} ${all[k].length}: shown $${f1(mean(all[k].map((c) => c.shownPayM)))}M, brought $${f1(mean(all[k].flatMap((c) => c.lifePayM)))}M a month`).join('; ')}`)
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`)
