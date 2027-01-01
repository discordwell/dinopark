/**
 * What a run of pageNight.ts came to, for a report: its nights as a table in Markdown, its faults by kind, how memory went from zone to zone, and a sheet of some of its pictures.
 *
 *   node tools/play/pageNightTable.ts DIR [DIR ...] [--sheet=OUT.jpg] [--pictures=24]
 *
 * DIR is what `--out` was; a night that lies in several is taken from the last of them. The pictures are those of `--shots`, one of each zone it has seen, from as many nights as there are (ImageMagick's montage).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Row } from './pageNight.ts'

const args = process.argv.slice(2), dirs = args.filter((a) => !a.startsWith('--')), flag = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const rows = new Map<string, { readonly row: Row; readonly at: string }>()
for (const dir of dirs) for (const d of readdirSync(dir)) { const file = join(dir, d, 'row.json'); if (existsSync(file)) { const row = JSON.parse(readFileSync(file, 'utf8')) as Row; rows.set(row.night, { row, at: join(dir, d) }) } }
const all = [...rows.values()].map(({ row }) => row).sort((a, b) => a.night.localeCompare(b.night, 'en', { numeric: true })), mean = (of: readonly number[]): number => of.reduce((s, v) => s + v, 0) / Math.max(1, of.length)
const range = (of: readonly number[]): string => (of.length === 0 ? '-' : `${Math.round(Math.min(...of))} to ${Math.round(Math.max(...of))}`)

console.log('| Night | Ends | Minutes of it | Zones and roads | Terminals | Maps | Deaths | Reloads | Longest step, ms | Heap, MB | Textures | Minutes here | Faults |')
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for (const r of all) console.log(`| ${r.night} | ${r.ended.replace(/\(.*$/s, '').replace(/;.*$/s, '').trim()} | ${r.minutes} | ${r.legs.length} | ${r.terminals} | ${r.maps} | ${r.deaths} | ${r.reloads} | ${r.longest} | ${range(r.legs.map((l) => l.heap))} | ${range(r.legs.map((l) => l.card.textures))} | ${(r.wall / 60).toFixed(1)} | ${r.faults.length || ''} |`)

const ends = new Map<string, number>()
for (const r of all) { const k = r.ended.startsWith('he finds no way') ? 'he finds no way on' : r.ended.replace(/,.*$/s, ''); ends.set(k, (ends.get(k) ?? 0) + 1) }
console.log(`\n${all.length} nights: ${[...ends].map(([k, n]) => `${n} ${k}`).join(', ')}. ${all.reduce((s, r) => s + r.legs.length, 0)} zones and roads, ${Math.round(all.reduce((s, r) => s + r.minutes, 0) / 60)} hours of night in ${(all.reduce((s, r) => s + r.wall, 0) / 3600).toFixed(1)} hours of the machine, ${mean(all.map((r) => r.wall / 60)).toFixed(1)} minutes a night; ${all.reduce((s, r) => s + r.terminals, 0)} terminals, ${all.reduce((s, r) => s + r.deaths, 0)} deaths, ${all.reduce((s, r) => s + r.reloads, 0)} reloads, ${all.reduce((s, r) => s + r.pictures, 0)} pictures looked at.`)

const faults = new Map<string, string[]>()
for (const r of all) for (const f of r.faults) { const k = f.what.replace(/\d+(\.\d+)?/g, '#').slice(0, 110); faults.set(k, [...(faults.get(k) ?? []), `${r.night} s ${f.second} ${f.leg}`]) }
console.log(faults.size === 0 ? '\nNo fault.' : `\n${[...faults].map(([k, at]) => `- ${at.length} times: ${k}\n  ${at.slice(0, 4).join('; ')}`).join('\n')}`)
const stood = all.flatMap((r) => r.stood.map((s) => `${r.night} ${s}`))
if (stood.length > 0) console.log(`\n${stood.length} steps of more than a second that were not so again.`)

// By how many zones and roads he has behind him: what grows does so here.
console.log('\n| Zone or road | Nights | Heap, MB | Textures | Buffers | Programs |\n|---|---|---|---|---|---|')
for (let n = 0; n < Math.max(0, ...all.map((r) => r.legs.length)); n++) {
  const at = all.flatMap((r) => r.legs[n] ?? []), m = (of: (l: Row['legs'][number]) => number): string => mean(at.map(of)).toFixed(0)
  if (at.length > 0) console.log(`| ${n + 1} | ${at.length} | ${m((l) => l.heap)} | ${m((l) => l.card.textures)} | ${m((l) => l.card.buffers)} | ${m((l) => l.card.programs)} |`)
}

const out = flag('sheet', '')
if (out !== '') {
  const many = Number(flag('pictures', '24')), kinds = new Map<string, string[]>()
  for (const { at, row } of rows.values()) for (const f of readdirSync(at).filter((x) => /^\d{5}-.*\.jpg$/.test(x))) {
    const kind = f.replace(/\.jpg$/, '').replace(/^\d+-/, '').replace(/-to-.*$/, '').replace(/^\d+-/, '').replace(/\d.*$/, '');
    // By the address there is no morning: the page begins anew.
    if (kind === 'the-day' && !row.night.endsWith(':break')) continue
    kinds.set(kind, [...(kinds.get(kind) ?? []), `${row.night}=${join(at, f)}`])
  }
  // Of each kind of zone in turn, and each from another night.
  const chosen: (readonly [label: string, file: string])[] = [], all_ = [...kinds]
  for (let k = 0; chosen.length < many && k < many; k++) { const [kind, of] = all_[k % all_.length]!, [night, file] = of[(k * 13 + 5) % of.length]!.split('='); chosen.push([`${kind}, ${night}`, file!]) }
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '13', ...chosen.flatMap(([label, file]) => ['-label', label, file]), '-tile', '4x', '-geometry', '400x+5+5', '-quality', '82', out])
  console.log(made.status === 0 ? `\n${out}` : String(made.stderr))
}
