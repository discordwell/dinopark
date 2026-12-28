/**
 * Lays the verdicts of the pass over the words (2026-12-28) on the code: every line that is a string of its own gets its new wording, through the syntax tree. For that pass only; deleted when it is done.
 *
 *   node tools/words/apply.ts FOLDER                 what it would do, counted
 *   node tools/words/apply.ts FOLDER --show [RE]     each line it would change, old and new (RE: the file)
 *   node tools/words/apply.ts FOLDER --write [RE]    does it, tests that ask for a line word for word with it
 *   node tools/words/apply.ts FOLDER --left OUT      what is left for a hand, a list for each builder, into OUT
 *
 * FOLDER holds all.json (the lines as they were at WAS) and final/*.jsonl (a verdict for each).
 * Left alone: a line whose gaps hold something else now, one that goes, one with mark-up in its middle, one that the code asks for by its text, and whatever is put together with one of those.
 */
import { execFileSync } from 'node:child_process'
import { globSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { linesOf, wordsOf } from '../dayWords.ts'
import { type Line, linesIn, regexesIn, written } from './strings.ts'

const WAS = '2dff797d8'
const [folder, mode = '', arg] = process.argv.slice(2)
if (!folder) throw new Error('which folder?')
const root = join(import.meta.dirname, '../..'), read = (f: string): string => readFileSync(join(root, f), 'utf8')

interface Row { readonly id: string; readonly file: string; readonly line: number; readonly key: string; readonly text: string }
interface Verdict { readonly id: string; readonly action: 'cut' | 'reword' | 'handbook' | 'pointer' | 'dead' | 'keep'; readonly text?: string; readonly slots?: unknown; readonly shown?: string; readonly note?: string; readonly wrong?: boolean; readonly handbook_text?: string }
const rows = JSON.parse(readFileSync(join(folder, 'all.json'), 'utf8')) as Row[]
const verdicts = new Map(readdirSync(join(folder, 'final')).filter((f) => f.endsWith('.jsonl')).flatMap((f) => readFileSync(join(folder, 'final', f), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Verdict)).map((v) => [v.id, v]))

/** Not touched whatever the pass says: the owner's own lines, the captions nobody but a tool reads, and Lease, his word. */
const HIS = /^(OWNER_LINES|MOVE_LINES|HEARD_IT_GO|WISH_SAYS)\b/
const KEPT = (r: Row): boolean => HIS.test(r.key) || r.file.endsWith('/heardWords.ts') || /\blease\b/i.test(r.text)

const sources = new Map<string, string>(), lines = new Map<string, readonly Line[]>()
const load = (f: string): readonly Line[] => { if (!lines.has(f)) { sources.set(f, read(f)); lines.set(f, linesIn(sources.get(f)!)) } return lines.get(f)! }
const groupBy = <T, K>(xs: Iterable<T>, by: (x: T) => K): Map<K, T[]> => { const m = new Map<K, T[]>(); for (const x of xs) { const k = by(x), g = m.get(k); if (g) g.push(x); else m.set(k, [x]) } return m }
const files = globSync('src/**/*.ts', { cwd: root }).filter((f) => !/\.(test|d)\.ts$/.test(f)).sort()

// Which line of today is which of the pass: by what it stands under and its text, then by its text in that file, then by its text in any.
const at = new Map<string, { readonly file: string; readonly line: Line }>(), idOf = new Map<Line, string>(), unclear: Row[] = []
const same = (a: Verdict, b: Verdict): boolean => a.action === b.action && a.text === b.text && JSON.stringify(a.slots) === JSON.stringify(b.slots)
function match(set: readonly Row[], today: readonly { file: string; line: Line }[], nameRow: (r: Row) => string, nameLine: (l: Line) => string): void {
  const olds = groupBy(set.filter((r) => !at.has(r.id)), nameRow), now = groupBy(today.filter((t) => !idOf.has(t.line)), (t) => nameLine(t.line))
  for (const [k, os] of olds) {
    const ns = now.get(k)
    if (!ns) continue
    const v = verdicts.get(os[0]!.id)!
    if (os.length !== ns.length && !os.every((o) => same(verdicts.get(o.id)!, v))) { unclear.push(...os); continue }
    ns.forEach((n, i) => { const id = (os[i] ?? os.at(-1)!).id; if (!at.has(id)) at.set(id, n); idOf.set(n.line, id) })
  }
}
const byFile = groupBy(rows, (r) => r.file)
for (const [f, set] of byFile) {
  if (!files.includes(f)) continue
  const today = load(f).map((line) => ({ file: f, line }))
  match(set, today, (r) => `${r.key}|${r.text}`, (l) => `${l.key}|${l.text}`)
  match(set, today, (r) => r.text, (l) => l.text)
}
const everywhere = files.flatMap((f) => load(f).map((line) => ({ file: f, line })))
match(rows.filter((r) => wordsOf(r.text) > 2), everywhere, (r) => r.text, (l) => l.text)

// What becomes of each.
const gapsIn = (t: string): number => t.split('{}').length - 1
/** What stands right at each gap and belongs to the number in it: "${}M", "{}%". */
const units = (t: string): string => t.split('{}').map((p, i, all) => `${i > 0 ? (/^[MK%]/.exec(p)?.[0] ?? '') : ''}|${i < all.length - 1 && p.endsWith('$') ? '$' : ''}`).join()
const why = new Map<string, string>(), change = new Map<string, string>()
for (const r of rows) {
  const v = verdicts.get(r.id)!, here = at.get(r.id)
  if (v.action === 'keep' || v.action === 'dead' || KEPT(r)) continue
  if (!here) { why.set(r.id, unclear.includes(r) ? 'stands more than once' : 'moved on'); continue }
  const l = here.line
  if (v.action !== 'reword') why.set(r.id, v.action)
  else if (v.slots !== undefined || gapsIn(v.text!) !== gapsIn(r.text)) why.set(r.id, 'other gaps')
  else if (!l.runs) why.set(r.id, 'mark-up in it')
  else if (l.asked) why.set(r.id, 'asked for by its text')
  else if (units(v.text!) !== units(r.text)) why.set(r.id, 'other units')
  else change.set(r.id, v.text!)
}
// One that is put together with another goes with it or not at all.
const inGap = groupBy([...idOf].filter(([l]) => l.within), ([l]) => l.within!)
for (let again = true; again;) {
  again = false
  const heldPlus = new Map<string, string>()
  for (const id of why.keys()) { const h = at.get(id); if (h && h.line.plus !== null) heldPlus.set(`${h.file}|${h.line.plus}`, id) }
  for (const [id] of change) {
    const { file, line } = at.get(id)!, over = line.within && idOf.get(line.within), plus = line.plus !== null ? heldPlus.get(`${file}|${line.plus}`) : undefined
    const under = inGap.get(line)?.find(([, other]) => why.has(other))?.[1]
    const held = over !== undefined && over !== null && why.has(over) ? over : plus ?? under
    if (held) { change.delete(id); why.set(id, `with ${held}`); again = true }
  }
}

interface Edit { readonly from: number; readonly to: number; readonly text: string }
const edits = new Map<string, Edit[]>()
const put = (file: string, l: Line, text: string): void => {
  // A space at an edge of the new line that stands in the code already is not written twice.
  const src = sources.get(file)!, first = l.runs![0]!.from, last = l.runs!.at(-1)!.to
  const parts = (/\s/.test(src[first - 1]!) ? text.trimStart() : text).replace(/\s+$/, (s) => (/\s/.test(src[last]!) ? '' : s)).split('{}')
  if (!edits.has(file)) edits.set(file, [])
  l.runs!.forEach((run, i) => edits.get(file)!.push({ from: run.from, to: run.to, text: written(parts[i]!, l.quote) }))
}
const done: { file: string; line: Line; id: string; to: string }[] = []
for (const [l, id] of idOf) if (change.has(id)) { const file = at.get(id)!.file; if (l.runs) { put(file, l, change.get(id)!); done.push({ file, line: l, id, to: change.get(id)! }) } }

// The single words, which the pass's own tool holds: found in the code as it was then, by what they stood under, and today again by that.
const labels: string[] = [], word = (w: string): RegExp => new RegExp(`(?<![A-Za-z])${w.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')}(?![A-Za-z])`)
for (const m of execFileSync('node', [join(folder, 'final/tool.mjs'), 'labels'], { encoding: 'utf8' }).matchAll(/^(?:NOT THERE )?(\S+):(\d+) {2}(.*) -> (.*)$/gm)) {
  const file = `src/${m[1]}`, n = Number(m[2]), old = m[3]!, now = m[4]!, say = (what: string): void => { labels.push(`${what}\t${file}:${n}\t${old} -> ${now}`) }
  if (old === 'Lease') { say('stays, his word'); continue }
  if (now === '(goes)' || old.includes("'")) { say('by hand'); continue }
  const then = linesIn(execFileSync('git', ['show', `${WAS}:${file}`], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 })).filter((l) => l.line <= n && word(old).test(l.text)).at(-1)
  if (!then) { say('not found in the code of then'); continue }
  const all = load(file).filter((l) => l.key === then.key && word(old).test(l.text)), l = all.find((x) => x.text === then.text) ?? (all.length === 1 ? all[0] : undefined)
  if (!l?.runs) { say(l ? 'mark-up in it' : 'moved on'); continue }
  const id = idOf.get(l)
  if (id !== undefined && change.has(id)) { say(`is in ${id}`); continue }
  if (l.asked) { say('asked for by its text'); continue }
  const src = sources.get(file)!, run = l.runs.find((r) => word(old).test(src.slice(r.from, r.to)))
  if (!run) { say('not in one stretch'); continue }
  const text = src.slice(run.from, run.to), i = text.search(word(old))
  if (!edits.has(file)) edits.set(file, [])
  edits.get(file)!.push({ from: run.from + i, to: run.from + i + old.length, text: written(now, l.quote) })
  say(`done, line ${l.line}`)
}

