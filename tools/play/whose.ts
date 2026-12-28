/**
 * Whose the hunters of a night are (R427): what an island owns that hunts in pairs, by its pens and its ranges, and how many of them each leg of its night has about at once.
 *
 *   node tools/play/whose.ts <seed[-seed]> [days=18] [player=sensible]     scripted islands, a row of JSON a night
 *   node tools/play/whose.ts --kept FILE...                                games of players as the page keeps them (`SAVE{...}END`, or the browser's text); --first: their first leg alone
 *   node tools/play/whose.ts --play <sneak|driver|shoot> <seed> [days=18]  one night played by a scripted player: what it cost him and whom he met; --trace: where his are, every ten seconds; --before: by the rules before R431
 *   node tools/play/whose.ts --table FILE...                               the rows of either as a table
 *
 * `own`: [raptors, crested ones] of the whole island, those with a name and those of the ranges. `legs`: each leg's pairs, its animals, and how many more those are than he owns.
 * `nobody`: how many of those are none of his, and `open`: the places nobody is at as the leg is laid (R431). `can`: how many of his can walk at all, fences down.
 * `met`: the pairs that came to know of him or were within thirty metres of him in the open, by kind. `by`: leg by leg, and `meets` how often one was: gone from him for a minute and there again it is another meeting.
 * `wrong`: where one of them was in two places, or there again after it fell, or farther on than it can have come (`sameOnes`); `went` and `came`: how often one set off for a place ahead, and came over from the last leg.
 * `gap`: the longest he was without one of them about him, minutes, and `gapAll` without the large one either; `rings` and `rung`: how often one alone went round him, and came from there; `twos`: how often two that were
 * alone found each other; `learnt`: how often one had him that had had him before.
 * ISLES: the folder the islands are kept in.
 */
import { readFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { HIS_HUNTERS } from '../../src/core/data/journey.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { couldGo } from '../../src/core/breach/animals/again.ts'
import { whoIs } from '../../src/core/breach/animals/spawn.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { cutJourney, layingOf, onToLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isleOf, playNight } from './ways.ts'

const KINDS = ['velociraptor', 'dilophosaurus'] as const
interface Leg { readonly leg: string; readonly pairs: number; readonly heads: number; readonly kinds: readonly number[]; readonly over: number; readonly nobody: number; readonly open: number; readonly who: readonly string[] }
interface Row { readonly isle: string; readonly day: number; readonly can: number; readonly named: readonly number[]; readonly range: readonly number[]; readonly legs: readonly Leg[] }
interface Played { readonly way: string; readonly seed: number; readonly ended: string | null; readonly minutes: number; readonly hurts: number; readonly again: number; readonly fired: number; readonly found: number; readonly down: number; readonly met: number; readonly kinds: readonly number[]; readonly by: readonly Leg1[]; readonly wrong: readonly string[]; readonly went: number; readonly came: number; readonly gap: number; readonly gapAll: number; readonly rings: number; readonly rung: number; readonly twos: number; readonly learnt: number; readonly greets: number; readonly widows: number; readonly widowsLeft: number; /** Who hurt him, and on which leg. */ readonly hurtBy: readonly string[]; /** What became of each time one came for him: `rings|lies|plain, one|two`: [times, bit him, fell, lost him]; and of those shot, what they were about: `fell`. */ readonly hunts: Readonly<Record<string, readonly number[]>>; readonly fell: Readonly<Record<string, number>> }
interface Leg1 { readonly leg: string; readonly minutes: number; readonly hurts: number; readonly again: number; readonly meets: number }
const TRACE = process.argv.includes('--trace')
// By the rules before R431.
if (process.argv.includes('--before')) (HIS_HUNTERS as { again: boolean }).again = false
/** So long out of it, a pair that is about him again has come again. */
const AGAIN_TICKS = 60 * TICK_HZ

/** A player's game as the page keeps it: its island, or why there is none in it. */
export function keptIsle(file: string): Isle | string {
  const t = readFileSync(file, 'utf8'), from = t.indexOf('{'), to = t.lastIndexOf('}')
  if (from < 0) return 'no save in it'
  const all = JSON.parse(t.slice(from, to + 1)) as Record<string, string>, text = all['dinopark.game'] ?? Object.entries(all).find(([k]) => /^dinopark\.game/.test(k))?.[1]
  if (text === undefined) return 'no game in it'
  const { stands } = JSON.parse(text) as { readonly stands: { readonly at: string; readonly isle?: string } }
  return stands.isle === undefined ? `it stands at ${stands.at}` : (openIsle(stands.isle)?.run.isle ?? 'its island does not open')
}

/** The first leg of an island's night, as the page has it after the opening. */
export function firstLeg(isle: Isle): BreachAct | null {
  const cut = cutJourney(isle)
  return cut === null ? null : { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
}

function row(name: string, isle: Isle, first = false): Row {
  const named = KINDS.map((k) => isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => p.species === k).length, 0) + (isle.lost ?? []).filter((l) => l.animal.species === k).length)
  const range = KINDS.map((k) => isle.areas.reduce((n, a) => n + a.ranges.reduce((m, r) => m + (r.pack?.kind === k ? r.pack.n : 0), 0), 0)), own = [...named, ...range].reduce((a, b) => a + b, 0)
  const legs: Leg[] = []
  for (let act = firstLeg(isle); act !== null; ) {
    const { leg } = act.journey!, packs = act.level.packs.filter((p) => p.species !== 'compy'), heads = packs.reduce((n, p) => n + p.count, 0)
    legs.push({ leg: leg.kind === 'area' ? leg.area : 'road', pairs: packs.length, heads, kinds: KINDS.map((k) => packs.reduce((n, p) => n + (p.species === k ? p.count : 0), 0)), over: Math.max(0, heads - own), nobody: packs.reduce((n, p) => n + (p.who ?? []).filter((h) => h === null).length, 0), open: (act.level.prowl as { readonly open?: readonly unknown[] } | undefined)?.open?.length ?? 0, who: packs.map((p) => `${p.species.slice(0, 1)}:${(p.who ?? []).map((h) => (h === null ? '?' : h.name ?? `${h.area}${h.home}`)).join('+')}:${act!.level.prowl?.rounds.find((r) => r.pack === p.id)?.habit ?? '-'}${act!.level.prowl?.rounds.find((r) => r.pack === p.id)?.pen === undefined ? '' : ':pen'}`) })
    act = first || (leg.kind === 'road' && leg.road.to.includes('town')) ? null : onToLeg(isle, act, 1)
  }
  const can = isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => KINDS.includes(p.species as never) && p.fence !== 'moat').length + a.ranges.reduce((m, r) => m + (KINDS.includes(r.pack?.kind as never) ? r.pack!.n : 0), 0), 0)
  return { isle: name, day: isle.day, can, named, range, legs }
}

