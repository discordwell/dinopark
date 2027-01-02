/** Where the four of 2027-01-02 were misled: how each place is come to in the kept game, and what is read there (trueShots.ts). By the number of the report. */
import { groundOf } from '../../src/core/areas/site.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { landingOf } from '../../src/core/frontback/move.ts'
import { W, penEnds } from '../../src/core/frontback/park.ts'
import { isleOfKept, keptGame, zooOf } from './keptGames.ts'
import type { Look } from './trueShots.ts'
import type { Hooked } from './twoRules/harness.ts'

/** The middle square of a field, or of a station, in the first zone that is so. */
function zoneCells(game: string, is: (a: Area) => boolean, of: 'range' | 'station'): number {
  const a = isleOfKept(keptGame('boat-in/games', game)).isle.areas.find(is)!
  if (of === 'station') return a.site.buildings.find((b) => b.kind === 'station')!.corner + W + 1
  const cells = groundOf(a, a.ranges.find((r) => r.pack)!.id)!.cells
  return cells[cells.length >> 1]!
}

export const LOOKS: Readonly<Record<string, Look>> = {
  '1a': { game: 'D407', does: async (h) => { await h.stops(); await h.book('guests') }, reads: '.b-guests, .b-win .figure, .b-win .figure ~ p', part: '.b-bar, .b-win' },
  '1b': { game: 'C762', does: async (h) => { await h.stops(); await h.book('goals') }, reads: '.b-guests, .b-win .b-goalrow', part: '.b-bar, .b-win' },
  '5a': { game: 'C236', does: async (h) => { await h.stops(); await h.press('.b-shield'); await h.step(1) }, reads: '.run-threatens', part: '.run-threatens' },
  '5b': { game: 'C236', does: async (h) => { await h.stops(); await h.card('Frank') }, reads: '.run-animal', part: '.run-animal' },
  '5c': { game: 'C236', does: async (h) => { await h.stops(); await h.card('Frank'); await h.press('.run-animal [data-action="helps"]', 'Move'); await h.step(1.5) }, reads: '.run-hand, .fb-hand, .fb-edge', piece: [400, 240, 420, 260] },
  ...Object.fromEntries([['4a', 'D268'], ['4b', 'D290'], ['4c', 'D338']].map(([n, game]): [string, Look] => [n!, { game: game!, does: async (h) => { await h.stops(); if (!(await h.press('.wantstrip .it'))) { await h.tray('animals', 'young'); await h.press('.ar .tools [data-a="enter"]'); await h.step(2); await h.tray('animals', 'young'); await h.press('.ar [data-b="want"]') } await h.step(1); await h.press('.breed [data-b="why"][data-v="later"]') }, reads: '.wantstrip, .breed.book .in input, .breed.book .next, .breed.book .row .under', part: '.breed.book' }])),
  '4g': { game: 'D290', does: async (h) => { await h.stops(); await h.page.evaluate(() => (window as Hooked).__areas!.enter('hatchery1@3,3' as never)); await h.step(2); await h.tray('animals', 'animals'); await h.press('.ar .tools .tile[data-a="hold"]', 'riceratops'); await h.step(8) }, reads: '.ar .just', part: '.ar .just' },
  // A storm is on and the new coaster goes on its test ride: what is counted down, and who is out, till the ride is home and half a minute longer.
  '7': { game: 'B250', live: true, does: async (h) => {
    const said: string[] = []
    await h.page.waitForFunction(() => (window as Hooked).__run !== undefined); await h.key(' '); await h.tray('rides'); await h.press('.b-tray button, .fb-pal button', 'The Big One'); await h.press('.run-ride [data-action="ride"]'); await h.key(' ')
    for (let i = 0; i < 160; i++) { await h.step(0.25); const says = (await h.text('.b-news')).match(/Bruno (breaks out|is out)[^.]*/)?.[0] ?? ''; if (says && !said.some((x) => x.startsWith(says.slice(0, 12)))) said.push(`${says} (after ${i / 4} s)`); if (says.includes('is out')) break }
    await h.page.evaluate((t) => { document.body.dataset.said = t; const e = document.createElement('p'); e.id = 'said'; e.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;margin:0;padding:6px 10px;background:#fff;color:#123;font:14px sans-serif'; e.textContent = t; document.body.append(e) }, said.join(', then ') || 'nothing of Bruno for 40 s')
  }, reads: '#said', part: '.b-bar, #said' },
  ...Object.fromEntries((['C743', 'C752'] as const).flatMap((game, i): [string, Look][] => [
    [`8${'ad'[i]}`, { game, does: async (h) => { await h.stops(); await h.page.evaluate(() => (window as Hooked).__areas!.enter('landing' as never)); await h.step(2); await h.tray('garden'); await h.press('.ar .tools .gd button, .ar .tools button', /^Wall/); await h.page.mouse.move(600, 330); await h.step(1); await h.page.mouse.move(640, 360); await h.step(2) }, reads: '.ar .tip, .ar .tools' }],
    [`8${'be'[i]}`, { game, does: async (h) => { await h.stops(); await h.page.evaluate(() => (window as Hooked).__areas!.enter('landing' as never)); await h.step(2); await h.tray('animals', 'young') }, reads: '.ar .tools .sub:first-of-type, .ar .tools .brood, .ar .tools [data-a="hide"]', part: '.ar .tools' }],
  ])),
  '12a': { game: 'D138', does: async (h) => { await h.stops(); await h.tray('animals', 'animals'); await h.press('.ar .tools .tile', 'Nell'); await h.waits('.ar .just .room', 40) }, reads: '.ar .just', part: '.ar .just' },
  // In the hand for a photographer who wants him beside Daisy.
  '12b': { game: 'D377', does: async (h) => { await h.stops(); await h.card('Bruno'); await h.press('.run-animal [data-action="move"]'); await h.waits('.ar .just .room', 40) }, reads: '.ar .just', part: '.ar .just' },
  // On the field with the raptors: a square of it that none of its named ones stands on.
  '11': { game: 'C458', does: async (h) => { await h.stops(); await h.on('safari1@3,3', zoneCells('C458', (a) => a.ranges.some((r) => r.pack), 'range')) }, reads: '.ar .card', part: '.ar .card' },
  '13': { game: 'C254', does: async (h) => { await h.stops(); await h.tray('rides') }, reads: '.b-news, .fb-pal', part: '.b-bar, .fb-pal' },
  '16': { game: 'B482', does: async (h) => { await h.stops(); await h.tray('animals'); await h.step(4) }, reads: '.fb-pal', part: '.fb-pal' },
  '19': { game: 'C529', does: async (h) => { await h.stops(); await h.book('guests') }, reads: '.b-win .b-short', part: '.b-win' },
  '21': { game: 'C667', does: async (h) => { await h.stops(); await h.book('guests'); await h.step(2); await h.press('.b-win .b-short', 'Too far'); await h.step(3) }, reads: '.b-win .b-short, .ar .tools .tile.on, .ar .tools .dp-tile.on, .ar .tools .on', part: '.b-bar, .b-win, .ar .tools' },
  '22b': { game: 'C467', does: async (h) => { await h.stops(); await h.on('townroad1@1,5', zoneCells('C467', (a) => a.id.startsWith('townroad'), 'station')) }, reads: '.ar .card', part: '.ar .card' },
  '22c': { game: 'B437', does: async (h) => { await h.stops(); await h.tray('houses'); await h.press('.fb-pal button', 'Viewing tower'); const p = zooOf(keptGame('boat-in/games', 'B437')).park.pens.find((x) => x.name === 'Greta')!, at = await h.page.evaluate((c) => (window as Hooked).__run!.screenAt(c), penEnds(p).front); if (at) { await h.page.mouse.move(at.x - 4, at.y); await h.page.mouse.move(at.x, at.y); await h.step(1) } }, reads: '.run-hand, .fb-hand' },
  '25e': { game: 'B551', does: async (h) => { await h.stops(); await h.book('inbox') }, reads: '.b-win .b-letter', part: '.b-win' },
  '6': { game: 'C64', does: async (h) => { await h.stops(); await h.book('guests') }, reads: '.b-win .b-short', part: '.b-win' },
  '2': { game: 'D50', does: async (h) => { await h.stops(); await h.press('.b-bar [data-b="book:menu"]'); await h.press('.b-win [data-b="handbook"]'); await h.step(1); await h.press('button, a, summary', /zoo.s last year/); await h.step(1) }, reads: '.handbook li, .hb li, [class*="handbook"] li', part: '[class*="handbook"]' },
  '18': { game: 'D75', does: async (h) => { await h.stops(); await h.book('inbox'); await h.press('.b-win .b-letter > button', 'You keep'); await h.press('.b-win .b-letter.open .acts button', /Close the zoo/); await h.step(1); await h.press('.run-leave .go'); await h.step(0.4); const m = await h.page.evaluate(() => { const x = (window as Hooked).__run?.run().move?.moved; return x ? [x.cashM, x.councilM] as const : null }); await h.page.evaluate((says) => { const e = document.createElement('p'); e.textContent = says; document.querySelector('.run-leave')?.append(e) }, m ? `(On the card after it: $${landingOf(m[0], m[1]).startM.toFixed(1)}M)` : '') }, reads: '.run-leave', part: '.run-leave', asIs: true },
}
