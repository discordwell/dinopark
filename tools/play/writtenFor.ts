/**
 * What is written for the night, by name: for neverComes.ts, which asks how often each of it comes. The lists are read out of the contracts and the data themselves, so that what somebody writes tomorrow stands on them
 * without being put there.
 *
 *   node tools/play/writtenFor.ts [list]      how long each list is; or one of them, name by name
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ASSETS } from '../../src/contract/asset-names.ts'
import { FIELD_KINDS } from '../../src/contract/journey.ts'
import { PASSING_KINDS } from '../../src/core/data/passing.ts'
import { HALL_IDS } from '../../src/core/data/halls.ts'
import { LATER_IDS } from '../../src/core/data/laterHalls.ts'
import { LINES } from '../../src/core/data/speech.ts'
import { WILD_PLACES } from '../../src/core/data/wild.ts'

const ROOT = join(import.meta.dirname, '../..')
const filesIn = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? filesIn(`${dir}/${f.name}`) : /\.ts$/.test(f.name) && !/\.test\.ts$/.test(f.name) ? [`${dir}/${f.name}`] : []))
const bare = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ')
/** The types, those that stand beside their numbers too. */
const CONTRACT = [...filesIn('src/contract'), ...filesIn('src/core/data')].map((f) => bare(readFileSync(join(ROOT, f), 'utf8'))).join('\n')

/** What stands between the brace before `start` and the one that closes it, in braces. */
function bodyFrom(start: number): string { let depth = 1, i = start; for (; depth > 0; i++) { if (CONTRACT[i] === '{') depth++; else if (CONTRACT[i] === '}') depth-- } return `{${CONTRACT.slice(start, i - 1)}}` }
/** The body of `export type NAME = ...` or of an array the type is taken from, up to where its brackets close and the next statement begins. */
function typeOf(name: string): string | null {
  const from = new RegExp(`export type ${name}\\b[^=]*=`).exec(CONTRACT)
  if (from === null) { const face = new RegExp(`export interface ${name}\\b[^{]*\\{`).exec(CONTRACT); return face === null ? null : bodyFrom(face.index + face[0].length) }
  let depth = 0, i = from.index + from[0].length
  const start = i
  for (; i < CONTRACT.length; i++) {
    const c = CONTRACT[i]!
    if ('{[('.includes(c)) depth++
    else if ('}])'.includes(c)) depth--
    else if (depth === 0 && /^\n(export|const|interface|import|type|function|\/\*\*)/.test(CONTRACT.slice(i, i + 12))) break
  }
  return CONTRACT.slice(start, i)
}
/** The words a type allows, where it is a union of words or of names of such; null where it is anything else. */
export function wordsOf(type: string, seen: readonly string[] = []): readonly string[] | null {
  const parts = membersOf(type.trim().replace(/^\|/, ''))
  const out = parts.map((p): readonly string[] | null => {
    const word = /^'([^']+)'$/.exec(p)
    if (word) return [word[1]!]
    // A name made of another's: `still.${StillKind}`.
    const made = /^`([\w.]*)\$\{(\w+)\}([\w.]*)`$/.exec(p)
    if (made) return wordsOf(made[2]!, seen)?.map((w) => `${made[1]}${w}${made[3]}`) ?? null
    const array = /^\(typeof (\w+)\)\[number\]$/.exec(p)
    if (array) { const list = new RegExp(`export const ${array[1]}\\b[^=]*=\\s*\\[([^\\]]*)\\]`).exec(CONTRACT); return list === null ? null : [...list[1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]!) }
    const less = /^Exclude<(\w+), (.+)>$/.exec(p), only = /^Extract<(\w+), (.+)>$/.exec(p)
    if (less) { const all = wordsOf(less[1]!, seen), not = wordsOf(less[2]!, seen); return all === null || not === null ? null : all.filter((w) => !not.includes(w)) }
    if (only) return wordsOf(only[2]!, seen)
    if (/^(null|undefined|true|false|number|string)$/.test(p)) return []
    if (!/^\w+$/.test(p) || seen.includes(p)) return null
    const named = typeOf(p)
    return named === null ? null : wordsOf(named, [...seen, p])
  })
  return out.some((w) => w === null) ? null : [...new Set((out as (readonly string[])[]).flat())]
}
/** A union's members, cut at the bars that stand in no bracket. */
function membersOf(type: string): string[] {
  const out: string[] = []
  let depth = 0, from = 0
  for (let i = 0; i < type.length; i++) { const c = type[i]!; if ('{[(<'.includes(c)) depth++; else if ('}])>'.includes(c)) depth--; else if (c === '|' && depth === 0) { out.push(type.slice(from, i)); from = i + 1 } }
  return [...out, type.slice(from)].map((m) => m.trim()).filter((m) => m !== '')
}
/** The fields of an object type at its own level. */
function fieldsOf(body: string): (readonly [name: string, type: string])[] {
  const inner = body.trim().replace(/^\{/, '').replace(/\}$/, ''), parts: string[] = []
  let depth = 0, from = 0
  for (let i = 0; i < inner.length; i++) { const c = inner[i]!; if ('{[(<'.includes(c)) depth++; else if ('}])>'.includes(c)) depth--; else if (depth === 0 && (c === ';' || c === '\n') && /^\s*(readonly\s|$|\})/.test(inner.slice(i + 1))) { parts.push(inner.slice(from, i)); from = i + 1 } }
  return [...parts, inner.slice(from)].flatMap((p) => { const m = /^\s*readonly (\w+)\??:\s*([\s\S]+?)\s*$/.exec(p); return m ? [[m[1]!, m[2]!] as const] : [] })
}

