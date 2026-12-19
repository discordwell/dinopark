/**
 * 07 step 10's check for the island's screen (core sixteen, step 3): one named scripted player of 07 section 20 played
 * from the landing to the cut through `islandClick` alone, with what the screen must read after each month's clicks
 * and after its end. The island lane's check runs the same clicks through its own screen and compares what it draws
 * with these readings. The player's clicks are its own (src/core/island/players.ts, sim.mjs's); the zoo is today's for
 * that player and seed (`zooSourceLive`), or another `ZooSource`.
 */
import type { IslandPlayer } from '../data/islandPlayers.ts'
import { playIsland, type IslandGame, type ZooSource } from '../island/play.ts'
import { planMonth } from '../island/players.ts'
import type { Island, IslandAct, IslandCut, ZoneIndex } from '../island/state.ts'
import { islandClick, islandView, type IslandView, type TopBar, type ZoneBuilt } from '../island/view.ts'
import { zooSourceLive } from '../island/zoo.ts'

/** One zone of ours as the screen reads it: its setting, its sign's counts and keep, its chip, what stands in it. */
export interface ZoneReading {
  readonly zone: ZoneIndex
  readonly setting: string
  readonly prey: { readonly kind: string; readonly n: number } | null
  readonly pack: { readonly kind: string; readonly n: number; readonly red: number } | null
  readonly keep: number | null
  /** The chip's number, or null before the zone has held animals a month. */
  readonly rating: number | null
  readonly pens: number
  readonly built: ZoneBuilt
}

/** What the screen reads at one moment: the top bar, the money, and each zone of ours. */
export interface ScreenReading {
  readonly month: number
  readonly cashM: number
  readonly guests: number
  readonly wanted: number
  readonly beds: number
  readonly bar: TopBar
  readonly zones: readonly ZoneReading[]
  readonly cut: IslandCut | null
}

export interface PlayedMonth {
  /** The player's clicks this month, in order (each one the screen makes), and the screen after them. */
  readonly clicks: readonly IslandAct[]
  readonly afterClicks: ScreenReading
  /** The screen after the month's end; null in the month the day was cut by a click. */
  readonly afterEnd: ScreenReading | null
}

export interface PlayedToTheCut {
  readonly player: IslandPlayer
  readonly seed: number
  readonly landed: ScreenReading
  readonly months: readonly PlayedMonth[]
  readonly game: IslandGame
}

export function readingOf(v: IslandView): ScreenReading {
  return {
    month: v.month,
    cashM: v.cashM,
    guests: v.guests,
    wanted: v.wanted,
    beds: v.beds,
    bar: v.bar,
    cut: v.cut ? { month: v.cut.month, by: v.cut.by } : null,
    zones: v.zones.flatMap((z) => (z.land === 'ours' && z.open && z.built ? [{
      zone: z.zone,
      setting: z.open.setting,
      prey: z.open.sign?.prey ? { kind: z.open.sign.prey.kind, n: z.open.sign.prey.n } : null,
      pack: z.open.sign?.pack ? { kind: z.open.sign.pack.kind, n: z.open.sign.pack.n, red: z.open.sign.pack.red } : null,
      keep: z.open.sign?.keep?.n ?? null,
      rating: z.open.chip?.rating ?? null,
      pens: z.pens.length,
      built: z.built,
    }] : [])),
  }
}

/** A named player on a seed, from the landing to the cut, through islandClick alone, with the screen read each month. */
export function playToTheCut(player: IslandPlayer, seed: number, source: ZooSource = zooSourceLive(player, seed)): PlayedToTheCut {
  const game = playIsland(player, seed, source)
  let island = game.landed
  const months: PlayedMonth[] = []
  for (const clicks of game.clicks) {
    for (const c of clicks) {
      const r = islandClick(island, c)
      if (!r.ok) throw new Error(`${player} seed ${seed} month ${island.month}: ${JSON.stringify(c)} refused (${r.refusal.code})`)
      island = r.island
    }
    const afterClicks = readingOf(islandView(island))
    if (island.cut) { months.push({ clicks, afterClicks, afterEnd: null }); break }
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) throw new Error(`${player} seed ${seed} month ${island.month}: the month's end refused (${e.refusal.code})`)
    island = e.island
    months.push({ clicks, afterClicks, afterEnd: readingOf(islandView(island)) })
  }
  return { player, seed, landed: readingOf(islandView(game.landed)), months, game }
}

/**
 * 07 step 11's check (core sixteen, step 4): after the morning the same player plays on through islandClick, its own
 * clicks each month, until the mammoths land or `monthsMost` months pass. Returns the island and the clicks made.
 */
export function playOnAfterTheMorning(player: IslandPlayer, morning: Island, monthsMost = 12): { readonly island: Island; readonly clicks: readonly (readonly IslandAct[])[] } {
  if (!morning.morning) throw new Error('playOnAfterTheMorning: the morning has not come')
  let island = morning
  const clicks: IslandAct[][] = []
  for (let m = 0; m < monthsMost && !(island.ice.asked !== null && island.ice.landed != null); m++) {
    const made: IslandAct[] = []
    for (const a of planMonth(player, island)) {
      const r = islandClick(island, a)
      if (r.ok) { island = r.island; made.push(a) }
    }
    clicks.push(made)
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) throw new Error(`the month's end after the morning refused (${e.refusal.code})`)
    island = e.island
  }
  return { island, clicks }
}
