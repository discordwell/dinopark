/**
 * Islands played by one who knows every rule and wants one thing only, days 1 to 24, beside the sensible player.
 *
 *   node tools/play/wise/isle.ts <ways, or all> [seeds=24] [first=201] [days=24]
 *
 * A line of JSON a game (table.ts makes the table). Each lands with the zoo that zoo.ts's `wise` leaves on that seed, or another way's.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
// --set=BOARD.paysM.0=14: other numbers for a run (tools/areas/numbers.ts).
import '../../areas/numbers.ts'
import { HEARTS, LETTERS, WISHES, kindOf as areaKind } from '../../../src/core/data/areas.ts'
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../../src/core/data/running.ts'
import { commander, type CommanderName } from '../../../src/core/control/commanders.ts'
import { playEscape } from '../../../src/core/control/escape.ts'
import { resultOf, type EscapeResult } from '../../../src/core/control/result.ts'
import { landIsle, type AreaAct } from '../../../src/core/areas/acts.ts'
import type { Breeds } from '../../../src/core/areas/breeders.ts'
import { dueOut } from '../../../src/core/areas/escapes.ts'
import { fieldOf } from '../../../src/core/areas/night.ts'
import { ratingOf, readIsle } from '../../../src/core/areas/reading.ts'
import { actOn, enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../../../src/core/areas/run.ts'
import { betterIsle, servedOn } from '../../../src/core/areas/servedOn.ts'
import { areaOf, firstOf, type Happened, type Isle, type ZooLeft } from '../../../src/core/areas/state.ts'
import { leftOf, zooLeft } from '../../../src/core/areas/zoo.ts'
import { DAY_TICKS, ofDay } from '../../../src/core/running/clock.ts'
import { cashOf } from '../../../src/core/running/state.ts'
import { nextArea, nextClick, type Habits, type IslePlayer } from './islePlayer.ts'
import { playWay, WAYS } from './zoo.ts'

export interface IsleWay extends Habits { /** The zoo he lands with, where it is no way's of zoo.ts. */ readonly left?: ZooLeft; readonly player?: IslePlayer; readonly breeds?: Breeds; readonly desk?: CommanderName; readonly zoo?: string; /** $M more or fewer at the landing. */ readonly purse?: number; /** $M in hand there, whatever the zoo brought, and so many of its animals at the most. */ readonly lands?: { readonly cashM: number; readonly animals: number }; /** He stops the clock to build: his clicks cost him no time. */ readonly still?: boolean; /** His keepers go under the ground, and once a month he goes over what stands for it, as core/areas/play.ts has it. */ readonly tunnels?: boolean }
/** Every other way is the sensible player's but for one thing (his two rides and a coaster changed little: `wise`). */
const WISE: IsleWay = {}
export const ISLE_WAYS: Readonly<Record<string, IsleWay>> = {
  sensible: {},
  zookeeper: { player: 'zookeeper' },
  hasty: { player: 'hasty' },
  wise: { rides: 2, coasters: 1 },
  ridesFirst: { rides: 5, coasters: 3, ridesFirst: true },
  bedsFirst: { ...WISE, beds: 'first' },
  noBeds: { ...WISE, beds: 'never' },
  oneArea: { ...WISE, areas: 'never' },
  lateAreas: { ...WISE, areas: 'late' },
  noLoan: { ...WISE, loan: 'never' },
  allLoan: { ...WISE, loan: 'all' },
  noWishes: { ...WISE, wishes: false },
  oneKind: { ...WISE, kinds: ['gallimimus'] },
  buysNone: { ...WISE, buys: false },
  fenceHunters: { ...WISE, fence: 'hunters' },
  fenceAll: { ...WISE, fence: 'all' },
  noStations: { ...WISE, stations: 'never' },
  stations: { ...WISE, stations: 'each' },
  secure: { ...WISE, stations: 'each', fence: 'all' },
  deskIdle: { ...WISE, desk: 'idle' },
  deskIdleBare: { ...WISE, desk: 'idle', stations: 'never' },
  deskIdleSecure: { ...WISE, desk: 'idle', stations: 'each', fence: 'all' },
  breedsGoal: { ...WISE, breeds: 'goal' },
  breedsAny: { ...WISE, breeds: 'random' },
  zooNothing: { ...WISE, zoo: 'nothing' },
  zooOneKind: { ...WISE, zoo: 'oneGallimimus' },
  zooAsk: { ...WISE, zoo: 'onlyAsk' },
  zooAtOnce: { ...WISE, zoo: 'atOnce' },
  zooStays: { ...WISE, zoo: 'stays12' },
  serves: { orders: true },
  servesBreeds: { orders: true, breeds: 'goal' },
  firstStables: { order: ['stables', 'aviary', 'hatchery', 'safari'] },
  firstCliffs: { order: ['aviary', 'stables', 'hatchery', 'safari'] },
  firstHatchery: { order: ['hatchery', 'stables', 'aviary', 'safari'] },
  firstRange: { order: ['safari', 'stables', 'aviary', 'hatchery'] },
  rich2: { purse: 230 },
  // As the zoo's fresh player of 2026-12-25 came (day-3), and as somebody comes who takes the first place that fits.
  rich: { rides: 1, coasters: 1, zoo: 'rich', lands: { cashM: 123, animals: 10 }, still: true },
  firstTimer: { player: 'hasty', zoo: 'follower', desk: 'first-timer' },
  // A good hand as day-6 landed (2026-12-27): ten animals and 180M. `calm` does no more in a day than a person does; `saver` has set his heart on the town from his eleventh day on.
  calm: { rides: 1, coasters: 1, zoo: 'rich', lands: { cashM: 180, animals: 10 }, still: true, aDay: 9 },
  saver: { rides: 1, coasters: 1, zoo: 'rich', lands: { cashM: 180, animals: 10 }, still: true, saves: 10 },
  poorer: { ...WISE, purse: -30 },
  richer: { ...WISE, purse: 100 },
}

