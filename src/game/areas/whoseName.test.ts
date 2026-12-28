/**
 * Whose name a sentence has in it (D391). day-7, 2026-12-27, on the card of PUDDLE, a tyrannosaur: "Lindqvist: 'I am not afraid of HAZEL. I am a little afraid of HAZEL.' A slip or a joke?"
 * What is said on an animal's card names that one; and another only where the sentence is of both: who calls to it, who its mate and its parents are, whose tower it shares.
 * ISLES=12: over so many scripted islands (2026-12-27: twelve, and the islands of day-6 and day-7, clean). KEPT=a.txt,b.txt: and over games of players as the page keeps them.
 */
import { expect, it } from 'vitest'
import { startIsle } from '../../core/areas/run.ts'
import { livingIn } from '../../core/areas/roamers.ts'
import { playIsle } from '../../core/areas/play.ts'
import type { Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { keeperSays } from '../../core/view/carerWords.ts'
import { keptIsle } from '../../../tools/play/whose.ts'
import { animalOf, looseOf } from './isleView.ts'

/** Everybody on it looked after by one of the six. */
const looked = (isle: Isle): Isle => {
  let n = 0
  const by = <T extends { readonly carer?: number }>(p: T): T => ({ ...p, carer: p.carer ?? n++ % 6 })
  return { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map(by) }, ranges: a.ranges.map((r) => (r.named ? { ...r, named: r.named.map(by) } : r)) })) }
}
const everybody = (isle: Isle): readonly string[] => [...new Set([...isle.areas.flatMap((a) => [...livingIn(a).map((p) => p.name), ...(a.brood?.young ?? []).map((y) => y.name), ...(a.sky?.flyers ?? []).map((f) => f.name)]), ...isle.crates.map((c) => c.name), ...isle.bred.kin.map((k) => k.name)])]
const leaves = (v: unknown, at = ''): readonly (readonly [string, string])[] => (typeof v === 'string' ? [[at, v]] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => leaves(x, Array.isArray(v) ? at : `${at}.${k}`)) : [])
/** Where a card speaks of two: its notes (mates, parents, whoever can see it), and what a tower between pens sees. */
const OF_BOTH = ['.notes.text', '.tower.sees', '.tower.sharedWith', '.towerShares', '.held.text']

const kept = process.env.KEPT?.split(',').map((f): readonly [string, Isle] => { const isle = keptIsle(f); if (typeof isle === 'string') throw new Error(isle); return [f, isle] }) ?? []
const ISLES: readonly (readonly [string, () => Isle])[] = [...Array.from({ length: Number(process.env.ISLES ?? 3) }, (_, i) => [`seed ${i + 5}`, () => playIsle(i + 5, landingZoo(i + 5), 'sensible', 10).isle] as const), ...kept.map(([f, isle]) => [f, () => isle] as const)]

it.each(ISLES)('on the card of an animal nobody is spoken of but that one: %s', (_, made) => {
  const isle = looked(made()), others = everybody(isle), wrong: string[] = [], both = new Set<string>(), r = startIsle(isle)
  const strange = (text: string, own: string): readonly string[] => others.filter((n) => n !== own && new RegExp(`(?<![\\p{L}])${n.replace(/[^\p{L}\p{N} ]/gu, '.')}(?![\\p{L}])`, 'u').test(text.replaceAll(own, '')))
  for (const a of isle.areas) for (const p of livingIn(a)) {
    const pen = a.site.pens.find((q) => q.id === p.id), card = pen ? animalOf(r, a.id, p.id, null) : looseOf(r, a.id, p.id, null)
    const pressed = pen ? keeperSays({ park: a.site, holds: isle.holds?.filter((h) => h.area === a.id) }, pen)!.text : ''
    for (const [at, text] of [...leaves(card), ['.pressed', pressed] as const]) {
      if (!strange(text, p.name).length) continue
      if (OF_BOTH.includes(at)) both.add(`${at} on the card of ${p.name}: ${text}`)
      else wrong.push(`${at} on the card of ${p.name}: ${text}`)
    }
  }
  if (process.env.KEPT) console.log([...both].join('\n'))
  expect(wrong).toEqual([])
}, 240_000)
