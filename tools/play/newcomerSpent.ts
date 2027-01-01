/**
 * What a newcomer's night went on (newcomer.ts), from what lies in its folder: no page, no player, some seconds.
 *
 *   node tools/play/newcomerSpent.ts DIR ...            each night: a line a zone (to the way down, in the room till the wires are out, out to the gate, deaths), the shares of the time, each death with what he had, and how long he had no live round
 *   node tools/play/newcomerSpent.ts --account DIR OUT.md  his account word for word: every note with its second and its place on the way, and what each helper wrote for the next
 *   node tools/play/newcomerSpent.ts --doors DIR [LEG]    of each zone, or the one LEG begins with (`2:`): every way down to its room, when it was before his eyes till he went down by one, and from how near
 *
 * A zone's time begins as its leg does, the landing's with his first step after the first scene. `down`: the first picture in which he is below by one of the hall's own ways. What is before his eyes: within 40 degrees of where he looks at the
 * end of a move, nothing between; the three small pictures of a move are not asked, so he may have seen more.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { gunRounds } from '../../src/core/breach/ownHands.ts'
import { waysDown } from '../../src/core/breach/waysDown.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, forward, scale, add, sub, dot } from '../../src/core/geom/vec2.ts'
import { clear, yourEye } from '../../src/core/ground/sight.ts'
import { LEAST, linesOf, pad } from './newcomerHelper.ts'

export interface Row {
  readonly n: number; readonly helper: number; readonly second: number; readonly took: number; readonly leg: string; readonly over: boolean
  readonly truth: { readonly x?: number; readonly z?: number; readonly yaw?: number; readonly below?: unknown; readonly jeep?: unknown; readonly reloads?: number; readonly hits?: number; readonly opening?: string; readonly armed?: boolean; readonly wires?: boolean }
  readonly heard: readonly [number, string, number, boolean | undefined, number | null][]
}
const zipped = <T>(file: string): T => JSON.parse(gunzipSync(readFileSync(file)).toString()) as T
/** His night at picture N. */
export const nightAt = (dir: string, n: number): BreachState | undefined => { const f = join(dir, 'nights', `${pad(n)}.json.gz`); return existsSync(f) ? zipped<{ breach: BreachState }>(f).breach : undefined }

export interface Leg { readonly leg: string; readonly k: number; readonly rows: readonly Row[]; readonly from: number; readonly to: number; readonly road: boolean }
/** His night leg by leg: each from the end of the one before. */
export function legsOf(dir: string): readonly Leg[] {
  const out: { leg: string; rows: Row[] }[] = []
  for (const r of linesOf<Row>(dir)) { if (r.over) continue; if (out.at(-1)?.leg !== r.leg) out.push({ leg: r.leg, rows: [] }); out.at(-1)!.rows.push(r) }
  return out.map(({ leg, rows }, i) => ({ leg, k: i + 1, rows, from: i === 0 ? 0 : out[i - 1]!.rows.at(-1)!.second, to: rows.at(-1)!.second, road: leg.includes('road to') }))
}

/** What he had in his guns and his coat. */
function had(b: BreachState | undefined): string {
  if (b === undefined) return 'no kept night'
  const g = gunRounds(b)
  return `${b.armed ? '' : 'no gun yet, '}revolver ${g.revolver}${g.rifle === null ? '' : `, rifle ${g.rifle}`}, loose ${b.hands?.loose ?? 0}, ${b.hands?.roll ? 'a dressing' : 'no dressing'}, ${b.hurt === undefined ? 'whole' : `hurt for ${Math.round((b.tick - b.hurt.at) / TICK_HZ)} s`}`
}
const WARNS = /^(animal\.(tell|near|coming|charge|roar|growl|bark|bounds|call|snarl)|pack\.|headline)/