/** What tells the events of a kind apart, by name: the word itself in its place. Of whom or where it is said is none of it. */
const OF_WHOM = new Set(['species', 'by', 'from', 'to', 'area', 'sound', 'kinds', 'asset'])
export const nameOfEvent = (e: { readonly kind: string }): string[] => [e.kind, ...Object.entries(e).flatMap(([k, v]) => (k !== 'kind' && typeof v === 'string' && !OF_WHOM.has(k) ? [`${e.kind} ${k}=${v}`] : []))]

/** Every event the rules of a night can tell, and each word one can carry. */
function events(): string[] {
  const seen = new Set<string>(), names = new Set<string>()
  const go = (type: string): void => {
    for (const m of membersOf(type)) {
      const named = /^\w+$/.exec(m)
      if (named) { if (!seen.has(m)) { seen.add(m); const body = typeOf(m); if (body !== null) go(body) } continue }
      if (!m.startsWith('{')) continue
      const fields = fieldsOf(m), kinds = wordsOf(fields.find(([n]) => n === 'kind')?.[1] ?? '') ?? []
      for (const kind of kinds) { names.add(kind); for (const [n, t] of fields) if (n !== 'kind' && !OF_WHOM.has(n)) for (const w of wordsOf(t) ?? []) names.add(`${kind} ${n}=${w}`) }
    }
  }
  go('BreachEvent')
  return [...names].sort()
}

/** The words a field of an interface of the contract allows. */
export function wordsIn(face: string, field: string): readonly string[] {
  const at = new RegExp(`export interface ${face}\\b[^{]*\\{`).exec(CONTRACT)
  if (at === null) throw new Error(`no interface ${face} in the contract`)
  const type = fieldsOf(bodyFrom(at.index + at[0].length)).find(([n]) => n === field)?.[1]
  if (type === undefined) throw new Error(`${face} has no ${field}`)
  const words = wordsOf(type)
  if (words === null) throw new Error(`${face}.${field} is no list of words: ${type.slice(0, 80)}`)
  return words
}
export const namedWords = (name: string): readonly string[] => { const words = wordsOf(name); if (words === null) throw new Error(`${name} is no list of words`); return words }

/** A spoken line without whose voice it is: each of the six has his own. */
export const lineName = (key: string): string => key.replace(/\.\d+(\.\d+)?$/, '.')

/**
 * The files the night's rules, its view and its page are made of, and among them no list of everything. What a name stands for that none of them has is the day's, or nobody's.
 */
