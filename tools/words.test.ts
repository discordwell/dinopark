/**
 * The words check (Addendum 16 (5), R144 (3)): every coined word and every picture that stands for a rule
 * (src/core/data/words.ts) is introduced before the player is shown it, and never shown before its round.
 * It gathers what a player is shown from the real thing: the scripted players of the first half walk all six
 * rounds, the Ice Age project, the night as the test door ends it, the morning after, the bell and the open
 * park, and the eye (src/core/view/shown.ts) reads each frame from the view models and the screen's word
 * tables. A string a lane adds tomorrow is read without this file being touched.
 *
 * What fails today is named below and may only shrink: the check fails on a new failure (a word shown with
 * no introduction, before it, or before its round), and on an entry still listed once it is mended. It also
 * fails on a word on screen nobody has judged (WORDS_JUDGED), so an invented word cannot slip in unlisted.
 * docs/design/words.md is the list for people.
 *
 * The night (round three): the test door's parks are played to their ending by the scripted first-timer and read by
 * the night's eye (tools/nightEye.ts). A word or a picture on the night's screen that no row claims and nobody has
 * judged fails; a night row nothing introduces must be in KNOWN_UNEXPLAINED with its lane, and leaves it when it is
 * introduced or leaves the screen.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ANIMAL_NAMES } from '../src/core/data/frontBack.ts'
import { ROSTER } from '../src/core/data/risk.ts'
import { COINED, ITSELF, MAP_NIGHT_WORDS_JUDGED, NIGHT, PICTURES_JUDGED, WORDS_JUDGED, type Coined } from '../src/core/data/words.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { watchPlayer, type Watched } from '../src/core/testing/watch.ts'
import { flowAt } from '../src/core/view/fbFlow.ts'
import { FRESH_EYE, glimpse, type Glimpse } from '../src/core/view/shown.ts'
import { endNight } from '../src/game/app/testDoor.ts'
import { waitingAtTheDoor, watchNight, type WatchedNight } from './nightEye.ts'
const root = join(import.meta.dirname, '..')

/**
 * Why a row fails. The night's (docs/design/words.md, "Introduced, for the night"): `no-intro`, nothing on the night's
 * screen introduces it; `should-leave`, it stands for nothing the player can use, or a ruling takes it out.
 */
type Reason = 'no-intro' | 'before-intro' | 'before-round' | 'night-in-day' | 'should-leave'

/** The lane that owns a row's mend. */
type Lane = 'builder' | 'look' | 'gameplay' | 'sound' | 'actors' | 'browser'

/**
 * What fails on `main` today (2026-12-19), by row, with its lane and reasons. Mend the screen, then take the entry
 * out: the check fails while a mended entry is still listed, and on a row nothing introduces that is not listed.
 */
const KNOWN_UNEXPLAINED: Readonly<Record<string, { readonly lane: Lane; readonly reasons: readonly Reason[] }>> = {
  // The first half's words.
  'shared-mark': { lane: 'builder', reasons: ['no-intro'] },
  float: { lane: 'builder', reasons: ['no-intro'] },
  bell: { lane: 'builder', reasons: ['no-intro'] },
  // The first half's pictures.
  stars: { lane: 'builder', reasons: ['before-intro'] },
  sockets: { lane: 'builder', reasons: ['before-intro'] },
  'bell-card': { lane: 'builder', reasons: ['no-intro'] },
  'red-line': { lane: 'builder', reasons: ['no-intro'] },
  'gold-line': { lane: 'builder', reasons: ['before-intro'] },
  'brown-lane': { lane: 'builder', reasons: ['before-intro', 'before-round'] },
  'purple-glow': { lane: 'builder', reasons: ['no-intro'] },
  'gold-wash': { lane: 'builder', reasons: ['no-intro'] },
  'seals-row': { lane: 'builder', reasons: ['no-intro'] },
  'lit-ground': { lane: 'builder', reasons: ['no-intro'] },
  // The night's words (round three: the five accounts of docs/design/words.md).
  caught: { lane: 'look', reasons: ['no-intro'] },
  'nobody-left': { lane: 'gameplay', reasons: ['no-intro'] },
  helicopter: { lane: 'gameplay', reasons: ['no-intro'] },
  'headline-home': { lane: 'gameplay', reasons: ['no-intro'] },
  // The night's screen.
  'you-face': { lane: 'look', reasons: ['no-intro'] },
  door: { lane: 'look', reasons: ['no-intro'] },
  'socket-animal': { lane: 'look', reasons: ['no-intro'] },
  lead: { lane: 'look', reasons: ['no-intro'] },
  eyes: { lane: 'look', reasons: ['no-intro'] },
  // The night's world.
  'relay-beacon': { lane: 'look', reasons: ['no-intro'] },
  'pen-numbers': { lane: 'look', reasons: ['should-leave'] },
  'shelter-sign': { lane: 'look', reasons: ['no-intro'] },
  'teal-dome': { lane: 'look', reasons: ['no-intro'] },
  scenery: { lane: 'look', reasons: ['no-intro'] },
  fallen: { lane: 'actors', reasons: ['no-intro'] },
  // The night's map.
  'map-shapes': { lane: 'look', reasons: ['no-intro'] },
  'map-circle': { lane: 'look', reasons: ['no-intro'] },
}