function spent(dir: string): void {
  const who = basename(dir), legs = legsOf(dir), sum = { scene: 0, down: 0, room: 0, out: 0, road: 0 }
  console.log(`\n${who}: ${legs.at(-1)?.rows.at(-1)?.n} pictures, ${legs.at(-1)?.rows.at(-1)?.helper} helpers, ${Math.round(legs.at(-1)?.to ?? 0)} s`)
  for (const l of legs) {
    const died = l.rows.filter((r, i) => i > 0 && (r.truth.reloads ?? 0) > (l.rows[i - 1]!.truth.reloads ?? 0)).length, s = (x: number): string => `${Math.round(x)} s`
    if (l.road) { sum.road += l.to - l.from; console.log(`  ${l.leg} | s${Math.round(l.from)} to s${Math.round(l.to)} | ${s(l.to - l.from)} | deaths ${died}${l.rows.some((r) => r.truth.jeep != null) ? ' | jeep' : ' | on foot'}`); continue }
    const scene = l.k === 1 ? l.rows.find((r) => r.truth.opening == null)?.second ?? l.to : l.from, down = l.rows.find((r) => r.truth.below != null)?.second, out = l.rows.find((r) => r.truth.wires === true)?.second
    sum.scene += scene - l.from
    sum.down += (down ?? l.to) - scene
    if (down !== undefined) { sum.room += (out ?? l.to) - down; if (out !== undefined) sum.out += l.to - out }
    console.log(`  ${l.leg} | s${Math.round(scene)} to s${Math.round(l.to)} | ${down === undefined ? `not found in ${s(l.to - scene)}` : `way down ${s(down - scene)} (s${Math.round(down)}) | wires ${out === undefined ? 'not' : `${s(out - down)} (s${Math.round(out)}) | then to the gate ${s(l.to - out)}`}`} | deaths ${died}`)
  }
  const all = Object.values(sum).reduce((a, b) => a + b, 0)
  console.log(`  shares of ${Math.round(all)} s: ${Object.entries(sum).map(([k, v]) => `${k} ${Math.round(v)} s (${((100 * v) / all).toFixed(1)} %)`).join(', ')}`)
  const rows = legs.flatMap((l) => l.rows)
  let dry = 0, hurt = 0, bare = 0
  for (const r of rows) {
    const b = nightAt(dir, r.n)
    if (b === undefined || !b.armed) continue
    const g = gunRounds(b), none = g.revolver + (g.rifle ?? 0) === 0
    if (none) dry += r.took
    if (b.hurt !== undefined) { hurt += r.took; if (none && b.hands?.roll !== true) bare += r.took }
  }
  console.log(`  armed and no live round in either gun: ${Math.round(dry)} s; hurt: ${Math.round(hurt)} s; hurt with neither a live round nor a dressing: ${Math.round(bare)} s`)
  for (const [i, r] of rows.entries()) {
    const was = rows[i - 1]
    if (was === undefined || (r.truth.reloads ?? 0) <= (was.truth.reloads ?? 0)) continue
    const before = rows.slice(Math.max(0, i - 6), i + 1), heard = before.flatMap((x) => x.heard.filter(([, k, gain]) => WARNS.test(k) && gain >= LEAST).map(([t, k, , , m]) => [t, `${k.split(':')[0]}${m === null ? '' : ` ${m} m`}`] as const)), last = r.heard.at(-1)?.[0] ?? 0
    console.log(`  DEATH at picture ${r.n}, s${Math.round(r.second)}, ${r.leg}, (${was.truth.x}, ${was.truth.z}): the picture before he had ${had(nightAt(dir, was.n))}; heard before: ${heard.slice(-8).map(([t, k]) => `${k} (${((last - t) / 1000).toFixed(0)} s)`).join(', ') || 'nothing that warns'}`)
  }
}

