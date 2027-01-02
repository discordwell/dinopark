/**
 * The words a person can read by day, in the zoo and on the island (R442): every string of the code that is one, with its file and line. The owner had said "There's way too much text" on
 * 2026-12-17, when there were some 2,500; ten days later there were 33,000. dayWords.test.ts holds the number down, and each line to what a line may be (notes/design/words.md).
 *
 *   node tools/dayWords.ts            how many there are, by file
 *   node tools/dayWords.ts long       the lines that are longer than a line may be
 *   node tools/dayWords.ts <piece>    every line of the files whose name has that in it
 *   ROOT=<folder>                     the same of another checkout
 *
 * A line is one string of the code. `{}` stands for a name or a number in it and counts as one word; a piece put into a line by a condition is a line of its own.
 */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseAst } from 'vite'

export interface DayLine { readonly file: string; readonly line: number; /** The constants and keys it stands under. */ readonly key: string; readonly words: number; readonly text: string }

/** Pages for whoever builds the game, the art, and the rules that show no words. */
const NOT_THE_GAME = /^src\/(lookspage|lookpage|soundpage|viewer|testing|techdemo|gfx|assets|level|contract)\/|^src\/game\/bar\/newsLines\.ts$|^src\/game\/(tech|horror|fp|sound|scene)\/|^src\/core\/(breach|convert|journey|scripted|testing|acts|land|geom|ground|guardScene|save|keep)/
/** What is said by night has its own check (words.test.ts). */
const BY_NIGHT = /^src\/core\/view\/(firstPersonView|opening|openingSet|unaskedView|jeepView|lidView|liftView|trolleyView|hallView|hubView|silenceView|tideView|townView|trainView|roomView|roomPieces|roomDress|belowView|cableView|sirenView|roadView|skylineView|passingView|takenView|findsView|homeView|glassNightView|spoilers|sounds|speech|dressing|ownHands|wayInView|builtView|behindView|feltView|dearView|stoodBack|chestView|bottleView|parkPlan|landView|voice|said|ownView|gateWarns|wayView|waysDownView)\.ts|^src\/core\/data\/(heardWords|words|parts|look|mapNight|speech|sound|ownHands|houses|taken|passing|unasked|corners|trolley|journey)|^src\/core\/areas\/night\.ts/
/** The founder's game of before the running zoo: in the code, and met by nobody; and what is told to whoever draws the keepers' halls (data/hubs.ts), where only how many there are is read. */
const BEFORE = /^src\/core\/data\/hubs\.ts|^src\/core\/(ops|park|ratings|island|paper)\/|^src\/core\/data\/(economy|risk|operations|species|advisor)\.ts|^src\/core\/view\/(builderView|consoleView|cardView|advisor|help)\.ts|^src\/game\/paper\//
/** The handbook, opened from the menu or by the "?" of a window: nobody meets it unasked, and it is there so that everything that is met can say less (the owner, 2026-12-28). */
const ASKED_FOR = /^src\/core\/view\/handbook\w*\.ts/
/** Not shown: notes for whoever builds the houses (`inside`), what a round of the first game added, the owner's note that is kept as he wrote it. */
const NOTE = /\.inside$|^SECTIONS\.|^ROUNDS\.adds$|^MOVE_LINES\.clock\./
/** A style, a path, a mark-up attribute: no words. */
const CODE = /[{][^}]*[:;]|\bpx\b|\d+px|rgba?\(|translate|^\.|^#[\w-]+$|="|=\\"|\/\/|\.ts$|\$\{|gl_|^data:|^url\(|scale\(|rotate\(|monospace|:hover|:not\(|\[data-|^M-?[\d{]|^[\w{}.:/-]+$|^(dp|fb|run|ctl|ar)-|^[a-z-]+( [a-z]+-[a-z-]+)+$|^(class|style|data-|disabled|opacity|display|polygon|calc|radial|linear)|(^|;)(position|background):/

/** Its words, a name or a number in it as one, whatever is written onto it ("{}’s", "${}M"). */
export const wordsOf = (text: string): number => (text.replaceAll('{}', 'x').match(/[A-Za-z0-9…’'$%]+/g) ?? []).filter((w) => /[A-Za-z0-9]/.test(w)).length
/** Its sentences; a call of one or two words is none ("It’s out! Run!"). */
export const sentencesOf = (text: string): number => text.split(/(?<=[.!?…”])\s+(?=[A-Z“‘{])/).filter((s) => wordsOf(s) > 2).length
/** What a line may be: what is so, and where that helps what to do about it, in two short sentences at the most. */
export const MOST = 15
export const tooLong = ({ words, text }: Pick<DayLine, 'words' | 'text'>): boolean => words > MOST || sentencesOf(text) > 2

/** What of a piece of mark-up stands in one place: each block of it by itself, without its tags. */
const plain = (s: string): string[] => s.split(/<\/?(?:div|p|h\d|small|button|br|td|tr|li|summary)\b[^>]*>/).map((t) => t.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim())
type Node = { readonly type: string; readonly start: number } & Readonly<Record<string, unknown>>
const isNode = (n: unknown): n is Node => typeof n === 'object' && n !== null && typeof (n as { type?: unknown }).type === 'string'
const nameOf = (n: unknown): string | undefined => { const k = n as { name?: unknown; value?: unknown } | null; return typeof k?.name === 'string' ? k.name : typeof k?.value === 'string' ? k.value : undefined }

/** Every string of a file that reads like words for a person. */
export function linesOf(file: string, source: string): DayLine[] {
  const out: DayLine[] = [], starts = [0]
  for (let i = source.indexOf('\n'); i >= 0; i = source.indexOf('\n', i + 1)) starts.push(i + 1)
  const lineAt = (at: number): number => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m]! <= at) a = m; else b = m - 1 } return a + 1 }
  const see = (n: unknown, path: readonly string[]): void => {
    if (Array.isArray(n)) { for (const x of n) see(x, path); return }
    if (!isNode(n)) return
    // Types and imports hold no words, nor does what is only for the console or for whoever reads an error.
    if (/^TS|^Import|^ExportAll|^ThrowStatement$/.test(n.type) && !/^TS(As|Satisfies|NonNull)/.test(n.type)) return
    if (n.type === 'NewExpression' && /Error$/.test(nameOf(n.callee) ?? '')) return
    if (n.type === 'CallExpression' && nameOf((n.callee as { object?: unknown }).object) === 'console') return
    if (n.type === 'Property') return see(n.value, [...path, nameOf(n.key) ?? '?'])
    const under = (n.type === 'VariableDeclarator' || n.type === 'FunctionDeclaration') && nameOf(n.id) !== undefined ? [...path, nameOf(n.id)!] : path
    const said = n.type === 'Literal' && typeof n.value === 'string' ? n.value
      : n.type === 'TemplateLiteral' ? (n.quasis as readonly { readonly value: { readonly cooked: string | null } }[]).map((q) => q.value.cooked ?? '').join('{}') : null
    if (said !== null) for (const text of plain(said)) {
      const words = wordsOf(text), key = under.slice(-3).join('.')
      // Without its gaps: a sum, "${}M", is no code.
      if (words >= 2 && !NOTE.test(key) && !CODE.test(text.replaceAll('{}', 'x')) && /[A-Za-z’']{2,}[^A-Za-z]+[A-Za-z{]/.test(text)) out.push({ file, line: lineAt(n.start), key, words, text })
    }
    for (const [k, v] of Object.entries(n)) if (k !== 'type' && k !== 'start' && k !== 'end') see(v, under)
  }
  see(parseAst(source, { lang: 'ts' }).body, [])
  return out
}

export function dayLines(root: string): DayLine[] {
  const files = globSync('src/**/*.ts', { cwd: root }).filter((f) => !/\.(test|d)\.ts$/.test(f) && !NOT_THE_GAME.test(f) && !BY_NIGHT.test(f) && !BEFORE.test(f) && !ASKED_FOR.test(f)).sort()
  return files.flatMap((f) => linesOf(f, readFileSync(join(root, f), 'utf8')))
}

if (process.argv[1] === import.meta.filename) {
  const lines = dayLines(process.env.ROOT ?? join(import.meta.dirname, '..')), only = process.argv[2]
  if (only) for (const l of lines.filter((x) => (only === 'long' ? tooLong(x) : x.file.includes(only)))) console.log(`${l.file}:${l.line}\t${l.words}\t${l.text}`)
  else {
    const by = new Map<string, number>()
    for (const l of lines) by.set(l.file, (by.get(l.file) ?? 0) + l.words)
    for (const [file, n] of [...by].sort((a, b) => b[1] - a[1])) console.log(`${n}\t${file}`)
  }
  console.log(`${lines.reduce((n, l) => n + l.words, 0)} words in ${lines.length} lines, ${lines.filter(tooLong).length} of them too long`)
}