/**
 * The night's rows the scripted nights never reach (a death that loses the night, the tunnel's catch, the contain),
 * so the check cannot say whether they are still on the screen. Each is listed in words.md's holes; one a night comes
 * to show fails until it is taken out of this list.
 */
const NIGHT_UNSEEN: readonly string[] = ['caught', 'headline-home', 'nobody-left']

/**
 * The check's holes: a row's words in the screen's word tables (fbWords.ts) or in the screen's own
 * strings (fbScreen.ts), which no scripted walk shows, so the check cannot say when a player would meet
 * them. Each is listed in words.md; a new one fails, and so does one the walk has come to see.
 */
const KNOWN_HOLES: readonly string[] = []

/** The walks: each scripted player on each seed (the first-half check's seeds start at 1). */
const SEEDS = [1, 2, 3]
const PLAYERS: readonly PlayerName[] = ['follower', 'optimiser', 'careful']

const night = (seed: number) => (park: Parameters<typeof nightOf>[0]) => {
  const act = nightOf(park, seed as never).act
  return nightReportOf(park, act.level, endNight(act, park).card)
}

/** Frames read for their words and values, with whose they are. */
interface Seen {
  readonly who: string
  readonly frames: readonly Glimpse[]
}

let walks: Watched[] = []
/**
 * Every frame whose words are judged: the walks', and the test door's parks as the builder opens them
 * (testDoor.ts: the moment before the cut), one frame each, for what no walk shows (core's open grounds and
 * their boards). Out of any player's order, the test parks count for the words judged and the values read,
 * not for introductions.
 */
let seen: Seen[] = []
/** The night on each of the test door's parks (`?park=<name>&attack=1`), played to its ending by the scripted first-timer. */
let nights: WatchedNight[] = []
/**
 * Look round thirty-two: the map's night on each test park (`?park=<name>&attack=door&way=map`), played to its ending by
 * the scripted first-timer: its words only (its pictures and rows are the map's night's own, not yet in this check).
 */
let mapNights: WatchedNight[] = []
/** A frame every half second of night, and every tick something happened. */
const NIGHT_EVERY_TICKS = 15
beforeAll(() => {
  nights = REFERENCE_PARK_NAMES.map((name) => watchNight(name, 'firstTimer', NIGHT_EVERY_TICKS))
  walks = SEEDS.flatMap((seed) => PLAYERS.map((player) => watchPlayer(seed, player, night(seed))))
  seen = [
    ...walks.map((w) => ({ who: `seed ${w.seed} ${w.player}`, frames: w.frames })),
    ...REFERENCE_PARK_NAMES.map((name) => {
      const { seed, park } = referencePark(name)
      return { who: `the test door's ${name} park`, frames: [glimpse(flowAt(seed, { ...park, attack: null }), FRESH_EYE).glimpse] }
    }),
  ]
}, 480_000)
beforeAll(() => {
  // Map night round three (R206): and each a tick after control comes back, before M is pressed (waitingAtTheDoor).
  mapNights = REFERENCE_PARK_NAMES.map((name) => {
    const night = watchNight(name, 'firstTimer', NIGHT_EVERY_TICKS, 'map')
    return { ...night, frames: [waitingAtTheDoor(name), ...night.frames] }
  })
}, 240_000)

const dayRow = (id: string): boolean => COINED.find((r) => r.id === id)?.half === 'day'

