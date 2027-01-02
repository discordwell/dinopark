/**
 * The words check (Addendum 16 (5), R144 (3)): every coined word on the night's screen and every picture there that stands for a rule
 * (src/core/data/words.ts) is introduced. The test door's parks are played to their ending by the scripted first-timer and read by
 * the night's eye (tools/nightEye.ts). A word or a picture on the night's screen that no row claims and nobody has
 * judged fails; a row nothing introduces must be in KNOWN_UNEXPLAINED with its lane, and leaves it when it is
 * introduced or leaves the screen. notes/design/words.md is the list for people.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ANIMAL_NAMES } from '../src/core/data/frontBack.ts'
import { ROSTER } from '../src/core/data/risk.ts'
import { COINED, ITSELF, MAP_NIGHT_WORDS_JUDGED, PICTURES_JUDGED, WORDS_JUDGED, type Coined } from '../src/core/data/words.ts'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { waitingAtTheDoor, watchNight, type NightGlimpse, type WatchedNight } from './nightEye.ts'

/**
 * Why a row fails. The night's (notes/design/words.md, "Introduced, for the night"): `no-intro`, nothing on the night's
 * screen introduces it; `should-leave`, it stands for nothing the player can use, or a ruling takes it out.
 */
type Reason = 'no-intro' | 'should-leave'

/** The lane that owns a row's mend. */
type Lane = 'builder' | 'look' | 'gameplay' | 'sound' | 'actors' | 'browser'

/**
 * What fails on `main` today (2026-12-19), by row, with its lane and reasons. Mend the screen, then take the entry
 * out: the check fails while a mended entry is still listed, and on a row nothing introduces that is not listed.
 */
const KNOWN_UNEXPLAINED: Readonly<Record<string, { readonly lane: Lane; readonly reasons: readonly Reason[] }>> = {
  // The night's words (round three: the five accounts of notes/design/words.md).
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
// 2027-01-02: the dome too. A test park's night is laid without its control room and begins at the door; the whole game's night still draws it (view/shuttersView.ts).
const NIGHT_UNSEEN: readonly string[] = ['caught', 'headline-home', 'nobody-left', 'teal-dome']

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
}, 240_000)
beforeAll(() => {
  // Map night round three (R206): and each a tick after control comes back, before M is pressed (waitingAtTheDoor).
  mapNights = REFERENCE_PARK_NAMES.map((name) => {
    const night = watchNight(name, 'firstTimer', NIGHT_EVERY_TICKS, 'map')
    return { ...night, frames: [waitingAtTheDoor(name), ...night.frames] }
  })
}, 240_000)

const shows = (row: Coined, g: NightGlimpse): { id: string; text: string } | null => {
  if ('words' in row.shown) {
    const t = g.texts.find((x) => (row.shown as { words: RegExp }).words.test(x.text))
    return t ? { id: t.id, text: t.text } : null
  }
  const pictures = row.shown.picture
  const m = g.marks.find((x) => pictures.includes(x.mark))
  return m ? { id: m.id, text: m.mark } : null
}

/** The words a text is made of, lower case, its possessives and numbers off. */
const tokens = (text: string): string[] =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, '').split(/[^a-z']+/).map((t) => t.replace(/^'+|'+$/g, '')).filter((t) => t.length > 0)

/** Names, not words: the animals' and the detail's. */
const NAMES = new Set([...ANIMAL_NAMES, ...ROSTER].map((n) => n.toLowerCase()))

describe('the words check', () => {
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
      `${JSON.stringify(word)} is not judged (the night on the test door's ${where}). If a first-timer knows what it means there, add it to WORDS_JUDGED; if not, add a night row to COINED (both in src/core/data/words.ts) and its line to notes/design/words.md`)).toEqual([])
  })

  it('shows the night no picture nobody has judged', () => {
    const claimed = new Set([...PICTURES_JUDGED, ...COINED.flatMap((r) => ('picture' in r.shown ? r.shown.picture : []))])
    const unjudged = new Map<string, string>()
    for (const n of nights) for (const g of n.frames) for (const m of g.marks) if (!claimed.has(m.mark) && !unjudged.has(m.mark)) unjudged.set(m.mark, `${n.park}, ${g.at.toFixed(0)} s`)
    expect([...unjudged].map(([mark, where]) =>
      `${mark} is on the night's screen and nobody has judged it (the test door's ${where}; tools/nightEye.ts names it). If it stands for no rule a player must learn, add it to PICTURES_JUDGED; if it does, give it a night row in COINED (both in src/core/data/words.ts) and its line in notes/design/words.md, and if nothing introduces it, list it in KNOWN_UNEXPLAINED with its lane`)).toEqual([])
  })

  it('knows every night row nothing introduces, with its lane, and each is still on the night’s screen', () => {
    const shown = new Set(COINED.filter((r) => nights.some((n) => n.frames.some((g) => shows(r, g) !== null))).map((r) => r.id))
    const marks = new Set(nights.flatMap((n) => n.frames.flatMap((g) => [...g.marks.map((m) => m.id), ...g.texts.map((t) => t.id)])))
    const problems: string[] = []
    for (const row of COINED) {
      const known = KNOWN_UNEXPLAINED[row.id]
      const leaving = known?.reasons.includes('should-leave') ?? false
      // An introduction by a thing on the screen (a keycap) holds while the nights still show that thing.
      const gone = row.introduced?.by.filter((id) => id !== ITSELF && !marks.has(id)) ?? []
      const unexplained = row.introduced === null || (!leaving && gone.length > 0)
      if (unexplained && !known)
        problems.push(`${row.id}: nothing on the night's screen introduces it${gone.length ? ` (its introduction ${gone.join(', ')} is not on the night's screen)` : ''}. Introduce it, or list it in KNOWN_UNEXPLAINED (tools/words.test.ts) with its lane and say so in notes/design/words.md`)
      if (known && !leaving && !unexplained)
        problems.push(`${row.id} is introduced now: take it out of KNOWN_UNEXPLAINED (tools/words.test.ts) and mark its row introduced in notes/design/words.md`)
      const unseen = NIGHT_UNSEEN.includes(row.id)
      if (known && !shown.has(row.id) && !unseen)
        problems.push(`${row.id} is no longer on the night's screen: take it out of KNOWN_UNEXPLAINED (tools/words.test.ts) and mark its row in notes/design/words.md`)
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
      `${JSON.stringify(word)} is not judged (the map's night on the test door's ${where}). If a first-timer knows what it means there, add it to MAP_NIGHT_WORDS_JUDGED (src/core/data/words.ts) and its line to notes/design/words.md`)).toEqual([])
  })

  it("shows the map's night's said lines, names and lesson, so the check above reads them", () => {
    const ids = new Set(mapNights.flatMap((n) => n.frames.flatMap((g) => g.texts.map((t) => t.id))))
    expect(['lesson', 'lesson:key', 'said:radio', 'said:you', 'map:name', 'place:name'].filter((id) => !ids.has(id))).toEqual([])
    expect(mapNights.map((n) => `${n.park}: ${n.ended ? 'ended' : 'no ending'}`)).toEqual(REFERENCE_PARK_NAMES.map((name) => `${name}: ended`))
  })

  it('plays each test park’s night to its ending', () => {
    expect(nights.map((n) => `${n.park}: ${n.ended ? 'ended' : 'no ending'}`)).toEqual(REFERENCE_PARK_NAMES.map((name) => `${name}: ended`))
  })
})
