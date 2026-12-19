// Usage: node tools/core-morning.ts [--seeds 1-20] [--player follower] [--needs 3]
// R128 (3): the advisor's first needs on the morning after. Plays each seed to the Ice Age's cut, breaks
// every pen in the night (today's night opens nearly every pen), then asks the advisor for his need,
// makes the player's click (or runs the day when it has none) and asks again, until --needs needs are
// named or the bell. Prints each need, and whether a new animal was named while a pen was mending.
// FB_PATCH (JSON, table name to fields) patches any table, as in core-table.ts (ADVISOR.countsMending off
// is the advisor before R128 (3)).
import * as TABLES from '../src/core/data/frontBack.ts'
import { act } from '../src/core/frontback/actions.ts'
import { runDay } from '../src/core/frontback/day.ts'
import { reading } from '../src/core/frontback/hand.ts'
import { morningAfter } from '../src/core/frontback/morning.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import { PLAYER, advice, newMemo, type Need, type PlayerName } from '../src/core/frontback/players.ts'

const arg = (name: string, fallback: string): string => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] ?? fallback : fallback
}
for (const [name, patch] of Object.entries(JSON.parse(process.env.FB_PATCH ?? '{}') as Record<string, object>)) {
  Object.assign((TABLES as unknown as Record<string, object>)[name]!, patch)
}
const [lo, hi] = arg('seeds', '1-20').split('-').map(Number) as [number, number]
const player = arg('player', 'follower') as PlayerName
const wanted = Number(arg('needs', '3'))

const word = (park: FbPark, n: Need): string => {
  const pen = (id: number): string => {
    const r = reading(park).pens.find((p) => p.pen.id === id)
    return `${r?.pen.species ?? id}${r?.broken ? ' (broken)' : ''}`
  }
  switch (n.kind) {
    case 'section': return `section ${n.section}`
    case 'bowl': return `bowl ${pen(n.pen)}`
    case 'path': return `path ${pen(n.pen)}`
    case 'mend': return `mend ${pen(n.pen)}`
    case 'eye': return `eye ${pen(n.pen)}`
    case 'animal': return `animal ${n.species}`
    case 'no-room': return `no-room ${n.species}${n.sell !== null ? ` sell ${pen(n.sell)}` : ''}`
    case 'save': return `save ${n.species}`
    case 'open': return 'open'
    case 'tower': return `tower ${pen(n.pen)} ${n.tag} ${n.tier}`
    case 'land': return `land ${n.plot}`
  }
}

let animals = 0, mornings = 0
for (let seed = lo; seed <= hi; seed++) {
  const g = playGame(seed, player)
  const cut = g.park
  if (!cut.attack || cut.over) { console.log(`seed ${seed}: cut at the bell (no build after)`); continue }
  mornings++
  let park = morningAfter(cut, { ending: 'contain', broken: cut.pens.map((p) => p.id), fallen: [] })
  const memo = newMemo()
  const needs: string[] = []
  const bell = park.deadline
  let last = '', named = false
  for (let guard = 0; needs.length < wanted && guard < 60 && !park.over; guard++) {
    const a = advice(park)
    const mending = reading(park).pens.some((p) => p.broken && p.seen && p.kept)
    const w = word(park, a.need)
    if (last !== w) { needs.push(`d${park.day + 1} ${w}${a.project ? ' (+ next part)' : ''}`); last = w }
    if (a.need.kind === 'animal' && mending) named = true
    const click = PLAYER[player](park, memo)
    const out = click ? act(park, click) : null
    if (out?.ok) park = out.park
    else park = runDay(park).park
  }
  if (named) animals++
  console.log(`seed ${seed} (cut day ${cut.day + 1}, bell day ${bell}, ${cut.pens.length} pens): ${needs.join(' | ')}${named ? '  <- a new animal while a pen mends' : ''}`)
}
console.log(`${mornings} mornings; a new animal named while a pen was mending on ${animals}`)