const shows = (row: Coined, g: Pick<Glimpse, 'texts' | 'marks'>): { id: string; text: string } | null => {
  if ('words' in row.shown) {
    const t = g.texts.find((x) => (row.shown as { words: RegExp }).words.test(x.text))
    return t ? { id: t.id, text: t.text } : null
  }
  const pictures = row.shown.picture
  const m = g.marks.find((x) => pictures.includes(x.mark))
  return m ? { id: m.id, text: m.mark } : null
}
const introduces = (row: Coined, g: Glimpse): boolean =>
  row.introduced !== null && [...g.texts.map((t) => t.id), ...g.marks.map((m) => m.id)].some((id) => row.introduced!.by.includes(id))

interface Failure {
  readonly row: string
  readonly reason: Reason
  readonly example: string
}

/** Each row's failures on one walk, with the first frame that shows each. */
function failuresOf(w: Watched): Failure[] {
  const out: Failure[] = []
  for (const row of COINED) {
    const where = (g: Glimpse, s: { id: string; text: string }) => `seed ${w.seed} ${w.player}, round ${g.round}, frame ${g.frame}, ${s.id}: ${JSON.stringify(s.text)}`
    if (row.half === 'night') {
      for (const g of w.frames) {
        const s = !g.cut && shows(row, g)
        if (s) { out.push({ row: row.id, reason: 'night-in-day', example: where(g, s) }); break }
      }
      continue
    }
    let introduced = false
    const found = new Set<Reason>()
    for (const g of w.frames) {
      introduced ||= introduces(row, g)
      const s = shows(row, g)
      if (!s) continue
      const reasons: Reason[] = []
      if (row.introduced === null) reasons.push('no-intro')
      else if (!introduced) reasons.push('before-intro')
      if (g.round < row.round) reasons.push('before-round')
      for (const reason of reasons) {
        if (found.has(reason)) continue
        found.add(reason)
        out.push({ row: row.id, reason, example: where(g, s) })
      }
    }
  }
  return out
}

