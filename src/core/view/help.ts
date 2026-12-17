/**
 * The first-run help line: one plain sentence on every screen saying what to do next, so a person
 * who has read nothing can start and keep going. A pure function of the state, the screens' UI and
 * the controls the shell sees the player using. The regulation's sentence is quoted from the data
 * table, never reworded (R10).
 */
import type { Refusal } from '../../contract/builder.ts'
import type { GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { HOLDS } from '../data/breach.ts'
import { PLACEMENT, REGULATION } from '../data/regulation.ts'
import { checkCommand, describeRefusal } from '../park/commands.ts'

/** What the player plays the first-person half with: keys and the mouse, or the touch controls (src/game/tech/touch.ts). */
export type Controls = 'keys' | 'touch'

/** The first-person lines' words for each kind of controls. */
const WORDS: Readonly<Record<Controls, Readonly<Record<'move' | 'look' | 'use' | 'map' | 'shoot' | 'flare' | 'choose' | 'escape', string>>>> = {
  keys: {
    move: 'W A S D to walk, the mouse to look (click the view to hold the mouse)',
    look: 'look around with the mouse',
    use: 'hold E',
    map: 'hold M for the map',
    shoot: 'click to shoot, F throws a flare',
    flare: 'Throw a flare (F)',
    choose: 'Press 1 to go back and contain the park, or 2 to escape by helicopter.',
    escape: 'Press 2 to escape by helicopter.',
  },
  touch: {
    move: 'the left thumb walks, a drag on the right looks',
    look: 'drag on the right to look around',
    use: 'hold Use',
    map: 'hold Map for the map',
    shoot: 'Fire shoots, Flare throws a flare',
    flare: 'Throw a flare (Flare)',
    choose: 'Tap Contain to go back and contain the park, or Escape to leave by helicopter.',
    escape: 'Tap Escape to leave by helicopter.',
  },
}

/** What the build act still needs before it can open, as an instruction. */
function openStep(refusal: Refusal): string {
  if (refusal.code === 'missing') {
    switch (refusal.what) {
      case 'walk':
        return 'Lay the guest walk: pick Guest walk, then click cells in a line from the visitor center round your pens and back to it.'
      case 'view':
        return 'Pick Viewing platform and click a walk cell beside a pen, so guests can see it.'
      case 'bunker':
        return 'Pick Command bunker and click open ground: the bunker is where your security detail waits.'
      case 'strongpoint':
        return `Pick Strongpoint and click open ground near the walk, at least ${PLACEMENT.strongpointMinCellsFromBunker} cells from the bunker.`
      default:
        return `${describeRefusal(refusal)}`
    }
  }
  if (refusal.code === 'regulation') return `${REGULATION.sentence} Place security stations by the walk; press R to see which cells are covered.`
  if (refusal.code === 'walkNotClosed' || refusal.code === 'walkNotJoined') return 'Bring the guest walk back to the visitor center, one joined cell after another.'
  return describeRefusal(refusal)
}

export function helpLine(state: GameState, ui: ScreenUi, controls: Controls = 'keys'): string {
  const words = WORDS[controls]
  switch (state.act) {
    case 'seed':
    case 'build': {
      const walk = state.walk
      if (walk) {
        return walk.sweetSpot.found
          ? `You found the best spot: walk back to the gate and ${words.use} to leave.`
          : `Walk into the pen to find the best place to watch the animal from (${words.move}).`
      }
      const park = state.park
      if (state.act === 'seed') {
        if (park.visitorCenter === null) return 'Start your park: pick Visitor center on the left and click the south edge of the site.'
        if (park.lab === null) return 'Pick Research lab and click open ground to place it.'
        if (park.pens.length === 0) return 'Pick a starter pen (gallimimus, stegosaurus or dilophosaurus) and click open ground: this is your demo.'
        if (park.views.length === 0) return 'Pick Viewing platform and click a cell right beside your demo pen.'
        if (!state.demoWalked) return "Click 'Walk into the demo pen' to see your animal up close."
        return "Click 'Present the demo' to show investors your demo and raise Series A."
      }
      const check = checkCommand(park, state.risk, { kind: 'openPark' }, state.round)
      if (!check.ok) return openStep(check.refusals[0])
      return "Your park can open: add more if you like (the ratings on the right show the IPO gate), then click 'Open the park'."
    }
    case 'demoDay':
    case 'ipo':
      return 'Read the card, then press its button (or Enter) to go on.'
    case 'operations': {
      const ops = state.ops
      if (ops.alarms.some((a) => a.state.phase === 'loose')) return 'An animal is loose: choose stun or lethal, then press Dispatch on a station to send its team.'
      if (state.walk) return `You are on the deck for the test ride: ${words.look}; it ends when the day does.`
      if (ops.phase.phase === 'day') return 'The day is running: watch the map and answer the siren when a pen breaks out.'
      if (ui.rebuilding) return "Rebuild at full price if you need to, then click 'Back to the console'."
      if (ops.day < ops.lastDay) return ops.day === 0 ? 'Press Start day 1 to open the gates to guests.' : `Press Start day ${ops.day + 1}, or rebuild or book the test ride first.`
      return 'The last day is over: ring the IPO bell.'
    }
    case 'breach': {
      const b = state.breach
      switch (b.phase) {
        case 'bunker':
          return `The animals are out: leave the bunker by its door (${words.move}).`
        case 'crossing':
          return b.relaysOn.every(Boolean)
            ? `Every relay is on: get to the strongpoint (${words.map}).`
            : `Find a relay (${words.map}), stand at it and ${words.use} for ${HOLDS.relaySeconds} seconds; ${words.shoot}, walk into a station to refill and save.`
        case 'atStrongpoint':
          return state.level.ending.containOffered ? words.choose : words.escape
        case 'contain':
          return `${words.flare} into the headline's pen, then ${words.use} at its gate for ${HOLDS.containSeconds} seconds.`
        case 'ended':
          return 'The breach is over.'
      }
      return ''
    }
    case 'ending':
      return "That was your run: read your fate, then press 'Play again'."
  }
}
