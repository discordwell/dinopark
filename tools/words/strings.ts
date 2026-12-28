/**
 * Every string of a file as pieces that can be written over: where each stretch of text between two gaps stands in the source. The words are cut out as tools/dayWords.ts cuts them
 * (a block of mark-up is a line by itself, its tags gone, `{}` for a gap), so a line of a list made there is found here by its text.
 * For the pass over the words only (tools/words/apply.ts); goes with it.
 */
import { parseAst } from 'vite'

/** Text between two gaps (or tags): from where to where in the source, as a person reads it. */
export interface Run { readonly from: number; readonly to: number }
export interface Line {
  readonly text: string
  /** The constants it stands under, as dayWords.ts has them. */
  readonly key: string
  readonly line: number
  readonly quote: '\'' | '"' | '`'
  /** One for each stretch between the gaps, one more than there are gaps; null where a tag or an entity stands in the middle of the line. */
  readonly runs: readonly Run[] | null
  /** What stands in each gap, as written. */
  readonly gaps: readonly string[]
  /** The line in whose gap this one stands. */
  readonly within: Line | null
  /** Pieces put together with a plus. */
  readonly plus: number | null
  /** The code asks whether something is this text. */
  readonly asked: boolean
}

type Node = { readonly type: string; readonly start: number; readonly end: number } & Readonly<Record<string, unknown>>
const isNode = (n: unknown): n is Node => typeof n === 'object' && n !== null && typeof (n as { type?: unknown }).type === 'string'
const nameOf = (n: unknown): string | undefined => { const k = n as { name?: unknown; value?: unknown } | null; return typeof k?.name === 'string' ? k.name : typeof k?.value === 'string' ? k.value : undefined }

/** A sign as it is read, and where it stands; or a gap. */
interface Sign { readonly c: string; readonly from: number; readonly to: number; readonly gap?: number }

function signsOf(source: string, from: number, to: number): Sign[] {
  const out: Sign[] = []
  for (let i = from; i < to;) {
    if (source[i] !== '\\') { out.push({ c: source[i]!, from: i, to: i + 1 }); i++; continue }
    const m = /^\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/.exec(source.slice(i, i + 12))!
    const hex = m[1] ?? m[2] ?? m[3], c = hex !== undefined ? String.fromCodePoint(parseInt(hex, 16)) : ({ n: '\n', t: '\t', r: '\r', '\n': '' } as Record<string, string>)[m[4]!] ?? m[4]!
    // Two halves of one sign count as one: nothing here is cut inside it.
    out.push({ c, from: i, to: i + m[0].length }); i += m[0].length
  }
  return out
}

const BLOCK = /<\/?(?:div|p|h\d|small|button|br|td|tr|li|summary)\b[^>]*>/g

/** The lines of one string: its blocks, with where the text of each stands. `gapAt`: where the source of each gap begins (the `$` of `${`) and ends. */
function blocksOf(signs: readonly Sign[], gapAt: readonly Run[]): { readonly text: string; readonly runs: readonly Run[] | null; readonly gaps: readonly number[] }[] {
  // As one text, a gap as `{}`, with the sign each letter of it belongs to.
  let s = ''
  const of: Sign[] = []
  for (const x of signs) { const c = x.gap !== undefined ? '{}' : x.c; for (let i = 0; i < c.length; i++) of.push(x); s += c }
  const cuts: [number, number][] = []
  let last = 0
  for (const m of s.matchAll(BLOCK)) { cuts.push([last, m.index]); last = m.index + m[0].length }
  cuts.push([last, s.length])
  return cuts.map(([a, b]) => {
    const piece = s.slice(a, b), skip = new Array<boolean>(piece.length).fill(false)
    for (const m of piece.matchAll(/<[^>]*>/g)) skip.fill(true, m.index, m.index + m[0].length)
    for (const m of piece.replace(/<[^>]*>/g, (t) => ' '.repeat(t.length)).matchAll(/&[a-z]+;/g)) skip.fill(true, m.index, m.index + m[0].length)
    const text = piece.split('').map((c, i) => (skip[i] ? ' ' : c)).join('').replace(/\s+/g, ' ').trim()
    const seen = piece.split('').map((c, i) => !skip[i] && /\S/.test(c)), first = seen.indexOf(true), end = seen.lastIndexOf(true)
    if (first < 0) return { text, runs: null, gaps: [] }
    const gaps: number[] = [], runs: Run[] = []
    let whole = true, from = of[a + first]!.gap !== undefined ? gapAt[of[a + first]!.gap!]!.from : of[a + first]!.from
    for (let i = first; i <= end; i++) {
      if (skip[i]) { whole = false; continue }
      const x = of[a + i]!
      if (x.gap === undefined || gaps.at(-1) === x.gap) continue
      gaps.push(x.gap); runs.push({ from, to: gapAt[x.gap]!.from }); from = gapAt[x.gap]!.to
    }
    const z = of[a + end]!
    runs.push({ from, to: z.gap !== undefined ? gapAt[z.gap]!.to : z.to })
    return { text, runs: whole ? runs : null, gaps }
  }).filter((b) => b.text !== '')
}