/** The words a text is made of, lower case, its possessives and numbers off. */
const tokens = (text: string): string[] =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, '').split(/[^a-z']+/).map((t) => t.replace(/^'+|'+$/g, '')).filter((t) => t.length > 0)

/** Names, not words: the animals' and the detail's. */
const NAMES = new Set([...ANIMAL_NAMES, ...ROSTER].map((n) => n.toLowerCase()))
/** Strings that are a name and nothing else. */
const NAME_IDS = new Set(['sign:name', 'card:name', 'siren:name'])

describe('the words check', () => {
  it('shows no coined word or picture without its introduction, before it, or before its round, beyond the known list', () => {
    const failing = new Map<string, Failure>()
    for (const w of walks) for (const f of failuresOf(w)) if (!failing.has(`${f.row}:${f.reason}`)) failing.set(`${f.row}:${f.reason}`, f)
    const known = new Set(Object.entries(KNOWN_UNEXPLAINED).filter(([row]) => dayRow(row)).flatMap(([row, { reasons }]) => reasons.map((r) => `${row}:${r}`)))
    const fresh = [...failing.values()].filter((f) => !known.has(`${f.row}:${f.reason}`)).map((f) =>
      `${f.row} (${f.reason}): ${f.example}. Introduce it on screen first (its row in src/core/data/words.ts names how), or to let it stand add '${f.reason}' to ${f.row} in KNOWN_UNEXPLAINED (tools/words.test.ts) and say so in docs/design/words.md`)
    const mended = [...known].filter((k) => !failing.has(k)).map((k) => `${k} no longer fails: take it out of KNOWN_UNEXPLAINED (tools/words.test.ts) and its line out of docs/design/words.md`)
    expect([...fresh, ...mended]).toEqual([])
  })

  it('shows no word on screen that nobody has judged', () => {
    const judged = new Set([...WORDS_JUDGED, ...COINED.flatMap((r) => r.vocabulary ?? [])])
    const unjudged = new Map<string, string>()
    for (const w of seen) {
      for (const g of w.frames) {
        for (const t of g.texts) {
          if (NAME_IDS.has(t.id)) continue
          for (const word of tokens(t.text)) {
            if (judged.has(word) || NAMES.has(word) || unjudged.has(word)) continue
            unjudged.set(word, `round ${g.round}, ${t.id}: ${JSON.stringify(t.text)} (${w.who})`)
          }
        }
      }
    }
    expect([...unjudged].map(([word, where]) =>
      `${JSON.stringify(word)} is not judged (${where}). If a first-timer knows what it means there, add it to WORDS_JUDGED; if not, add a row to COINED with its introduction (both in src/core/data/words.ts) and its line to docs/design/words.md`)).toEqual([])
  })

  it('reads the values the screen words: no text shown carries NaN, undefined, null or an object', () => {
    // The near miss's stamp once read "needed NaN, paid $undefinedM" when the eye fed MET_LATE the old shape.
    const broken = /\bNaN\b|undefined|\bnull\b|\[object /
    const bad = seen.flatMap((w) => w.frames.flatMap((g) => g.texts.filter((t) => broken.test(t.text)).map((t) => `${w.who}, round ${g.round}, ${t.id}: ${JSON.stringify(t.text)}`)))
    expect([...new Set(bad)]).toEqual([])
  })

  it('lists every hole: a row’s words in the screen’s strings that no walk shows', () => {
    const shownRows = new Set(walks.flatMap((w) => w.frames.flatMap((g) => COINED.filter((row) => shows(row, g) !== null).map((row) => row.id))))
    const sources = ['src/core/view/fbWords.ts', 'src/game/builder/fbScreen.ts']
    const holes: string[] = []
    for (const file of sources) {
      const strings = literals(readFileSync(join(root, file), 'utf8'))
      for (const row of COINED) {
        if (row.half !== 'day' || !('words' in row.shown) || shownRows.has(row.id)) continue
        const hit = strings.find((s) => (row.shown as { words: RegExp }).words.test(s))
        if (hit) holes.push(`${row.id} in ${file}: ${JSON.stringify(hit)}`)
      }
    }
    const fresh = holes.filter((h) => !KNOWN_HOLES.includes(h)).map((h) => `${h}: no walk shows it. Make a walk show it (src/core/testing/watch.ts, src/core/view/shown.ts) or add this line to KNOWN_HOLES and to docs/design/words.md`)
    const gone = KNOWN_HOLES.filter((h) => !holes.includes(h)).map((h) => `${h} is no longer a hole: take it out of KNOWN_HOLES`)
    expect([...fresh, ...gone]).toEqual([])
  })

  it('shows the night no word nobody has judged', () => {
    const judged = new Set([...WORDS_JUDGED, ...COINED.flatMap((r) => r.vocabulary ?? [])])
    const unjudged = new Map<string, string>()
    for (const n of nights) {
      for (const g of n.frames) {
        for (const t of g.texts) {
          for (const word of tokens(t.text)) {
            if (judged.has(word) || NAMES.has(word) || unjudged.has(word)) continue
            unjudged.set(word, `${n.park}, ${g.at.toFixed(0)} s, ${t.id}: ${JSON.stringify(t.text)}`)
          }
        }
      }
    }
    expect([...unjudged].map(([word, where]) =>
      `${JSON.stringify(word)} is not judged (the night on the test door's ${where}). If a first-timer knows what it means there, add it to WORDS_JUDGED; if not, add a night row to COINED (both in src/core/data/words.ts) and its line to docs/design/words.md`)).toEqual([])
  })

  it('shows the night no picture nobody has judged', () => {
    const claimed = new Set([...PICTURES_JUDGED, ...COINED.filter((r) => r.half === 'night').flatMap((r) => ('picture' in r.shown ? r.shown.picture : []))])
    const unjudged = new Map<string, string>()
    for (const n of nights) for (const g of n.frames) for (const m of g.marks) if (!claimed.has(m.mark) && !unjudged.has(m.mark)) unjudged.set(m.mark, `${n.park}, ${g.at.toFixed(0)} s`)
    expect([...unjudged].map(([mark, where]) =>
      `${mark} is on the night's screen and nobody has judged it (the test door's ${where}; tools/nightEye.ts names it). If it stands for no rule a player must learn, add it to PICTURES_JUDGED; if it does, give it a night row in COINED (both in src/core/data/words.ts) and its line in docs/design/words.md, and if nothing introduces it, list it in KNOWN_UNEXPLAINED with its lane`)).toEqual([])
  })

  it('knows every night row nothing introduces, with its lane, and each is still on the night’s screen', () => {
    const night = COINED.filter((r) => r.half === 'night')
    const shown = new Set(night.filter((r) => nights.some((n) => n.frames.some((g) => shows(r, g) !== null))).map((r) => r.id))
    const marks = new Set(nights.flatMap((n) => n.frames.flatMap((g) => [...g.marks.map((m) => m.id), ...g.texts.map((t) => t.id)])))
    const problems: string[] = []
    for (const row of night) {
      const known = KNOWN_UNEXPLAINED[row.id]
      const leaving = known?.reasons.includes('should-leave') ?? false
      // An introduction by a thing on the screen (a keycap) holds while the nights still show that thing.
      const gone = row.introduced?.by.filter((id) => id !== ITSELF && !marks.has(id)) ?? []
      const unexplained = row.introduced === null || (!leaving && gone.length > 0)
      if (unexplained && !known)
        problems.push(`${row.id}: nothing on the night's screen introduces it${gone.length ? ` (its introduction ${gone.join(', ')} is not on the night's screen)` : ''}. Introduce it, or list it in KNOWN_UNEXPLAINED (tools/words.test.ts) with its lane and say so in docs/design/words.md`)
      if (known && !leaving && !unexplained)
        problems.push(`${row.id} is introduced now: take it out of KNOWN_UNEXPLAINED (tools/words.test.ts) and mark its row introduced in docs/design/words.md`)
      const unseen = NIGHT_UNSEEN.includes(row.id)
      if (known && !shown.has(row.id) && !unseen)
        problems.push(`${row.id} is no longer on the night's screen: take it out of KNOWN_UNEXPLAINED (tools/words.test.ts) and mark its row in docs/design/words.md`)
      if (unseen && shown.has(row.id)) problems.push(`${row.id} is on the night's screen now: take it out of NIGHT_UNSEEN (tools/words.test.ts) and out of words.md's holes`)
    }
    expect(problems).toEqual([])
  })

  // Look round thirty-two (R194 to R197): the map's night's words: his lesson and his radio lines word for word, who says
  // each said line, the places' names on the paper and at the places, the character's draft line, the morning's card.
  it("shows the map's night no word nobody has judged", () => {
    const judged = new Set([...WORDS_JUDGED, ...MAP_NIGHT_WORDS_JUDGED, ...COINED.flatMap((r) => r.vocabulary ?? [])])
    const unjudged = new Map<string, string>()
    for (const n of mapNights) {
      for (const g of n.frames) {
        for (const t of g.texts) {
          for (const word of tokens(t.text)) {
            if (judged.has(word) || NAMES.has(word) || unjudged.has(word)) continue
            unjudged.set(word, `${n.park}, ${g.at.toFixed(0)} s, ${t.id}: ${JSON.stringify(t.text)}`)
          }
        }
      }
    }
    expect([...unjudged].map(([word, where]) =>
      `${JSON.stringify(word)} is not judged (the map's night on the test door's ${where}). If a first-timer knows what it means there, add it to MAP_NIGHT_WORDS_JUDGED (src/core/data/words.ts) and its line to docs/design/words.md`)).toEqual([])
  })

  it("shows the map's night's said lines, names and lesson, so the check above reads them", () => {
    const ids = new Set(mapNights.flatMap((n) => n.frames.flatMap((g) => g.texts.map((t) => t.id))))
    expect(['lesson', 'lesson:key', 'said:radio', 'said:you', 'map:name', 'place:name'].filter((id) => !ids.has(id))).toEqual([])
    expect(mapNights.map((n) => `${n.park}: ${n.ended ? 'ended' : 'no ending'}`)).toEqual(REFERENCE_PARK_NAMES.map((name) => `${name}: ended`))
  })

  it('plays each test park’s night to its ending', () => {
    expect(nights.map((n) => `${n.park}: ${n.ended ? 'ended' : 'no ending'}`)).toEqual(REFERENCE_PARK_NAMES.map((name) => `${name}: ended`))
  })

  it('reaches every round and the morning on every walk, and the night’s rows are its own', () => {
    for (const w of walks) {
      expect(new Set(w.frames.map((g) => g.round)).size, `seed ${w.seed} ${w.player}`).toBe(6)
      expect(w.cut && w.bell, `seed ${w.seed} ${w.player}`).toBe(true)
    }
    expect(COINED.filter((r) => r.half === 'night').every((r) => r.round === NIGHT)).toBe(true)
  })
})

/** The string literals of a source file, its comments off: quoted strings and the text of template literals. */
function literals(code: string): string[] {
  const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out: string[] = []
  for (const m of bare.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) out.push(m[1] ?? m[2] ?? m[3] ?? '')
  // A style sheet is not text on screen (fbScreen's CSS names grid columns).
  return out.map((s) => s.replace(/\$\{[^}]*\}/g, ' ')).filter((s) => !/[{}]/.test(s)).map((s) => s.replace(/<[^>]*>/g, ' '))
}