/** Follows who is who through a night, tick by tick: each in one place, there no sooner than it can be, and never again once it fell. */
export function sameOnes(): { readonly see: (act: BreachAct, begunAgain: boolean) => void; readonly wrong: string[]; went: number; came: number } {
  interface Last { readonly at: { readonly x: number; readonly z: number }; readonly tick: number; readonly dead: boolean; readonly about: number }
  let leg = '', night = 0, offset = 0, was = new Map<string, Last>(), on = new Map<number, number | undefined>()
  const fell = new Set<string>(), wrong: string[] = [], out = { see, wrong, went: 0, came: 0 }
  const say = (what: string): void => { if (wrong.length < 40) wrong.push(what) }
  function see({ level, breach: b, journey }: BreachAct, begunAgain: boolean): void {
    const now = `${journey!.seen.length}${journey!.leg.kind}`, fresh = now !== leg
    if (fresh) { offset = night + 1 - (b.tick as number); leg = now; on = new Map() }
    night = offset + (b.tick as number)
    // After the last sensor they are all gone from there (R377), and he knows it.
    if (b.tide !== undefined || journey!.through !== undefined) return
    if (begunAgain) { was = new Map(); on = new Map(); fell.clear() }
    const here = new Map<string, Last>(), heads = new Map((journey!.hunters?.heads ?? []).map((h) => [`${h.area}${h.home}`, h.n]))
    for (const a of b.actors) {
      const h = whoIs(level, a)
      if (h === null) say(`${now}: nobody he knows`)
      if (h == null) continue
      const key = `${h.area}${h.home}`, dead = a.mode === 'dead', many = heads.has(key)
      if (many) continue
      if (a.gone !== undefined) continue
      if (here.has(key)) say(`${now} ${b.tick}: ${h.name} is in two places`)
      if (!dead && fell.has(key)) say(`${now} ${b.tick}: ${h.name} is there again and had fallen`)
      if (dead) fell.add(key)
      const last = was.get(key), metres = last === undefined || fresh ? 0 : Math.hypot(a.at.x - last.at.x, a.at.z - last.at.z), first = last === undefined || !legsOf.has(`${now}:${key}`)
      if (last !== undefined && !first && !last.dead && b.tide === undefined && /* R123: with the man who stepped in, it stands on his far side. */ a.busy === undefined && metres > 8 && metres > (9 * (night - last.about)) / TICK_HZ) say(`${now} ${b.tick}: ${h.name} went ${metres.toFixed(1)} m in ${night - last.tick} ticks, last by him ${((night - last.about) / TICK_HZ).toFixed(0)} s ago; ${a.mode} ${a.prowl?.does ?? ''}, he ${b.player.jeep ? 'in the jeep' : b.rooms?.ride ? 'on the trolley' : b.player.underground !== null ? 'below' : 'above'}, ${distance(a.at, b.player.at).toFixed(0)} m off`)
      if (first) {
        legsOf.add(`${now}:${key}`)
        const from = level.road?.ends[0]!.at ?? level.way!.town.gate.at, in_ = Math.hypot(a.at.x - from.x, a.at.z - from.z), had = last === undefined ? Infinity : (night - last.about) / TICK_HZ
        if (last !== undefined) out.came++
        if (last !== undefined && had < in_ / 12) say(`${now} ${b.tick}: ${h.name} is ${in_.toFixed(0)} m on after ${had.toFixed(0)} s`)
        if ((b.tick as number) > 30 && distance(a.at, b.player.at) < 46 && b.player.underground === null) say(`${now} ${b.tick}: ${h.name} comes ${distance(a.at, b.player.at).toFixed(0)} m from him`)
      }
      const near = b.player.underground === null && distance(a.at, b.player.at) < 40
      here.set(key, { at: a.at, tick: night, dead, about: near ? night : last?.about ?? -1e9 })
    }
    for (const [k, l] of was) if (!here.has(k)) here.set(k, l)
    was = here
    for (const m of b.prowl ?? []) { if (m.on !== undefined && on.get(m.pack as number) !== (m.on as number)) out.went++; on.set(m.pack as number, m.on as number | undefined) }
  }
  const legsOf = new Set<string>()
  return out
}

