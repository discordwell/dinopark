// Usage: node tools/morning-bell.ts [seedFrom] [seedTo]
// R130 and round fifteen's step 4: the scripted follower (who mends in the advisor's order) from the morning
// after to the bell, on the three reference parks (their night as the test door's N ends it) and on its own
// park for seeds seedFrom..seedTo (default 1..10; the night as today's night reports it: every animal out of
// its pen broken, the first of the detail waiting at a station lost). One JSON line a game, then a summary:
// how many meet the underwriters' number, the days spent mending, the advisor's first move on the morning,
// and any day the follower was stuck with no sensible click.
import type { Seed } from '../src/contract/ids.ts'
import { ROUNDS } from '../src/core/data/frontBack.ts'
import { act } from '../src/core/frontback/actions.ts'
import { runDay } from '../src/core/frontback/day.ts'
import { mendedReading, reading } from '../src/core/frontback/hand.ts'
import { morningAfter } from '../src/core/frontback/morning.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { advice, newMemo, PLAYER, sensibleClick } from '../src/core/frontback/players.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { endNight } from '../src/game/app/testDoor.ts'

const from = Number(process.argv[2] ?? 1)
const to = Number(process.argv[3] ?? 10)

/** The night as the door's N ends it: contained, every animal out of its pen broken, one at a station lost. */
function morningOf(park: FbPark, seed: number, unbroken = false): FbPark {
  const { act: night } = nightOf(park, seed as Seed)
  const report = nightReportOf(park, night.level, endNight(night, park).card)
  return morningAfter(park, unbroken ? { ...report, broken: [] } : report)
}

interface Day { day: number; clicks: number; broken: number; counted: number; demand: number; stuck: boolean; verdict: string }

/** The follower's game from `morning` until the bell decides the round, as playGame plays one. */
function toBell(morning: FbPark) {
  let park = morning
  const memo = newMemo()
  const days: Day[] = []
  let refused = 0
  for (let guard = 0; !park.over && guard < 40; guard++) {
    let n = 0
    for (; n < 40; n++) {
      const chosen = PLAYER.follower(park, memo)
      if (!chosen) break
      const out = act(park, chosen)
      if (!out.ok) { refused++; break }
      park = out.park
    }
    const r = mendedReading(park)
    const demand = ROUNDS[park.round]!.guests
    const stuck = r.counted < demand && n === 0 && sensibleClick(park) === null
    const broken = park.broken.length
    const ran = runDay(park)
    days.push({ day: ran.report.day, clicks: n, broken, counted: ran.report.counted, demand, stuck, verdict: ran.report.late ? 'late' : ran.report.verdict })
    park = ran.park
  }
  return { park, days, refused }
}

const games: { name: string; seed: number }[] = [
  ...REFERENCE_PARK_NAMES.map((name) => ({ name, seed: referencePark(name).seed })),
  ...Array.from({ length: to - from + 1 }, (_, i) => ({ name: 'own', seed: from + i })),
]
const rows = []
for (const g of games) {
  const cut = g.name === 'own' ? playGame(g.seed, 'follower').cut : referencePark(g.name as never).park
  if (!cut) { console.log(JSON.stringify({ ...g, cut: null })); continue }
  const morning = morningOf(cut, g.seed)
  const first = advice(morning)
  const { park, days, refused } = toBell(morning)
  const ipo = park.record.filter((r) => r.round === morning.round).at(-1) ?? null
  const mendDays = days.findIndex((d) => d.broken === 0)
  // The same morning with no pen broken: whether the night's breakage is what cost the bell.
  const whole = toBell(morningOf(cut, g.seed, true)).park.record.filter((r) => r.round === morning.round).at(-1) ?? null
  const row = {
    park: g.name,
    seed: g.seed,
    day: morning.day + 1,
    pens: morning.pens.length,
    broken: morning.broken.length,
    bell: morning.deadline,
    atBell: morning.over,
    cashM: Math.round(morning.cashM * 10) / 10,
    firstNeed: first.need.kind,
    firstClick: first.click?.type ?? null,
    daysRun: days.length,
    // Days run with a pen still broken at the day's start (all of them when some never mend).
    mendingDays: mendDays < 0 ? days.length : mendDays,
    stillBroken: park.broken.length,
    stillLacks: reading(park).pens.filter((r) => r.broken).map((r) => `${r.pen.name || r.pen.id}:${r.lack}`),
    metUnbroken: whole?.met ?? null,
    guestsUnbroken: whole?.guests ?? null,
    met: ipo?.met ?? null,
    late: ipo?.late ?? null,
    bridged: ipo?.bridged ?? null,
    guests: ipo?.guests ?? null,
    demand: ROUNDS[morning.round]!.guests,
    stuckDays: days.filter((d) => d.stuck).map((d) => d.day),
    refused,
    days: days.map((d) => `${d.day}:${d.clicks}c/${d.broken}b/${d.counted}g/${d.verdict}`).join(' '),
  }
  rows.push(row)
  console.log(JSON.stringify(row))
}
const played = rows.filter((r) => !r.atBell)
console.log(
  `summary: ${rows.length} mornings (${rows.length - played.length} at the bell already); of the ${played.length} before the bell: met ${played.filter((r) => r.met).length} ` +
    `(late ${played.filter((r) => r.met && r.late).length}, after a bridge ${played.filter((r) => r.met && r.bridged).length}), missed ${played.filter((r) => r.met === false).length}; ` +
    `broken at dawn ${played.map((r) => `${r.broken}/${r.pens}`).join(' ')}; days mending ${played.map((r) => r.mendingDays).join(' ')}; ` +
    `first move ${[...new Set(played.map((r) => `${r.firstNeed}->${r.firstClick}`))].join(', ')}; stuck days ${played.reduce((a, r) => a + r.stuckDays.length, 0)}; never mended ${played.filter((r) => r.stillBroken > 0).length}; ` +
    `met with no pen broken ${played.filter((r) => r.metUnbroken).length}`,
)
