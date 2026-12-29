/**
 * The handbook's last stage (handbookSays.ts Stage). It is in no page before the player has been through what it tells of: the island hands it on (src/game/areas/areasGame.ts, by core/areas/frontSeat.ts `hasSeat`,
 * the rule of the sign to walk), it is fetched only then, and no other file of the handbook knows that there is one (app/plainAddress.test.ts, view/spoilers.test.ts).
 */
import { BIG_ONE, MORNING } from '../data/areas.ts'
import { AID } from '../data/breach.ts'
import { JEEP, JOURNEY, WORSE } from '../data/journey.ts'
import { REVOLVER } from '../data/ownHands.ts'
import { PROWLERS } from '../data/prowl.ts'
import { article, inWords, percent, points, share, table, type Stage } from './handbookSays.ts'

const { eyes, ears } = PROWLERS, lit = (metres: number): number => Math.round(metres * eyes.lit)
const left = (how: keyof typeof BIG_ONE.aMonth): number => BIG_ONE.count / BIG_ONE.aMonth[how]

const NIGHT = [
  article('when-it-comes', 'When it comes',
    `The night comes once: from the ${BIG_ONE.from}th month on the island, if animals live in ${BIG_ONE.areas} zones and you have ${BIG_ONE.kinds} kinds of predators. From then on Safety says how long the park has:`,
    table(['Safety', 'Months left'], [`under ${BIG_ONE.safe[0]}`, left('careless')], [`${BIG_ONE.safe[0]} to ${BIG_ONE.safe[1] - 1}`, left('usual')], [`${BIG_ONE.safe[1]} or more`, left('safe')])),

  article('what-opens-the-town-gate', 'What opens the town gate',
    "The night leads through every zone that has animals, the command center's first. In each a sensor keeps the town gate shut until you pull its wires out of the terminal in the room below.",
    `You choose the order, each time between the ${JOURNEY.arms} nearest zones at most. Later ones are worse. In a night of ${inWords(WORSE.open.length)} zones:`,
    table(['Zone', 'Pens that stand open'], ['Second', percent(WORSE.open[1])], ['Third', percent(WORSE.open[2])], ['Fourth', percent(WORSE.open[3])]),
    'With more zones it gets worse more slowly, and the last one is as bad.'),

  article('what-predators-see-and-hear', 'What predators see and hear',
    table(['You', 'Seen from (m)', 'In light', 'Heard from'],
      ['run', eyes.runMetres, eyes.runMetres, `${ears.run.paving}, on grass ${ears.run.grass}`],
      ['stand or walk', eyes.standMetres, lit(eyes.standMetres), `${ears.step.paving}, on grass ${ears.step.grass}`],
      ['crouch', eyes.crouchMetres, lit(eyes.crouchMetres), 'never'],
      ['crouch and keep still', eyes.stillMetres, lit(eyes.stillMetres), 'never']),
    table(['They also hear', 'From (m)'], ['a gate', ears.gate], ['a shot', ears.shot], ['a jeep', JEEP.calls.metres]),
    'They see nothing behind them. Your flashlight shows you only to those in front of it.'),

  article('bites-and-bandages', 'Bites and bandages',
    'One bite hurts you. The next one kills you, or a guard if one is near (never on the roads between zones).',
    `A wound stays until you bandage it. If a zone has ${AID.leastOf} or more security stations, at least one has a bandage, in a white box on the back wall.`,
    'Killed, you start again at one of the last places you reached. What you did before that stays done.'),

  article('guns-and-predators', 'Guns and predators',
    points(
      'The predators are your own. If you have few, the same ones come again.',
      'One shot kills a velociraptor or dilophosaurus, but not in the tail or foot. Large animals cannot be shot dead. Each shot brings the nearest pair.',
      `After about ${inWords(Math.round(PROWLERS.learns.after))} kills in a few minutes they hear shots from ${PROWLERS.learns.shotMetres} m and come from behind.`,
      `Security stations hold a rifle and its rounds, after the first zone at least the ${WORSE.passed.least} nearest to your way.`)),

  article('the-morning-after', 'The morning after',
    points(
      `${share(MORNING.guests).replace(/^./, (c) => c.toUpperCase())} of the guests are still there. For ${MORNING.talkDays} months fewer come, at first ${percent(-MORNING.talk)}.`,
      'Predators with a pen or a name were only stunned. Others you shot are dead, and so are the guards you lost.')),

  article('walking-in-your-park', 'Walking in your park',
    `Only at night with *predators loose* can you be hurt. You have ${REVOLVER.chambers} rounds, and the second bite brings you back. The island loses nothing.`),
] as const

export const NIGHT_STAGE: Stage = { parts: [{ title: 'The night', articles: NIGHT }], more: {} }
