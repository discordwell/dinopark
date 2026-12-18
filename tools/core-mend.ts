// Usage: node tools/core-mend.ts [--seeds 1-10] [--json]
// R136's numbers, by the builder lane's method (tools/morning-bell.ts, rounds fourteen and fifteen): the
// mornings after the three reference parks' nights (the test door's N) and the follower's own park's on
// seeds 1-10, each played to the bell by two followers: the one who pays for mends as the advisor names
// them (the pen that draws most first) and the one who pays for none. Per morning: the broken pens, the
// day's ends until the yards' turns mend the last of them, what mending every one now would cost against
// a whole day of the park's income, and how each follower's round ended. Then the summary against R136
// (3)'s targets (a) to (d), and what the night cost: money and days against the same morning with
// nothing broken, played by the paying follower.
// FB_PATCH (JSON, table name to fields) patches any table, as in core-table.ts, e.g. '{"ICE_AGE":{"morningDays":3}}'.
import type { Seed } from '../src/contract/ids.ts'
import * as TABLES from '../src/core/data/frontBack.ts'
import { ARMOURY, DAY, FB_BUILDING, ROUNDS } from '../src/core/data/frontBack.ts'
import { act, type Action } from '../src/core/frontback/actions.ts'
import { runDay } from '../src/core/frontback/day.ts'
import { morningAfter } from '../src/core/frontback/morning.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYER, newMemo, sensibleClick, thriftyFollower, type Memo } from '../src/core/frontback/players.ts'
import { mendPriceM, mendTurns, readPark } from '../src/core/frontback/rules.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { endNight } from '../src/game/app/testDoor.ts'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1]! : fallback
}
for (const [name, patch] of Object.entries(JSON.parse(process.env.FB_PATCH ?? '{}') as Record<string, object>)) {
  Object.assign((TABLES as unknown as Record<string, object>)[name]!, patch)
}
const [lo, hi] = arg('seeds', '1-10').split('-').map(Number) as [number, number]
const json = process.argv.includes('--json')

/** The night as the door's N ends it: contained, every animal out of its pen broken, one at a station lost. */
function morningOf(park: FbPark, seed: number, unbroken = false): FbPark {
  const { act: night } = nightOf(park, seed as Seed)
  const report = nightReportOf(park, night.level, endNight(night, park).card)
  return morningAfter(park, unbroken ? { ...report, broken: [] } : report)
}

const income = (park: FbPark): number => {
  let upkeep = 0
  for (const b of park.buildings) upkeep += FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0)
  return readPark({ ...park, broken: [] }).guests * DAY.ticketM - upkeep
}

type Decide = (park: FbPark, memo: Memo) => Action | null

/** A follower's game from `morning` until the round is decided, as playGame plays one. */
function toBell(morning: FbPark, decide: Decide) {
  let park = morning
  const memo = newMemo()
  let paidM = 0, mends = 0, days = 0, mendedOn = morning.broken.length ? -1 : 0, lostM = 0, stuck = 0
  for (let guard = 0; park.round === morning.round && !park.over && guard < 40; guard++) {
    let n = 0
    for (; n < 40; n++) {
      const chosen = decide(park, memo)
      if (!chosen) break
      const out = act(park, chosen)
      if (!out.ok) break
      if (chosen.type === 'mend') { paidM += out.priceM; mends++ }
      park = out.park
    }
    // 04 9's stuck: short of the demand, no click made, and none the cash can pay would add guests.
    if (n === 0 && readPark(park).counted < ROUNDS[park.round]!.guests && sensibleClick(park) === null) stuck++
    // The takings the broken pens kept away today: the night's price in money, with what was paid to mend.
    lostM += (readPark({ ...park, broken: [] }).guests - readPark(park).guests) * DAY.ticketM
    const ran = runDay(park)
    days++
    park = ran.park
    if (mendedOn < 0 && park.broken.length === 0) mendedOn = days
  }
  const rec = park.record.filter((r) => r.round === morning.round).at(-1) ?? null
  const ended = !rec ? 'none' : !rec.met ? 'missed' : rec.bridged ? 'bridge' : rec.late ? 'late' : 'met'
  return { park, paidM, mends, days, mendedOn, lostM, stuck, ended, guests: rec?.guests ?? null, cashM: park.cashM, day: park.day }
}