const LISTS = /^src\/(contract\/|core\/data\/(heardWords|speechSeconds)|game\/sound\/\w*[vV]oices|assets\/)/
const DAY = /^src\/(game\/(areas|builder|running|bar|front|app)\/|core\/(areas|running|frontback|acts\/build|ratings|visit|convert|squares|gondola|garden)|core\/view\/(day|run|builder|console|fb|advisor|park|line|own(Day|View)|staff|handbook|brochure|crew|guests)|soundpage|lookpage|lookspage|testing|core\/testing|core\/scripted)/
const nightFiles = (): string[] => [...filesIn('src/core'), ...filesIn('src/game'), ...filesIn('src/level')].filter((f) => !LISTS.test(f) && !DAY.test(f))
const texts = new Map<boolean, string>()
/** Of these names those the night's own code speaks of; `rules`: its rules and its view alone, and not the page, which draws his hands, the ground and the fences by themselves. */
export function spokenOfByNight(names: readonly string[], rules = false): string[] {
  const text = texts.get(rules) ?? nightFiles().filter((f) => !rules || f.startsWith('src/core/')).map((f) => bare(readFileSync(join(ROOT, f), 'utf8'))).join('\n')
  texts.set(rules, text)
  // A name may be put together there: `still.${kind}`.
  const words = new Set([...text.matchAll(/['"`]([a-z][\w.]*)['"`]/gi)].map((m) => m[1]!)), begins = [...new Set([...text.matchAll(/`([a-z]\w*\.[\w.]*)\$\{/gi)].map((m) => m[1]!))]
  return names.filter((n) => words.has(n) || begins.some((b) => n.startsWith(b)))
}
const sounds = (): readonly string[] => spokenOfByNight(namedWords('SoundName'))

const each = (before: string, words: readonly string[]): string[] => words.map((w) => `${before} ${w}`)
export const WRITTEN = {
  event: events,
  line: (): string[] => [...new Set(Object.keys(LINES).map(lineName))].sort(),
  sound: (): string[] => [...sounds()].sort(),
  /** What an animal does: how it is, in a pen and out of it; what a pair knows of him, how it leaves off and what it does about his gun; and the big one. */
  act: (): string[] => [...each('mode', namedWords('ActorMode').filter((m) => m !== 'dead')), ...each('penned', wordsIn('Actor', 'penned')), ...each('does', namedWords('Does')), ...each('knows', namedWords('Knows')), ...each('ends', [...namedWords('End'), ...namedWords('OwnEnd')].filter((w) => w !== 'gone')), ...each('plan', ['sides', 'waits']), ...each('big', wordsIn('HeadlineState', 'phase'))],
  scene: (): string[] => [...each('passing', PASSING_KINDS), ...each('field', FIELD_KINDS), ...each('dear', wordsIn('DearNight', 'does')), ...each('home', wordsIn('HomeNight', 'does')), ...each('felt', namedWords('FeltWay')), ...each('place', Object.keys(WILD_PLACES)), ...each('shut', namedWords('StubBy'))],
  /** The halls he tears the wires out in, each zone's own and the later ones of its kind; and what is over the ground once the last are out. */
  hall: (): string[] => [...HALL_IDS, ...LATER_IDS, 'landing'],
  tide: (): string[] => ['they are gone', 'one stands before the gate', 'he sees it', 'it goes', 'wire lies by the gate', 'the moon is out'],
  /** What of the night's is on a picture: the assets its own code draws. */
  thing: (): string[] => spokenOfByNight(ASSETS.map((a) => a.name), true).sort(),
  morning: (): string[] => [...each('card', ['survived', 'died', 'culled', 'injured', 'says who lives', 'says who died']), ...each('deed', ['lamp', 'held', 'way', 'fell', 'home', 'led', 'rode', 'bottle', 'dinner', 'train']), ...each('lost', ['room', 'first', 'fell']), ...each('memorial', ['stone', 'wreath']), ...each('litter', ['helicopter', 'jeep', 'tree']), ...each('told of', ['led', 'dined', 'fed', 'rode', 'train']), 'greeted'],
} as const
export type List = keyof typeof WRITTEN

if (process.argv[1] === import.meta.filename) {
  const which = process.argv[2] as keyof typeof WRITTEN | undefined
  if (which === undefined) for (const [list, all] of Object.entries(WRITTEN)) console.log(`${list}: ${all().length}`)
  else for (const name of WRITTEN[which]()) console.log(name)
}