// Tests and tools that ask for a line word for word.
const news = groupBy(done, (d) => d.line.text), changed = [...new Map(done.map((d) => [`${d.line.text}|${d.to}`, { id: d.id, old: d.line.text, to: d.to }])).values()], every = changed.map((d) => d.old).join('\n')
const stays = new Set([...lines.values()].flat().filter((l) => !(idOf.has(l) && change.has(idOf.get(l)!))).map((l) => l.text))
const quoting = [...globSync('src/**/*.test.ts', { cwd: root }), ...globSync(['tools/**/*.ts', 'test/**/*.ts'], { cwd: root }).filter((f) => !/^tools\/(words\/|dayWords)/.test(f)), ...files.filter((f) => /^src\/(testing|lookspage|lookpage)\//.test(f))].sort()
const literal = (t: string): string => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
const shapes = [...news].filter(([t]) => t.includes('{}') && wordsOf(t) - gapsIn(t) >= 2).map(([t, ds]) => ({ old: t, re: new RegExp(`^${t.split('{}').map(literal).join('(.+?)')}$`), to: new Set(ds.map((d) => d.to)) }))
const asks: string[] = []
let told = 0
for (const f of quoting) {
  for (const l of load(f)) {
    if (!l.runs || wordsOf(l.text) < 2) continue
    const whole = news.get(l.text), to = whole && new Set(whole.map((d) => d.to))
    if (to) {
      if (to.size === 1 && !stays.has(l.text)) { put(f, l, [...to][0]!); told++ } else asks.push(`${f}:${l.line}\t${l.text}\tcould be: ${[...to].join(' | ')}${stays.has(l.text) ? ' | as it is' : ''}`)
      continue
    }
    // What fills a gap is a name, a sum or a few of them, not half a sentence.
    const hits = l.gaps.length === 0 ? shapes.filter((s) => s.re.exec(l.text)?.slice(1).every((g) => wordsOf(g) <= 6 && !/^[a-z]+ [a-z]+ [a-z]+/.test(g))) : []
    if (hits.length === 1 && hits[0]!.to.size === 1) {
      const got = hits[0]!.re.exec(l.text)!.slice(1)
      let i = 0
      put(f, l, [...hits[0]!.to][0]!.replace(/\{\}/g, () => got[i++]!)); told++
    } else if (hits.length > 1) asks.push(`${f}:${l.line}\t${l.text}\tcould be: ${hits.map((h) => [...h.to].join(' | ')).join(' | ')}`)
    else if (wordsOf(l.text) - l.gaps.length >= 2 && every.includes(l.text)) { const of = changed.filter((d) => d.old.includes(l.text) && !d.to.includes(l.text)); if (of.length > 0) asks.push(`${f}:${l.line}\t${l.text}\tpart of: ${[...new Set(of.map((d) => `${d.id} ${d.to}`))].slice(0, 3).join(' | ')}`) }
  }
  for (const { re, line } of regexesIn(sources.get(f)!)) {
    if (!/[A-Za-z]{3}/.test(re.source)) continue
    const of = changed.filter((d) => re.test(d.old) && !re.test(d.to))
    if (of.length > 0) asks.push(`${f}:${line}\t${String(re)}\tasked for: ${[...new Set(of.map((d) => `${d.id} ${d.to}`))].slice(0, 3).join(' | ')}`)
  }
}

const only = new RegExp(mode === '--show' || mode === '--write' ? arg ?? '.' : '.')
if (mode === '--show') for (const d of done.filter((d) => only.test(d.file)).sort((a, b) => a.file.localeCompare(b.file) || a.line.line - b.line.line)) console.log(`${d.id} ${d.file.replace('src/', '')}:${d.line.line} ${d.line.key}\n   ${d.line.text}\n   ${d.to}${d.line.gaps.length ? `\n      ${d.line.gaps.join('  ;  ').slice(0, 200)}` : ''}`)
if (mode === '--write') for (const [file, es] of edits) {
  if (!only.test(file)) continue
  let src = sources.get(file)!, end = Infinity
  for (const e of es.sort((a, b) => b.from - a.from || b.to - a.to)) {
    if (e.to > end) throw new Error(`${file}: two changes on one place, ${e.text}`)
    src = src.slice(0, e.from) + e.text + src.slice(e.to); end = e.from
  }
  writeFileSync(join(root, file), src)
}

/** Whose file it is (the brief, "Who does what"). */
const whose = (f: string): 'P' | 'Q' | 'R' =>
  /^src\/core\/view\/(runWords|noWords|pageWords|landSays|fbWords|gardenWords|tunnelWords|towerSays|roomFor|furtherWords|cornerWords|coasterWords|lineWords|seatWords)\.ts|^src\/game\/(running|builder)\//.test(f) ? 'P'
    : /^src\/(game|core)\/areas\/|^src\/core\/view\/[^/]*(areas|breed|isle)/i.test(f) ? 'Q' : 'R'
if (mode === '--left') {
  mkdirSync(arg!, { recursive: true })
  const where = (r: Row): string => { const h = at.get(r.id); return h ? `${h.file}:${h.line.line}` : `${r.file} (then ${r.line})` }
  for (const p of ['P', 'Q', 'R'] as const) {
    const out: string[] = [`# What the lever left for ${p}: file:line, constant, why; old -> new; slots; note`, '']
    const left = rows.filter((r) => why.has(r.id) && whose(at.get(r.id)?.file ?? r.file) === p)
    for (const [f, set] of groupBy(left, (r) => at.get(r.id)?.file ?? r.file)) {
      out.push(`\n## ${f} (${set.length})`)
      for (const r of set.sort((a, b) => (at.get(a.id)?.line.line ?? a.line) - (at.get(b.id)?.line.line ?? b.line))) {
        const v = verdicts.get(r.id)!
        out.push(`- ${r.id} ${where(r).split(':').at(-1)} \`${r.key}\` **${why.get(r.id)}**: ${r.text}${v.text !== undefined ? ` -> **${v.text}**` : ''}${v.slots !== undefined ? `\n  - slots: ${typeof v.slots === 'string' ? v.slots : JSON.stringify(v.slots)}` : ''}${v.note ? `\n  - ${v.note}` : ''}${v.handbook_text ? `\n  - handbook: ${v.handbook_text}` : ''}`)
      }
    }
    const more = rows.filter((r) => change.has(r.id) && verdicts.get(r.id)!.wrong && whose(at.get(r.id)!.file) === p)
    out.push('\n# Done by the lever, but the old line said something untrue: see that the new one is true where it is shown')
    for (const r of more) out.push(`- ${r.id} ${where(r)}: ${r.text} -> **${verdicts.get(r.id)!.text}**\n  - ${verdicts.get(r.id)!.note ?? ''}`)
    out.push('\n# Lines that are new since the pass: judged by nobody')
    for (const f of files.filter((f) => byFile.has(f) && whose(f) === p)) for (const l of linesOf(f, sources.get(f)!)) if (!load(f).some((x) => x.line === l.line && x.text === l.text && idOf.has(x))) out.push(`- ${f}:${l.line} ${l.text}`)
    writeFileSync(join(arg!, `left-${p}.md`), `${out.join('\n')}\n`)
  }
  writeFileSync(join(arg!, 'left-tests.tsv'), `${asks.join('\n')}\n`)
  writeFileSync(join(arg!, 'labels.tsv'), `${labels.join('\n')}\n`)
}
const tally = (xs: Iterable<string>): Record<string, number> => { const n: Record<string, number> = {}; for (const x of xs) n[x] = (n[x] ?? 0) + 1; return n }
console.log(`${change.size} lines get their new words in ${new Set(done.map((d) => d.file)).size} files; ${told} places in tests and tools ask for the new ones, ${asks.length} are for a hand`)
console.log('left:', tally([...why.values()].map((w) => w.replace(/ [dn]\d+$/, ''))))
console.log('labels:', tally(labels.map((l) => l.split('\t')[0]!.replace(/,.*| in .*/, ''))))