const games = [
  ...REFERENCE_PARK_NAMES.map((name) => ({ name: name as string, seed: referencePark(name).seed, cut: referencePark(name).park as FbPark | null })),
  ...Array.from({ length: hi - lo + 1 }, (_, i) => ({ name: 'own', seed: lo + i, cut: playGame(lo + i, 'follower').cut })),
]
const rows = []
for (const g of games) {
  if (!g.cut) continue
  const m = morningOf(g.cut, g.seed)
  const turns = mendTurns(m)
  const byTurns = turns.some((t) => t.days === null) ? null : Math.max(0, ...turns.map((t) => t.days!))
  const allM = m.broken.reduce((s, id) => s + mendPriceM(m.pens.find((p) => p.id === id)!), 0)
  const inc = income(m)
  const pay = m.over ? null : toBell(m, PLAYER.follower)
  const none = m.over ? null : toBell(m, thriftyFollower)
  const whole = m.over ? null : toBell(morningOf(g.cut, g.seed, true), PLAYER.follower)
  const row = {
    park: g.name, seed: g.seed, day: m.day + 1, bell: m.deadline, atBell: m.over, cashM: +m.cashM.toFixed(1),
    broken: `${m.broken.length}/${m.pens.length}`, yards: m.buildings.filter((b) => b.kind === 'yard').length,
    turns: turns.map((t) => t.days ?? t.need).join(','), byTurns,
    allM: +allM.toFixed(1), incomeM: +inc.toFixed(1), allDays: +(allM / inc).toFixed(2),
    pays: pay && { ended: pay.ended, mends: pay.mends, paidM: +pay.paidM.toFixed(1), mendedOn: pay.mendedOn, guests: pay.guests, stuck: pay.stuck },
    none: none && { ended: none.ended, mendedOn: none.mendedOn, guests: none.guests, stuck: none.stuck },
    whole: whole && { ended: whole.ended, guests: whole.guests },
    // What the night cost the paying follower: the takings its broken pens kept away until mended, and the mends it paid for;
    // the days until the last was mended (-1: not by the round's end), and how many days later than the unbroken morning's the round ended.
    nightM: pay ? +(pay.lostM + pay.paidM).toFixed(1) : null,
    nightIncomeDays: pay ? +((pay.lostM + pay.paidM) / inc).toFixed(2) : null,
    // The follower who pays for none: the takings kept away until the round ended.
    nightNoneM: none ? +none.lostM.toFixed(1) : null,
    nightDays: pay ? pay.mendedOn : null,
    laterDays: pay && whole ? pay.day - whole.day : null,
  }
  rows.push(row)
  if (json) console.log(JSON.stringify(row))
  else {
    const p = row.pays, n = row.none
    console.log(
      `${row.park.padEnd(9)} ${String(row.seed).padStart(2)} day ${String(row.day).padStart(2)} bell ${String(row.bell).padStart(2)} $${String(row.cashM).padStart(5)} ` +
        `broken ${row.broken.padEnd(5)} yards ${row.yards}+lab turns ${row.turns.padEnd(20)} all ${String(row.byTurns ?? '-').padStart(2)}d ` +
        `mend all $${row.allM} = ${row.allDays} days of $${row.incomeM} | ` +
        (p && n ? `pays: ${p.ended} (${p.mends} for $${p.paidM}) | none: ${n.ended}${n.stuck ? ` stuck ${n.stuck}` : ''} | whole: ${row.whole!.ended} | night $${row.nightM}M, mended in ${row.nightDays}d, ${row.laterDays}d later` : 'at the bell'),
    )
  }
}
const played = rows.filter((r) => !r.atBell)
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2 }
const count = (who: 'pays' | 'none', ok: readonly string[]): number => played.filter((r) => ok.includes(r[who]!.ended)).length
console.log(
  `summary (${rows.length} mornings, ${played.length} before the bell; ICE_AGE.morningDays ${TABLES.ICE_AGE.morningDays}, MEND.share ${TABLES.MEND.share}):\n` +
    `  (a) pays: met by the bell ${count('pays', ['met'])} of ${played.length}, a day late ${count('pays', ['late'])}, after a bridge ${count('pays', ['bridge'])}, missed ${count('pays', ['missed'])}\n` +
    `  (b) none: met by the bell ${count('none', ['met'])} of ${played.length}, a day late ${count('none', ['late'])}, after a bridge ${count('none', ['bridge'])}, missed ${count('none', ['missed'])}; stuck days ${played.reduce((n, r) => n + r.none!.stuck, 0)}; every pen mends by turns on ${rows.filter((r) => r.byTurns !== null).length} of ${rows.length}\n` +
    `  (c) mending every broken pen now costs ${med(rows.map((r) => r.allDays))} days of income (median of ${rows.length}; ${rows.map((r) => r.allDays).join(' ')})\n` +
    `  (d) days by turns alone: median ${med(rows.map((r) => r.byTurns ?? 99))} (${rows.map((r) => r.byTurns ?? '-').join(' ')})\n` +
    `  night: median $${med(played.map((r) => r.nightM!))}M (${played.map((r) => r.nightM).join(' ')}), mended in a median ${med(played.map((r) => r.nightDays!))} days (${played.map((r) => r.nightDays).join(' ')}), the round ended ${played.map((r) => r.laterDays).join(' ')} days later than unbroken; whole mornings met by the bell ${played.filter((r) => r.whole!.ended === 'met').length}; demand ${ROUNDS[5]!.guests}\n` +
    `  night in days of income (paying): median ${med(played.map((r) => r.nightIncomeDays!))} (${played.map((r) => r.nightIncomeDays).join(' ')}); paying for none: median $${med(played.map((r) => r.nightNoneM!))}M kept away until the round ended (${played.map((r) => r.nightNoneM).join(' ')})`,
)
