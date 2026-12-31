/** Nobody asks for what cannot be found: each thing the zoo's assistant asks for has a click the rules take at that moment, and a place his own line leads to. */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { penById, plotOnOffer } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { settled } from '../running/rounds.ts'
import type { Need } from '../frontback/players.ts'
import { screenAdvice } from './fbView.ts'
import { needAt } from './needAt.ts'
import { NO_ROOM } from './runWords.ts'

it('leads from every ask to where it is done, and the rules take it there', () => {
  const asked = new Map<Need['kind'], number>()
  for (const [seed, player] of [[2, 'optimiser'], [5, 'careless']] as const) {
    let last = ''
    playRunning(seed, player, {
      onTick(run) {
        if (run.tick % 90 !== 0 || run.escape || run.stage !== 'rounds') return
        const park = settled(run), { need, click } = screenAdvice(park), key = `${run.park.day}:${JSON.stringify(need)}`
        if (key === last) return
        last = key
        asked.set(need.kind, (asked.get(need.kind) ?? 0) + 1)
        const at = needAt(park, need)
        if (need.kind === 'save' || need.kind === 'open') return
        if (need.kind === 'no-room') { expect(NO_ROOM(at !== null)).toContain(plotOnOffer(park) ? 'land' : 'sell'); return }
        expect(click, `seed ${seed}, day ${run.park.day + 1}: ${JSON.stringify(need)}`).not.toBeNull()
        expect(act({ ...park, cashM: 1e6 }, click!).ok).toBe(true)
        expect(at).not.toBeNull()
        if (at!.pen !== null) expect(penById(park, at!.pen)).toBeDefined()
        expect(at!.cells.length > 0 || at!.tab !== null).toBe(true)
        // What it names comes into the hand: "A triceratops would bring more guests." picked a tray that stayed shut (player a of 2026-12-30, pressed three times).
        if (need.kind === 'animal') expect(at!.species).toBe(need.species)
        if (need.kind === 'bowl') expect(at!.yardFor).toBe(need.pen)
      },
    })
  }
  expect(asked.size).toBeGreaterThan(2)
}, 120_000)
