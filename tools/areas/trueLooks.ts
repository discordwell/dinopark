/** Where the four of 2027-01-02 were misled: how each place is come to in the kept game, and what is read there (trueShots.ts). By the number of the report. */
import type { Look } from './trueShots.ts'
import type { Hooked } from './twoRules/harness.ts'

export const LOOKS: Readonly<Record<string, Look>> = {
  '1a': { game: 'D407', does: async (h) => { await h.stops(); await h.book('guests') }, reads: '.b-guests, .b-win .figure, .b-win .figure ~ p', part: '.b-bar, .b-win' },
  '1b': { game: 'C762', does: async (h) => { await h.stops(); await h.book('goals') }, reads: '.b-guests, .b-win .b-goalrow', part: '.b-bar, .b-win' },
  '5a': { game: 'C236', does: async (h) => { await h.stops(); await h.press('.b-shield'); await h.step(1) }, reads: '.run-threatens', part: '.run-threatens' },
  '5b': { game: 'C236', does: async (h) => { await h.stops(); await h.card('Frank') }, reads: '.run-animal', part: '.run-animal' },
  '5c': { game: 'C236', does: async (h) => { await h.stops(); await h.card('Frank'); await h.press('.run-animal [data-action="helps"]', 'Move'); await h.step(1.5) }, reads: '.run-hand, .fb-hand, .fb-edge' },
  '5d': { game: 'C204', does: async (h) => { await h.stops(); await h.page.keyboard.press('Space'); await h.step(6) }, reads: '.b-news' },
  '5e': { game: 'C20', does: async (h) => { await h.stops(); await h.press('.b-shield'); await h.step(1) }, reads: '.run-threatens', part: '.run-threatens' },
  '5f': { game: 'B261', does: async (h) => { await h.stops(); await h.card('Greta') }, reads: '.run-animal', part: '.run-animal' },
  ...Object.fromEntries([['4a', 'D268'], ['4b', 'D290'], ['4c', 'D338'], ['4d', 'D407']].map(([n, game]): [string, Look] => [n!, { game: game!, does: async (h) => { await h.stops(); if (!(await h.press('.wantstrip .it'))) { await h.tray('animals', 'young'); await h.press('.ar .tools [data-a="enter"]'); await h.step(2); await h.tray('animals', 'young'); await h.press('.ar [data-b="want"]') } await h.step(1); await h.press('.breed [data-b="why"][data-v="later"]') }, reads: '.wantstrip, .breed.book .in input, .breed.book .next, .breed.book .row .under', part: '.breed.book' }])),
  '4e': { game: 'D338', does: async (h) => { await h.stops(); await h.tray('animals', 'young') }, reads: '.ar .tools', part: '.ar .tools' },
  '4g': { game: 'D290', does: async (h) => { await h.stops(); await h.page.evaluate(() => (window as Hooked).__areas!.enter('hatchery1@3,3' as never)); await h.step(2); await h.tray('animals', 'animals'); await h.press('.ar .tools .tile[data-a="hold"]', 'riceratops'); await h.step(8) }, reads: '.ar .just', part: '.ar .just' },
  '4f': { game: 'D268', does: async (h) => { await h.stops(); await h.tray('animals', 'animals'); await h.press('.ar .tools .tile[data-a="hold"]', 'riceratops'); await h.step(6) }, reads: '.ar .tip, .ar .just', part: '.ar .just' },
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
}