const zoos = new Map<string, ZooLeft>()
function zooOf(seed: number, way: string): ZooLeft {
  const key = `${seed}:${way}`, known = zoos.get(key)
  if (known) return known
  // The zoos are kept on disk between runs: each takes as long as some days of the island.
  const dir = process.env.WI_ZOOS, file = `${dir}/${seed}-${way}.v8`
  if (dir && existsSync(file)) { const z = deserialize(readFileSync(file)) as ZooLeft; zoos.set(key, z); return z }
  const { run } = playWay(seed, way, WAYS[way]!), z = run.move?.moved ? leftOf(run) : zooLeft(run.park, cashOf(run), run.met)
  zoos.set(key, z)
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(z)); renameSync(`${file}.${process.pid}`, file) }
  return z
}

const kindOf = (a: AreaAct): string => (a.do === 'site' ? (a.action.type === 'building' ? a.action.kind : a.action.type) : a.do)

export function playWise(seed: number, name: string, w: IsleWay, days: number, seen?: (r: IsleRun) => void) {
  const zoo = w.left ?? zooOf(seed, w.zoo ?? 'wise'), left = w.lands ? { ...zoo, crates: zoo.crates.slice(0, w.lands.animals) } : zoo, landed = landIsle(seed, { ...left, cashM: Math.max(-20, left.cashM + (w.purse ?? 0)) }), r = startIsle(w.lands ? { ...landed, cashM: w.lands.cashM } : landed), desk = w.desk ?? 'good', S = RUN_CLOCK.ticksASecond
  const n: Record<string, number> = {}, spent: Record<string, number> = {}, happened: (Happened & { tick: number })[] = [], escapes: EscapeResult[] = [], rows: { day: number; cash: number; loan: number; guests: number; wanted: number; rooms: number; net: number; pens: number; areas: number; held: string; clicks: number; idle: number; safe: number }[] = []
  const bought: Record<string, number> = {}
  let served = -1, guards = 0, told = 0, free = 0, clicks = 0, idle = 0, asks = 0, ripe = 0, longest = 0, since = 0
  const choices = ['egg', 'young', 'send', 'sellCrate', 'want', 'ask', 'breed', 'pair', 'write', 'nudge', 'loan']
  // --still: he stops the clock for what a person stops it for, his eggs and his letters (zoo-5: "I stopped the clock for every building bout"), so that they cost him money and no time.
  const still = process.argv.includes('--still') ? [...choices, 'swap', 'nursery', 'crate'] : []
  while (r.tick < days * DAY_TICKS) {
    if (r.tick >= free && r.tick % S === 0) {
      const over = w.tunnels === true && r.isle.day !== served
      if (over) served = r.isle.day
      const wants = (over ? betterIsle(r.isle) : null) ?? nextClick(r.isle, w.player ?? 'sensible', w.breeds ?? 'none', w), a = wants && w.tunnels === true ? servedOn(r.isle, wants) : wants, out = a && actOn(r, a)
      if (a && out?.ok) {
        const k = kindOf(a); n[k] = (n[k] ?? 0) + 1; spent[k] = (spent[k] ?? 0) + out.priceM; clicks++; longest = Math.max(longest, r.tick - since); since = r.tick
        if (a.do === 'zone') bought[areaKind(r.isle.areas.at(-1)!.id)] ??= r.isle.day + 1
      }
      // Nothing he would do, though the money for it is there.
      asks++
      if (!a && r.isle.cashM > 30) idle++
      free = r.tick + (!a ? 10 : w.still || still.includes(a.do) ? 1 : choices.includes(a.do) ? 4 : 10) * S
    }
    tickIsle(r)
    if (!r.escape) {
      const due = dueOut(r)
      if (due) enterIsle(r, { tick: r.tick, kind: 'out', ...due })
    }
    if (r.escape && !isleRuns(r)) {
      const result = resultOf(playEscape(fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case, commander(desk)))
      escapes.push(result); enterIsle(r, { tick: r.tick, kind: 'result', result })
    }
    for (const h of r.events.slice(Math.max(0, r.events.length - (r.told - told)))) happened.push(h)
    told = r.told
    if (ripe === 0 && r.isle.big) ripe = r.isle.big.on
    seen?.(r)
    if (ofDay(r.tick) === 0) {
      const read = readIsle(r.isle), last = r.isle.nights.at(-1), mid = r.isle.areas.map(ratingOf).sort((x, y) => x - y)
      guards += read.areas.reduce((n, a) => n + a.guardsM, 0)
      rows.push({ day: r.isle.day, cash: Math.round(r.isle.cashM), loan: r.isle.loanM, guests: Math.round(r.isle.guests), wanted: Math.round(read.wanted), rooms: read.rooms, net: Math.round(((last?.inM ?? 0) - (last?.outM ?? 0)) * 10) / 10, pens: r.isle.areas.reduce((m, a) => m + a.site.pens.length, 0), areas: r.isle.areas.length, held: read.heldBy, clicks, idle: Math.round((100 * idle) / Math.max(1, asks)), safe: mid[mid.length >> 1]! })
      clicks = 0; idle = 0; asks = 0
    }
  }
  const isle: Isle = r.isle, animalsM = isle.areas.reduce((m, a) => m + a.site.pens.reduce((x, p) => x + FB_SPECIES[p.species].priceM, 0), 0)
  const letters = LETTERS.map((l) => { const h = happened.find((x) => x.kind === 'letter' && x.id === l.id && x.how !== 'missed'); return h ? Math.floor(h.tick / DAY_TICKS) + 1 : 0 })
  const wishes = happened.filter((h) => h.kind === 'wish'), taken = isle.nights.reduce((m, x) => m + x.inM, 0), paid = isle.nights.reduce((m, x) => m + x.outM, 0)
  // The dawn from which he wants for nothing: every letter met, every area his, and more money than he spends.
  const hearts = HEARTS.every((h) => firstOf(isle, h)), at = (d: number) => rows.find((x) => x.day === d)
  const done = letters.every((d) => d > 0) ? Math.max(...letters) : 0
  const from = rows.find((x, i) => rows.slice(i).every((y) => y.idle >= 60))?.day ?? 0
  return {
    way: name, seed, letters, met: letters.filter((d) => d > 0).length, lettersDone: done, wishes: wishes.length, wishesOf: Object.values(WISHES).flat().length, hearts: hearts ? Math.max(...HEARTS.map((h) => bought[h] ?? 0)) : 0, areas: isle.areas.length, next: nextArea(isle)?.priceM ?? 0, bought,
    cash: isle.cashM - isle.loanM, worth: isle.cashM - isle.loanM + animalsM, animals: isle.areas.reduce((m, a) => m + a.site.pens.length, 0), guests: isle.guests, taken, paid, ripe, idleFrom: from,
    g3: at(3)?.guests ?? 0, g6: at(6)?.guests ?? 0, g12: at(12)?.guests ?? 0, g18: at(18)?.guests ?? 0, c6: at(6)?.cash ?? 0, c12: at(12)?.cash ?? 0, c18: at(18)?.cash ?? 0, net6: at(6)?.net ?? 0, net12: at(12)?.net ?? 0, net24: at(24)?.net ?? 0,
    clicks: Object.values(n).reduce((x, y) => x + y, 0), n, spent, escapes: escapes.length, hurt: escapes.reduce((m, e) => m + e.killed, 0), bill: escapes.reduce((m, e) => m + e.billM, 0), lost: isle.lost?.length ?? 0, longest: longest / S,
    orders: isle.bred.filled, guards, guardShare: (100 * guards) / taken, clutches: isle.bred.clutches, breeds: isle.bred.breeds.length, landed: Math.round(left.cashM), rows,
  }
}

if (process.argv[1]?.endsWith('wise/isle.ts')) {
  const [, , who = 'wise', seeds = '24', first = '201', days = '24'] = process.argv, names = who === 'all' ? Object.keys(ISLE_WAYS) : who.split(',')
  for (const name of names) for (let s = Number(first); s < Number(first) + Number(seeds); s++) console.log(JSON.stringify(playWise(s, name, ISLE_WAYS[name]!, Number(days))))
}
