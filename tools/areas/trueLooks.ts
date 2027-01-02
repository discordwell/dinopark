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
}