function play(way: string, seed: number, days: number): Played {
  const met = new Map<string, number>(), near = new Map<string, number>(), meets = new Map<number, number>()
  const past = new Map<number, string[]>()
  const same = sameOnes(), n = { gap: 0, gapAll: 0, rings: 0, rung: 0, twos: 0, learnt: 0, greets: 0, widows: 0, widowsLeft: 0 }, last = { pack: 0, any: 0 }
  const hurtBy: string[] = [], hunts: Record<string, [number, number, number, number]> = {}, fell: Record<string, number> = {}, comes = new Map<number, { readonly how: string; bit: boolean; fell: boolean }>()
  let was: BreachAct['breach'] | null = null
  const watch = (act: BreachAct, events: readonly { readonly kind: string }[], tick: number): void => {
    const { breach: b, journey } = act
    same.see(act, events.some((e) => e.kind === 'reloaded'))
    const on = journey!.seen.length + (journey!.leg.kind === 'road' ? 0.5 : 0), open = b.player.underground === null && b.player.inside === null
    if (!meets.has(on)) meets.set(on, 0)
    if (was !== null && was.prowl?.length === b.prowl?.length) b.prowl?.forEach((m, k) => {
      const w = was!.prowl![k]!, ringing = (x: typeof m): boolean => x.knows === 'ending' && x.ends!.how === 'rings'
      if (w.pack !== m.pack) return
      const live = (x: BreachAct['breach']): number => x.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead').length, less = live(was!) - live(b)
      if (less > 0 && b.actors.some((a) => a.pack === m.pack && a.mode === 'dead')) { const how = `${ringing(w) ? 'rings' : w.knows}${live(was!) > 1 ? ' two' : ' one'}`; fell[how] = (fell[how] ?? 0) + less; if (TRACE) { const d = was!.actors.find((x) => x.pack === m.pack && x.mode !== 'dead')!; console.error(`FELL ${on} ${Math.round((b.tick as number) / TICK_HZ)} s: ${whoIs(act.level, d)?.name ?? d.kind} ${how}, ${distance(d.at, b.player.at).toFixed(0)} m, ${d.prowl?.does ?? d.mode} ${Math.round(((b.tick as number) - (w.since as number)) / TICK_HZ)} s; before: ${(past.get(m.pack as number) ?? []).slice(-6).join(' > ')}; ${JSON.stringify({ guards: w.guards, visits: w.visits?.casts ?? w.visits?.passes, had: w.had, pen: act.level.prowl?.rounds.find((r) => r.pack === m.pack)?.pen })}`) } }
      if (w.knows !== m.knows || w.ends?.how !== m.ends?.how) past.set(m.pack as number, [...(past.get(m.pack as number) ?? []), `${m.knows}${m.ends ? `:${m.ends.how}` : ''}@${Math.round((b.tick as number) / TICK_HZ)}`])
      if (m.knows === 'coming' && w.knows !== 'coming') comes.set(m.pack as number, { how: `${ringing(w) ? 'rings' : m.leads !== undefined ? 'lies' : 'plain'} ${live(b) > 1 ? 'two' : 'one'}`, bit: false, fell: false })
      const c = comes.get(m.pack as number)
      if (c !== undefined) {
        if (less > 0) c.fell = true
        if ((events as readonly { readonly kind: string; readonly by?: unknown }[]).some((e) => (e.kind === 'hurt' || e.kind === 'guardSaves') && typeof e.by === 'number' && b.actors[e.by]?.pack === m.pack)) c.bit = true
        if (m.knows !== 'coming' || live(b) === 0) { const row = (hunts[c.how] ??= [0, 0, 0, 0]); row[0]++; if (c.bit) row[1]++; if (c.fell) row[2]++; if (!c.bit && !c.fell) row[3]++; comes.delete(m.pack as number) }
      }
      if (ringing(m) && !ringing(w)) n.rings++
      if (m.ends?.how === 'greets' && w.ends?.how !== 'greets') n.greets++
      if (ringing(w) && m.knows === 'coming') n.rung++
      if (m.knows === 'coming' && w.knows !== 'coming' && (m.had ?? 0) > 0) n.learnt++
    })
    if (was !== null && was.actors.length === b.actors.length) b.actors.forEach((a, k) => { if (a.own !== undefined && was!.actors[k]!.own === undefined) n.twos++ })
    was = b
    if (tick % TICK_HZ === 0) {
      const lost = (b.prowl ?? []).flatMap((m) => { const all = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead'), pen = act.level.prowl?.rounds.find((r) => r.pack === m.pack)?.pen; return all.length === 1 && pen === undefined && (act.level.packs.find((q) => q.id === m.pack)?.count ?? 0) > 1 ? [{ kind: all[0]!.kind, left: (m.knows === 'unaware' || m.knows === 'givingUp') && (b.tick as number) - ((m.about ?? 0) as number) >= 20 * TICK_HZ }] : [] })
      const two = (of: typeof lost): boolean => of.some((x, i) => of.slice(i + 1).some((y) => y.kind === x.kind))
      if (two(lost)) n.widows++
      if (two(lost.filter((x) => x.left))) n.widowsLeft++
    }
    for (const e of events as readonly { readonly kind: string; readonly by?: unknown }[]) if (e.kind === 'hurt' || e.kind === 'guardSaves') {
      const a = typeof e.by === 'number' ? b.actors[e.by] : undefined, m = b.prowl?.find((x) => x.pack === a?.pack)
      hurtBy.push(`${on} ${e.kind === 'hurt' ? '' : 'man '}${a === undefined ? String(e.by) : a.pack === null ? `large ${a.kind}` : `${whoIs(act.level, a)?.name ?? a.kind}${m?.had ? ` had ${m.had}` : ''}${b.actors.filter((x) => x.pack === a.pack && x.mode !== 'dead').length === 1 ? ' alone' : ' of two'}`}`)
    }
    if (b.player.underground === null && act.level.bigOne !== undefined && distance(b.headline.at, b.player.at) < 45) last.any = tick
    n.gap = Math.max(n.gap, tick - last.pack)
    n.gapAll = Math.max(n.gapAll, tick - last.any)
    if (TRACE && tick % (10 * TICK_HZ) === 0 && act.level.prowl?.open !== undefined) {
      const could = couldGo(act.level, b), s = (t: number | undefined): string => (t === undefined ? '-' : `${Math.round(((b.tick as number) - t) / TICK_HZ)}`)
      console.error(`${on} ${Math.round((b.tick as number) / TICK_HZ)} s at ${Math.round(b.player.at.x)},${Math.round(b.player.at.z)}${open ? '' : ' below'}, ${act.level.prowl.open.length} open: ${b.prowl!.flatMap((m) => { const a = b.actors.find((x) => x.pack === m.pack && x.mode !== 'dead'), h = a && whoIs(act.level, a), now = could.left.find((l) => l.m.pack === m.pack)?.now; return a ? [`${h?.name ?? m.pack} ${m.knows}${m.visits ? '>' : ''}${m.on === undefined ? '' : `@${m.on}`} ${Math.round(distance(a.at, b.player.at))} m, about ${s(m.about as number | undefined)}${now === undefined ? '' : ` left(${Math.round(now)})`}`] : [] }).join('; ')} | ${could.goes.slice(0, 3).map((g) => `${g.m.pack}->${g.round.pack} ${Math.round(g.cost)}`).join(' ')}`)
    }
    for (const m of b.prowl ?? []) {
      const key = `${on}:${m.pack}`, pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
      if (pair.length === 0 || (m.knows === 'unaware' && !(open && pair.some((a) => distance(a.at, b.player.at) < 30)))) continue
      if (!met.has(key)) met.set(key, KINDS.indexOf(pair[0]!.kind as (typeof KINDS)[number]))
      if (tick - (near.get(key) ?? -Infinity) > AGAIN_TICKS) meets.set(on, meets.get(on)! + 1)
      near.set(key, tick)
      last.pack = last.any = tick
    }
  }
  const r = playNight(seed, days, way as Parameters<typeof playNight>[2], 120, TRACE ? (text) => console.error(text) : () => {}, undefined, undefined, undefined, watch) as unknown as Omit<Played, 'met' | 'kinds' | 'down'> & { readonly downAll: number; readonly legs: readonly Omit<Leg1, 'meets'>[] }
  return { way, seed, ended: r.ended, minutes: r.minutes, hurts: r.hurts, again: r.again, fired: r.fired, found: r.found, down: r.downAll, met: met.size, kinds: KINDS.map((_, i) => [...met.values()].filter((k) => k === i).length), by: r.legs.map(({ leg, minutes, hurts, again }, i) => ({ leg, minutes, hurts, again, meets: [...meets.values()][i] ?? 0 })), wrong: same.wrong, went: same.went, came: same.came, hurtBy, hunts, fell, ...n, gap: Math.round((n.gap / TICK_HZ / 60) * 10) / 10, gapAll: Math.round((n.gapAll / TICK_HZ / 60) * 10) / 10 }
}

function table(rows: readonly (Row | Played)[]): void {
  const laid = rows.filter((r): r is Row => 'isle' in r), played = rows.filter((r): r is Played => 'way' in r)
  for (const r of laid) console.log(`${r.isle.padEnd(28)} day ${String(r.day).padStart(2)}  can ${String(r.can).padStart(3)}  named ${r.named.join('+')}  range ${r.range.join('+')}  ${r.legs.map((l) => `${l.leg.slice(0, 5)} ${l.pairs}p ${l.heads}${l.over ? ` OVER ${l.over}` : ''}${l.nobody ? ` NOBODY ${l.nobody}` : ''}${l.open ? ` (${l.open} open)` : ''}`).join(' | ')}`)
  const legs = laid.flatMap((r) => r.legs), over = legs.filter((l) => l.over > 0), all = (f: (l: Leg) => number): number => legs.reduce((n, l) => n + f(l), 0)
  if (laid.length > 0) console.log(`${laid.length} nights, ${legs.length} legs: more about at once than he owns on ${over.length} (areas ${over.filter((l) => l.leg !== 'road').length} of ${legs.filter((l) => l.leg !== 'road').length}); ${all((l) => l.over)} of ${all((l) => l.heads)} animals; nobody he knows: ${all((l) => l.nobody)}`)
  for (const way of [...new Set(played.map((r) => r.way))]) {
    const of = played.filter((r) => r.way === way), mean = (f: (r: Played) => number): string => (of.reduce((s, r) => s + f(r), 0) / of.length).toFixed(2)
    console.log(`${way}, ${of.length} nights: hurts ${mean((r) => r.hurts)}, begins again ${mean((r) => r.again)}, shots ${mean((r) => r.fired)}, rounds found ${mean((r) => r.found)}, down ${mean((r) => r.down)}, minutes ${mean((r) => r.minutes)}, pairs met ${mean((r) => r.met)} (raptors ${mean((r) => r.kinds[0]!)}, crested ${mean((r) => r.kinds[1]!)}), not to the town ${of.filter((r) => r.ended !== 'town').map((r) => `${r.seed} ${r.ended}`).join(', ') || 'none'}; sets off for a place ahead ${mean((r) => r.went)}, comes over ${mean((r) => r.came)}; goes round him ${mean((r) => r.rings)}, comes from there ${mean((r) => r.rung)}, two find each other ${mean((r) => r.twos)}, had him before ${mean((r) => r.learnt)}; longest without them ${mean((r) => r.gap)} min (most ${Math.max(...of.map((r) => r.gap))}), without the large one either ${mean((r) => r.gapAll)} (most ${Math.max(...of.map((r) => r.gapAll))})`)
    for (const r of of) for (const w of r.wrong) console.log(`  WRONG, island ${r.seed}: ${w}`)
    for (const leg of [...new Set(of.flatMap((r) => r.by.map((l) => l.leg)))]) { const on = of.flatMap((r) => r.by.filter((l) => l.leg === leg)), each = (f: (l: Leg1) => number): string => (on.reduce((s, l) => s + f(l), 0) / on.length).toFixed(2); console.log(`  ${leg.padEnd(9)} ${String(on.length).padStart(3)}: meetings ${each((l) => l.meets)}, hurts ${each((l) => l.hurts)}, begins again ${each((l) => l.again)}, minutes ${each((l) => l.minutes)}`) }
  }
}

if (import.meta.main) {
  const flags = process.argv.slice(2).filter((a) => a.startsWith('--')), args = process.argv.slice(2).filter((a) => !a.startsWith('--')), has = (f: string): boolean => flags.includes(f)
  if (has('--table')) table(args.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row | Played)))
  else if (has('--kept')) for (const f of args) { const isle = keptIsle(f); console.log(typeof isle === 'string' ? `${f}: ${isle}` : JSON.stringify(row(f.split('/').slice(-3).filter((p) => p !== 'kept').join('/'), isle, has('--first')))) }
  else if (has('--play')) console.log(JSON.stringify(play(args[0]!, Number(args[1]), Number(args[2] ?? 18))))
  else {
    const [from, to] = args[0]!.split('-').map(Number), days = Number(args[1] ?? 18)
    for (let seed = from!; seed <= (to ?? from!); seed++) console.log(JSON.stringify(row(`${seed}`, isleOf(seed, days))))
  }
}
