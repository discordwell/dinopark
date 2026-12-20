// Usage: node tools/way-costs.ts
// lane/way, 2026-12-19 (R183, the coordinator's step 1): what one reading of the map costs in seconds, from BEARINGS
// alone (stepBearings, tick by tick), for a player who has walked 100 m since the last reading, one who ran from a pack
// for a minute (sprinting whenever the sprint is whole, walking while it recovers: PLAYER.sprint, sprintSeconds,
// sprintRecoverPerSecond), and one who stands at a sign. Each from the standing tightest (a reading just finished);
// the reading is standing, map up, under a working lamp and in the dark (BEARINGS.darkRate), until the circle is at the
// standing tightest and until it is at a first-timer's MAP_READERS.firstTimer.readToMetres.
import type { Bearings } from '../src/contract/way.ts'
import type { Tick } from '../src/contract/ids.ts'
import { BEARINGS, MAP_READERS } from '../src/core/data/mapNight.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../src/core/data/scale.ts'
import { stepBearings, type BearingsTick } from '../src/core/breach/mapNight.ts'

const still = (tick: number, over: Partial<BearingsTick> = {}): BearingsTick => ({ tick: tick as Tick, up: false, metres: 0, turned: 0, running: false, struck: false, nearSign: false, ...over })
const TIGHT: Bearings = { circleMetres: BEARINGS.tightestStanding.circleMetres, fanDegrees: BEARINGS.tightestStanding.fanDegrees, grewAt: 0 as Tick }

function walked(metres: number): Bearings {
  let b = TIGHT
  const ticks = Math.round(metres / PLAYER.walk / TICK_SECONDS)
  for (let i = 0; i < ticks; i++) b = stepBearings(b, still(i, { metres: PLAYER.walk * TICK_SECONDS }), TICK_SECONDS)
  return b
}

function ran(seconds: number): { bearings: Bearings; metres: number } {
  let b = TIGHT
  let left: number = PLAYER.sprintSeconds
  let sprinting = true
  let metres = 0
  for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) {
    if (sprinting && left <= 0) sprinting = false
    if (!sprinting && left >= PLAYER.sprintSeconds) sprinting = true
    left = sprinting ? left - TICK_SECONDS : Math.min(PLAYER.sprintSeconds, left + PLAYER.sprintRecoverPerSecond * TICK_SECONDS)
    const step = (sprinting ? PLAYER.sprint : PLAYER.walk) * TICK_SECONDS
    metres += step
    b = stepBearings(b, still(i, { metres: step, running: sprinting }), TICK_SECONDS)
  }
  return { bearings: b, metres }
}

/** Seconds standing with the map up until the circle is at most `to` metres. */
function read(from: Bearings, to: number, lit: boolean, nearSign = false): number {
  let b = from
  for (let i = 0; i < 120 * TICK_HZ; i++) {
    if (b.circleMetres <= to + 1e-9) return i / TICK_HZ
    b = stepBearings(b, still(1000 + i, { up: true, lit, nearSign }), TICK_SECONDS)
  }
  return Infinity
}

const tight = BEARINGS.tightestStanding.circleMetres
const first = MAP_READERS.firstTimer.readToMetres
const run = ran(60)
const cases: [string, Bearings][] = [
  ['walked 100 m', walked(100)],
  [`ran from a pack 60 s (${Math.round(run.metres)} m)`, run.bearings],
]
console.log(`BEARINGS tightenSeconds ${BEARINGS.tightenSeconds} metresWalked ${BEARINGS.metresWalked} darkRate ${BEARINGS.darkRate} warningKnocks ${BEARINGS.warningKnocks}`)
console.log('case                               circle_m  to_3m_lit  to_3m_dark  to_15m_lit  to_15m_dark')
const row = (name: string, b: Bearings, sign = false): void => {
  const s = (x: number): string => x.toFixed(1).padStart(10)
  console.log(`${name.padEnd(34)} ${b.circleMetres.toFixed(1).padStart(8)} ${s(read(b, tight, true, sign))} ${s(read(b, tight, false, sign))} ${s(read(b, first, true, sign))} ${s(read(b, first, false, sign))}`)
}
for (const [name, b] of cases) row(name, b)
row('at a sign, from the loosest', { ...TIGHT, circleMetres: BEARINGS.loosest.circleMetres, fanDegrees: BEARINGS.loosest.fanDegrees }, true)