export function linesIn(source: string): Line[] {
  const out: Line[] = [], starts = [0]
  for (let i = source.indexOf('\n'); i >= 0; i = source.indexOf('\n', i + 1)) starts.push(i + 1)
  const lineAt = (at: number): number => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m]! <= at) a = m; else b = m - 1 } return a + 1 }
  let sums = 0
  const see = (n: unknown, path: readonly string[], within: Line | null, plus: number | null, asked: boolean): void => {
    if (Array.isArray(n)) { for (const x of n) see(x, path, within, plus, asked); return }
    if (!isNode(n)) return
    if (/^TS|^Import|^ExportAll$/.test(n.type) && !/^TS(As|Satisfies|NonNull)/.test(n.type)) return
    if (n.type === 'Property') { see(n.value, [...path, nameOf(n.key) ?? '?'], within, plus, false); return }
    const under = (n.type === 'VariableDeclarator' || n.type === 'FunctionDeclaration') && nameOf(n.id) !== undefined ? [...path, nameOf(n.id)!] : path
    const key = under.slice(-3).join('.')
    const take = (signs: readonly Sign[], gapAt: readonly Run[], quote: Line['quote']): { readonly line: Line; readonly gaps: readonly number[] }[] =>
      blocksOf(signs, gapAt).map((b) => ({ line: { text: b.text, key, line: lineAt(n.start), quote, runs: b.runs, gaps: b.gaps.map((g) => source.slice(gapAt[g]!.from + 2, gapAt[g]!.to - 1)), within, plus, asked }, gaps: b.gaps }))
    if (n.type === 'Literal' && typeof n.value === 'string') { out.push(...take(signsOf(source, n.start + 1, n.end - 1), [], source[n.start] as Line['quote']).map((t) => t.line)); return }
    if (n.type === 'TemplateLiteral') {
      const quasis = n.quasis as readonly Node[], inner = n.expressions as readonly Node[]
      // From the end of one text to the beginning of the next: `${ ... }` with everything in it. Where the parser counts the marks to the text, they are taken off.
      const bounds = quasis.map((q) => {
        const raw = (q.value as { raw: string }).raw, from = q.end - q.start === raw.length ? q.start : q.start + 1
        if (source.slice(from, from + raw.length) !== raw) throw new Error(`a text is not where it should be, line ${lineAt(q.start)}`)
        return { from, to: from + raw.length }
      })
      const gapAt = inner.map((_, i) => ({ from: bounds[i]!.to, to: bounds[i + 1]!.from }))
      const signs = bounds.flatMap((b, i) => [...signsOf(source, b.from, b.to), ...(i < inner.length ? [{ c: '', from: gapAt[i]!.from, to: gapAt[i]!.to, gap: i }] : [])])
      const taken = take(signs, gapAt, '`')
      out.push(...taken.map((t) => t.line))
      inner.forEach((e, i) => see(e, under, taken.find((t) => t.gaps.includes(i))?.line ?? null, null, false))
      return
    }
    if (n.type === 'BinaryExpression' && n.operator === '+') { const g = plus ?? ++sums; see(n.left, under, within, g, false); see(n.right, under, within, g, false); return }
    // What a test is called is no line of the game.
    if (n.type === 'CallExpression' && /^(it|test|describe)$/.test(nameOf(n.callee) ?? '')) { see((n.arguments as readonly unknown[]).slice(1), under, within, null, false); return }
    const asks = (n.type === 'BinaryExpression' && /^[!=]==?$/.test(String(n.operator))) || n.type === 'SwitchCase'
    if (n.type === 'SwitchCase') { see(n.test, under, within, null, true); see(n.consequent, under, within, null, false); return }
    if (n.type === 'CallExpression' && /^(includes|startsWith|endsWith|indexOf|replace|replaceAll|split|has|get|test|match)$/.test(nameOf((n.callee as { property?: unknown }).property) ?? '')) { see(n.callee, under, within, plus, false); see(n.arguments, under, within, null, true); return }
    for (const [k, v] of Object.entries(n)) if (k !== 'type' && k !== 'start' && k !== 'end') see(v, under, within, n.type === 'ConditionalExpression' || n.type === 'ParenthesizedExpression' || n.type === 'LogicalExpression' ? plus : null, asks)
  }
  see(parseAst(source, { lang: 'ts' }).body, [], null, null, false)
  return out
}

/** The patterns of a file, and their lines. */
export function regexesIn(source: string): { readonly re: RegExp; readonly line: number }[] {
  const out: { re: RegExp; line: number }[] = []
  const see = (n: unknown): void => {
    if (Array.isArray(n)) { n.forEach(see); return }
    if (!isNode(n)) return
    const r = n.regex as { pattern: string; flags: string } | undefined
    if (n.type === 'Literal' && r) { out.push({ re: new RegExp(r.pattern, r.flags.replace(/[gy]/g, '')), line: source.slice(0, n.start).split('\n').length }); return }
    for (const [k, v] of Object.entries(n)) if (k !== 'type' && k !== 'start' && k !== 'end') see(v)
  }
  see(parseAst(source, { lang: 'ts' }).body)
  return out
}

/** Text as it is written inside quotes of that kind. */
export const written = (text: string, quote: Line['quote']): string => {
  const t = text.replaceAll('\\', '\\\\')
  return quote === '`' ? t.replaceAll('`', '\\`').replace(/\$(?=\{)/g, '\\$') : t.replaceAll(quote, `\\${quote}`)
}