/** Every way down of his zones, and when it was before his eyes before he went down. */
function doors(dir: string, want: string | undefined): void {
  for (const l of legsOf(dir)) {
    if (l.road || (want !== undefined && !l.leg.startsWith(want))) continue
    const { level } = zipped<BreachAct>(join(dir, 'legs', `${l.k}.json.gz`)), till = l.rows.find((r) => r.truth.below != null)?.n ?? Infinity
    console.log(`\n${basename(dir)} ${l.leg}: ${till === Infinity ? 'never down' : `down at picture ${till}`}`)
    const nights = l.rows.filter((r) => r.n < till && r.truth.x !== undefined).map((r) => ({ r, b: nightAt(dir, r.n) })).filter((x) => x.b !== undefined)
    for (const d of waysDown(level)) {
      const at = { ...add(d.at, scale(d.out, 0.4)), y: d.floor + 1.2 }, seen = nights.flatMap(({ r, b }) => {
        const p = b!.player, m = distance(p.at, d.at)
        if (m > 60 || b!.map?.raisedSeconds || p.jeep !== undefined) return []
        const to = sub(at, p.at), cos = dot(scale(to, 1 / Math.max(0.01, Math.hypot(to.x, to.z))), forward(p.yaw)), facing = dot(sub(p.at, d.at), d.out) > 0
        return facing && cos > Math.cos((40 * Math.PI) / 180) && clear(level, yourEye(level, p), at) ? [{ r, m }] : []
      })
      const by = [...seen].sort((a, b) => a.m - b.m)[0]
      const close = nights.map(({ r, b }) => ({ r, m: distance(b!.player.at, d.at) })).sort((a, b) => a.m - b.m)[0]
      console.log(`  ${d.is}${d.pen === undefined ? '' : ` of pen ${d.pen}`} at ${d.at.x.toFixed(0)}, ${d.at.z.toFixed(0)}: ${seen.length === 0 ? 'never before his eyes' : `before his eyes in ${seen.length} pictures, first s${Math.round(seen[0]!.r.second)} (picture ${seen[0]!.r.n}) from ${seen[0]!.m.toFixed(0)} m, nearest ${by!.m.toFixed(0)} m at s${Math.round(by!.r.second)} (picture ${by!.r.n})`}; he was nearest to it at ${close?.m.toFixed(0)} m (picture ${close?.r.n})`)
    }
  }
}

/** All he said, in the order he said it. */
function account(dir: string, out: string): void {
  const rows = linesOf<Row>(dir), legAt = (n: number): string => rows.findLast((r) => r.n <= n)?.leg ?? '', text: string[] = [`# ${basename(dir)}, word for word`, '', 'What he wrote into his notebook, with the number of the picture and the second of the night, and after each helper what that one wrote for the next. Nothing is left out or mended.']
  const notes = [...readFileSync(join(dir, 'notes.md'), 'utf8').matchAll(/\[helper (\d+), picture (\d+), second (\d+)\] (.*?)(?=\n\n\[helper|\n*$(?![\s\S]))/gs)].map(([, helper, n, second, words]) => ({ helper: Number(helper), n: Number(n), second: Number(second), words: words!.trim() }))
  let leg = ''
  for (let h = 1; h <= (rows.at(-1)?.helper ?? 0); h++) {
    text.push('', `## Helper ${h}`)
    for (const x of notes.filter((y) => y.helper === h)) {
      if (legAt(x.n) !== leg) text.push('', `### ${(leg = legAt(x.n))}`)
      text.push('', `**s${x.second}, picture ${x.n}.** ${x.words}`)
    }
    const said = join(dir, `said-${h}.md`)
    if (existsSync(said)) text.push('', `**What helper ${h} wrote for the next:**`, '', ...readFileSync(said, 'utf8').trim().split('\n').map((l) => (l === '' ? '>' : `> ${l}`)))
  }
  writeFileSync(out, `${text.join('\n')}\n`)
  console.log(`${out}: ${notes.length} notes of ${rows.at(-1)?.helper} helpers`)
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  if (process.argv.includes('--doors')) doors(resolve(args[0]!), args[1])
  else if (process.argv.includes('--account')) account(resolve(args[0]!), resolve(args[1]!))
  else for (const d of args) spent(resolve(d))
}
