/**
 * What a player of the first half is shown, frame by frame, as values: every string and every picture
 * that stands for a rule, each with the id of the place it came from (the advisor's line by its table
 * and key, a letter's sentence, a palette tile, a sign). The words check (src/game/app/words.test.ts)
 * walks scripted players through the run with this eye and holds what it saw against the table of coined
 * words and pictures (src/core/data/words.ts). Addendum 16 (5), R144 (3): "make it a check, not a habit".
 *
 * It reads the same values the screen draws (fbFrame, the flow's beat and `said`, the gate signs, the
 * hand's preview) and words them from the same tables (fbWords.ts, advisor.ts, SECTIONS). Where the screen
 * chooses among the advisor's lines it does so in src/game/builder/fbScreen.ts, which needs the DOM: the
 * order of that choice is copied here, and words.md lists it among the check's holes.
 */
import { OWNER_LINES } from '../data/advisor.ts'
import { ROUNDS, SECTIONS, type SectionId } from '../data/frontBack.ts'
import type { Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { parkOpen } from '../frontback/morning.ts'
import { TURNS, buildingById, isLane, isPath, penById, type FbPark, type Turn } from '../frontback/park.ts'
import { STAR_ROUND, weaponsHeld, weaponsNeeded, type Lack } from '../frontback/rules.ts'
import { iceAge, type Part } from '../frontback/view.ts'
import { maxXOf } from '../frontback/park.ts'
import { ARMOURY, ICE_AGE, MOVE } from '../data/frontBack.ts'
import type { Flow } from './fbFlow.ts'
import { FB_IDLE, fbFrame, fitsOf, fitsTurned, letterNote, lostLines, ownerMoment, saleSign, sectionsOpening, shownGain, tileTitle, viewsSpoiled, towerCard, towersOpened, type FbFrame, type Held } from './fbView.ts'
import {
  ARMOURY_WORD, BROKEN_LABEL, BUTTON, BY_DAY, FITS_NOWHERE, FITS_TURNED, FORECAST, GUESTS_A_DAY, HERD_NAME, ICE_AGE_LETTER, ICE_AGE_PART, LACK_FIRST, LACK_LABEL,
  LAND_FIRST, LANDED_CARD, LANES_LAID, LAST_CARD, LAST_NIGHT, LETTER, MEND_BOWL, MEND_NOW, MEND_PATH, MENDS_IN, MET_LATE, MORNING_LINE, OPEN_FIRST, OPEN_RUN_LEFT, OPEN_STRIP, PART_NAME, PER_DAY, STAKE_NO_ROOM,
  STAMP, THREAT_FIRST, THREAT_NAME, TOWER_OPENS, animalName, ticketOf,
} from './fbWords.ts'

/** One string on screen and where it came from (`advisor:LACK_FIRST.bowl`, `letter:says`, `palette:name`...). */
export interface ShownText {
  readonly id: string
  readonly text: string
}

/** One picture that stands for a rule, by the mark the view names (`pennant.bowl`, `asset:prop.sign.scene`...), and where it is drawn. */
export interface ShownMark {
  readonly id: string
  readonly mark: string
}

/** One frame as a player sees it. */
export interface Glimpse {
  /** The round the frame belongs to: the park's, or on a verdict card the round the card decides. */
  readonly round: number
  /** The frame's place in the walk, counted from 0: what was shown earlier has a smaller number. */
  readonly frame: number
  /** The night is ahead or behind: the cut has come (the morning after and the open park). */
  readonly cut: boolean
  readonly texts: readonly ShownText[]
  readonly marks: readonly ShownMark[]
}

/**
 * What the eye remembers between frames, as fbScreen.ts does: the owner's lines said, the lacks named
 * on a sign, the park the last frame drew (the owner's moments are arrivals), the round whose lanes were
 * laid, and the morning's first frame.
 */
export interface Eye {
  readonly frame: number
  readonly ownerSaid: ReadonlySet<string>
  /** `shown`: its line has stood (it waits while a part is in hand, and behind a lack's first line: fbScreen's). */
  readonly owner: { readonly moment: keyof typeof OWNER_LINES; readonly pens: number; readonly day: number; readonly shown: boolean } | null
  readonly lacksSaid: ReadonlySet<Exclude<Lack, null>>
  /** `shown`: its line has stood on screen; one another line kept off it is named again at the next part (fbScreen's). */
  readonly intro: { readonly lack: Exclude<Lack, null>; readonly name: string; readonly park: FbPark; readonly shown: boolean } | null
  readonly before: FbPark | null
  readonly lanesFor: number
  /** The tickets and the lit ground already read for a part in a round, so each is read once. */
  readonly handsRead: ReadonlySet<string>
  /** Columns became ours since the last day ran: washed gold (fbScreen's freshColumns). */
  readonly fresh: boolean
  /** When the open park was first built in: its day and the parts staked then (fbScreen's openAt). */
  readonly openAt: { readonly day: number; readonly staked: number } | null
  /** The threat meter's last reading and whether its first move has been said (fbScreen's threatAt, firstSaid). */
  readonly threatAt: number | null
  readonly threatSaid: boolean
  /** Whether the advisor's word on the first land for sale has been said (fbScreen's firstSaid 'land'). */
  readonly landSaid: boolean
  /** Whether the Ice Age's sentence has been said: its palette tile waits for it while nothing is staked (fbScreen's iceAgeSaid). */
  readonly iceAgeSaid: boolean
}

export const FRESH_EYE: Eye = { frame: 0, ownerSaid: new Set(), owner: null, lacksSaid: new Set(), intro: null, before: null, lanesFor: -1, handsRead: new Set(), fresh: false, openAt: null, threatAt: null, threatSaid: false, landSaid: false, iceAgeSaid: false }

/** Collects one frame's texts and marks. */
class Sheet {
  readonly texts: ShownText[] = []
  readonly marks: ShownMark[] = []
  say(id: string, text: string | null | undefined): void {
    if (text) this.texts.push({ id, text })
  }
  draw(id: string, mark: string): void {
    this.marks.push({ id, mark })
  }
}

const money = (m: number): string => `$${m.toFixed(1)}M`


/** The gate signs over the pens and the pictures they carry (art/signs' board: stars, empty sockets, the pennant, the broken board). */
function signs(sheet: Sheet, frame: FbFrame): void {
  for (const s of frame.signs) {
    sheet.say('sign:name', s.name)
    sheet.draw('sign', 'asset:prop.sign.gate')
    if (s.broken) {
      sheet.draw('sign', 'board.broken')
      if (s.lack) sheet.draw('sign', `pennant.${s.lack}`)
      continue
    }
    if (s.stars > 0) sheet.draw('sign', 'stars')
    if (s.stars < 3) sheet.draw('sign', 'sockets')
    if (s.lack) sheet.draw('sign', `pennant.${s.lack}`)
    // R148: a tower stands in place of the pen's platform, its roof badge the mark (art/zoo); no scene banner.
    if (s.tower !== null) sheet.draw('plan', 'asset:platform.tower')
  }
}

/** The things standing in the park that the plan draws as a picture of a rule (fbScene's fbEntities and fbScreen's marks). */
function plan(sheet: Sheet, park: FbPark, fresh: boolean): void {
  if (park.plots.length > 0) sheet.draw('plan', 'asset:prop.plot')
  if (park.fallen.length > 0) sheet.draw('plan', 'wreath')
  if (park.buildings.some((b) => b.kind === 'station' && b.armoury)) sheet.draw('plan', 'station.armoury')
  if (park.kind.some((k) => isLane(k))) sheet.draw('plan', 'lane.brown')
  if (park.kind.some((k) => isPath(k))) sheet.draw('plan', 'path.pale')
  // The room the player sits in glows purple (fbScene's occupiedGlow); the ground beyond the parcel is shaded.
  sheet.draw('plan', 'glow.room')
  if (ROUNDS[Math.min(park.round, ROUNDS.length - 1)]!.maxX < ROUNDS.at(-1)!.maxX) sheet.draw('plan', 'land.shaded')
  // Columns that just became ours are washed gold until the next day runs (fbScreen's freshColumns).
  if (fresh) sheet.draw('plan', 'land.fresh')
}

/**
 * The mammoths' gate sign (fbScene's herdEntities: the name, its stars and the pennant as a pen's) and core's
 * open grounds on the test parks, a board at each gate with its name and head, the hammer while broken
 * (fbScreen's groundSigns).
 */
function herdAndGrounds(sheet: Sheet, park: FbPark): void {
  const herd = park.herd ? reading(park).herd : null
  if (herd) {
    sheet.say('plan:herd', HERD_NAME)
    sheet.draw('sign', 'asset:prop.sign.gate')
    if (herd.stars > 0) sheet.draw('sign', 'stars')
    if (herd.stars < 3) sheet.draw('sign', 'sockets')
    if (herd.lack) sheet.draw('sign', `pennant.${herd.lack}`)
  }
  for (const g of park.grounds) {
    sheet.say('ground:name', g.name)
    sheet.say('ground:head', String(g.head))
    if (park.broken.includes(g.id)) sheet.draw('ground', 'hammer')
  }
}

/** The strip at the top, while the build or a day is on (fbScreen's drawStrip and drawOpenStrip). */
function strip(sheet: Sheet, frame: FbFrame, park: FbPark, building: boolean): void {
  if (parkOpen(park)) {
    const p = iceAge(park)
    const left = p.parts.length - p.staked
    sheet.say('strip:title', p.landed ? OPEN_STRIP.landedTitle : OPEN_STRIP.title)
    sheet.say('strip:says', p.landed ? OPEN_STRIP.landedSays : p.closed ? OPEN_STRIP.closed(p.staked) : left > 0 ? (p.corners.length === 0 ? OPEN_STRIP.noRoom : OPEN_STRIP.left(left)) : `${OPEN_STRIP.lands} ${p.landsOn}.`)
    sheet.say('strip:tile', p.landed ? OPEN_STRIP.best : left > 0 && !p.closed ? OPEN_STRIP.partsLeft : OPEN_STRIP.landsDay)
    sheet.say('strip:unit', building ? `${PER_DAY}, ${FORECAST}` : PER_DAY)
    sheet.draw('strip', p.landed ? 'guests' : 'asset:prop.plot')
    return
  }
  const L = LETTER[frame.party]
  sheet.say('strip:from', L.from)
  sheet.say(`letter:${frame.party}`, L.says)
  sheet.say('strip:guests', `${frame.bar.counted} / ${frame.bar.demand}`)
  sheet.say('strip:unit', building ? `${PER_DAY}, ${FORECAST}` : PER_DAY)
  sheet.say('strip:date', `BY DAY ${frame.bar.deadline}`)
  sheet.draw('strip', `seal.${frame.party}`)
  sheet.draw('strip', 'guests')
}

/** The palette, the money and the day's button, in the build (drawPalette, drawCash). */
function palettePanel(sheet: Sheet, frame: FbFrame, park: FbPark, held: Held | null, iceAgeSaid: boolean): void {
  for (const t of frame.palette) {
    sheet.say('palette:name', t.name)
    sheet.say('palette:title', t.part.type === 'pen' ? tileTitle(t.part.species) : t.name)
    sheet.say('palette:price', money(t.priceM))
    if (t.hinted) sheet.draw('palette', 'tile.wanted')
  }
  if (frame.stake && (!frame.stake.first || iceAgeSaid)) {
    sheet.say('palette:stake', ICE_AGE_PART)
    sheet.say('palette:stake.title', frame.stake.noRoom ? STAKE_NO_ROOM : ICE_AGE_PART)
    sheet.draw('palette', 'asset:prop.plot')
  }
  if (held) {
    sheet.say('palette:turn', BUTTON.turn)
    sheet.draw('palette', 'turn')
  }
  sheet.say('cash', money(frame.bar.cashM))
  // R148: the threat meter from the first pen, its name cast on the dial.
  if (frame.threat !== null) {
    sheet.say('cash:threat', THREAT_NAME)
    sheet.draw('cash', 'gauge.threat')
  }
  // In the open park the button counts to the day the mammoths land, and says the parts left before that (drawCash).
  const ice = parkOpen(park) ? iceAge(park) : null
  const to = ice === null ? frame.bar.deadline : ice.landsOn
  sheet.say('cash:run', `${BUTTON.runDay} ${frame.bar.day + 1}${to === null ? '' : ` of ${to}`}`)
  if (ice && ice.landsOn === null && !ice.landed && ice.next !== null) sheet.say('cash:left', OPEN_RUN_LEFT(ice.parts.length - ice.staked))
}

/** The picture beside the advisor's need line (fbScreen's needPic). */
function needPicture(sheet: Sheet, frame: FbFrame): void {
  const need = frame.need
  if (need.kind === 'bowl' || need.kind === 'eye' || need.kind === 'path') sheet.draw('advisor', `pennant.${need.kind}`)
  else if (need.kind === 'section') sheet.draw('advisor', 'stamp.section')
  else if (need.kind === 'mend') sheet.draw('advisor', 'hammer')
}

/**
 * The eye's memory of the owner's lines and the lacks named, moved on by one frame of `park` as fbScreen.ts
 * moves its own on every draw, whatever the beat: a moment is an arrival read against the last frame drawn.
 */
function remember(eye: Eye, park: FbPark, frame: FbFrame, held: Held | null, building: boolean): Eye {
  const moment = ownerMoment(park, eye.before)
  let owner = eye.owner
  const ownerSaid = new Set(eye.ownerSaid)
  if (moment && !ownerSaid.has(moment) && owner?.moment !== moment) owner = { moment, pens: park.pens.length, day: park.day, shown: false }
  if (owner?.shown && (park.pens.length !== owner.pens || held !== null || park.day !== owner.day)) {
    ownerSaid.add(owner.moment)
    owner = null
  }
  let intro = eye.intro
  const lacksSaid = new Set(eye.lacksSaid)
  if (intro && intro.park !== park) {
    if (intro.shown) lacksSaid.add(intro.lack)
    intro = null
  }
  if (!intro && building && park.attack === null) {
    const first = frame.signs.find((x) => x.lack !== null && !lacksSaid.has(x.lack))
    if (first?.lack) intro = { lack: first.lack, name: first.name, park, shown: false }
  }
  return { ...eye, ownerSaid, owner, lacksSaid, intro }
}

/** The open park's first build, until a part is marked or a day runs: the advisor's line is the project's (fbScreen's openFirst). */
const openFirst = (f: Flow, eye: Eye): boolean =>
  f.beat.kind === 'build' && parkOpen(f.park) && eye.openAt !== null && eye.openAt.day === f.park.day && eye.openAt.staked === f.park.plots.length

/**
 * The advisor's one line in the build, the first that applies, in fbScreen's order: the morning's line,
 * a lack's first time on a sign where the owner's raptor or tower line comes with it, the owner's line (none while
 * a part is in hand), the held part fitting nowhere, a lack's first time on a sign, the Ice Age's sentence,
 * no room beside the stakes, a broken pen's need, the one need. True when the line said is the lack's first.
 */
function advisorLine(sheet: Sheet, f: Flow, frame: FbFrame, eye: Eye, held: Held | null, nowhere: string | null): 'intro' | 'owner' | 'ice-age' | null {
  const park = f.park
  const need = frame.need
  const mending = need.kind === 'bowl' || need.kind === 'path' ? frame.signs.find((x) => x.pen === need.pen && x.broken) : undefined
  const morning = f.steps.at(-1)?.kind === 'night'
  // fbScreen's introFirst: a lack's first line stands a beat before the owner's raptor or tower line that comes with it.
  const introFirst = eye.intro !== null && !eye.intro.shown && (eye.owner?.moment === 'expect' || eye.owner?.moment === 'tower')
  const intro = (i: NonNullable<Eye['intro']>): 'intro' => {
    sheet.say(`advisor:LACK_FIRST.${i.lack}`, LACK_FIRST[i.lack](i.name))
    sheet.draw(`advisor:LACK_FIRST.${i.lack}`, `pennant.${i.lack}`)
    return 'intro'
  }
  if (morning && park.broken.length > 0) sheet.say('advisor:MORNING_LINE', MORNING_LINE)
  else if (introFirst) return intro(eye.intro!)
  else if (eye.owner && held === null) {
    sheet.say(`advisor:OWNER_LINES.${eye.owner.moment}`, OWNER_LINES[eye.owner.moment])
    return 'owner'
  } else if (nowhere) sheet.say('advisor:FITS', nowhere)
  else if (eye.intro) return intro(eye.intro)
  else if (frame.stake?.first && held === null) {
    sheet.say('advisor:ICE_AGE_LETTER', ICE_AGE_LETTER)
    sheet.draw('advisor:ICE_AGE_LETTER', 'asset:prop.plot')
    return 'ice-age'
  } else if (openFirst(f, eye) && frame.stake && held === null) {
    sheet.say('advisor:OPEN_FIRST', OPEN_FIRST(ICE_AGE.parts.length - park.plots.length))
    sheet.draw('advisor:OPEN_FIRST', 'asset:prop.plot')
  } else if (frame.stake?.noRoom && held === null) sheet.say('advisor:STAKE_NO_ROOM', STAKE_NO_ROOM)
  else if (mending) sheet.say(`advisor:MEND_${need.kind === 'path' ? 'PATH' : 'BOWL'}`, (need.kind === 'path' ? MEND_PATH : MEND_BOWL)(mending.name))
  else {
    sheet.say(`advisor:NEED_LINE.${need.kind}${need.kind === 'section' ? `.${need.section}` : need.kind === 'animal' && need.scene ? '.scene' : ''}`, frame.line)
    needPicture(sheet, frame)
  }
  return null
}

/** The hand over the click the player makes: its ghost's stars and the change in guests, its lines, the routes' prices (fbScreen's handObject). */
function handOver(sheet: Sheet, park: FbPark, action: Action): void {
  const pr = preview(park, action)
  if (!pr.ok) return
  if (action.type === 'stake') return
  if (pr.stars !== null) {
    if (pr.stars > 0) sheet.draw('hand', 'stars')
    if (pr.stars < 3) sheet.draw('hand', 'sockets')
  }
  const gain = shownGain(park, pr)
  sheet.say('hand:guests', `${gain.guests >= 0 ? '+' : ''}${gain.guests}`)
  if (gain.ticket) sheet.say('hand:shut', gain.ticket)
  const opens = towersOpened(park, pr)[0]
  if (opens !== undefined) sheet.say('advisor:TOWER_OPENS', TOWER_OPENS(opens === park.nextId ? null : penById(park, opens)?.name ?? null))
  sheet.draw('hand', 'hand.delta')
  if (pr.laid.path.length) sheet.draw('hand', 'path.pale')
  if (pr.laid.lane.length) sheet.draw('hand', 'lane.brown')
  if (pr.feeds.length) sheet.draw('hand', 'line.gold')
  if (park.round >= STAR_ROUND.unspoilt && (pr.spoiledBy.length || viewsSpoiled(park, pr, action.type === 'move' ? action.id : null).length)) sheet.draw('hand', 'line.red')
}

/** The held thing an action is the click of, for its tickets and lit ground. */
function heldOf(action: Action): Held | null {
  if (action.type === 'pen') return { kind: 'part', part: { type: 'pen', species: action.species, fence: action.fence } satisfies Part }
  if (action.type === 'building') return { kind: 'part', part: { type: 'building', kind: action.kind } satisfies Part }
  if (action.type === 'move') return { kind: 'moving', id: action.id }
  if (action.type === 'stake') return { kind: 'stake' }
  return null
}

/** The click of `held` at `corner`, turned `turn` (fbView's heldAction, with the stake's own). */
const clickOf = (held: Held, corner: number, turn: Turn): Action =>
  held.kind === 'part'
    ? held.part.type === 'pen' ? { type: 'pen', species: held.part.species, fence: held.part.fence, corner, turn } : { type: 'building', kind: held.part.kind, corner, turn }
    : held.kind === 'moving' ? { type: 'move', id: held.id, corner, turn } : { type: 'stake', corner }

/**
 * A part held over the site before it goes down: the ground it fits lit, and each refusal's red ticket
 * the pointer would meet over the rest, read once per part and round (a player moves the pointer over
 * much of the site before a click).
 */
function heldOver(sheet: Sheet, park: FbPark, held: Held, turn: Turn): string | null {
  const fits = fitsOf(park, held, turn)
  if (fits.length) sheet.draw('hand', 'fits.lit')
  const tickets = new Set<string>()
  for (let corner = 0; corner < park.kind.length; corner += 1) {
    const pr = preview(park, clickOf(held, corner, turn))
    if (!pr.ok) tickets.add(ticketOf(pr.refusal, park, held.kind === 'stake'))
  }
  for (const t of tickets) sheet.say('hand:ticket', t)
  if (tickets.size) sheet.draw('hand', 'ticket.red')
  if (fits.length > 0) return null
  const name = held.kind === 'stake' ? ICE_AGE_PART : held.kind === 'part' ? (held.part.type === 'pen' ? animalName(held.part.species) : PART_NAME[held.part.kind as keyof typeof PART_NAME]) : animalName(penById(park, held.id)?.species ?? 'stegosaurus')
  return fitsTurned(park, held, turn) ? FITS_TURNED(name) : FITS_NOWHERE(name)
}

/** A standing pen's or building's card, opened by a click on it (fbScreen's drawCard). */
function card(sheet: Sheet, park: FbPark, frame: FbFrame, id: number): void {
  const pen = penById(park, id)
  if (pen) {
    const sign = frame.signs.find((s) => s.pen === id)
    sheet.say('card:name', pen.name)
    if (sign?.broken) {
      sheet.say('card:broken', BROKEN_LABEL)
      sheet.draw('card', 'hammer')
      const row = frame.mends.find((r) => r.pen === id)
      if (row?.days !== null && row?.days !== undefined) {
        sheet.draw('card', 'hammer.days')
        sheet.say('card:mends', MENDS_IN(row.days))
      }
      if (row && row.need === null) sheet.say('card:mend', `${MEND_NOW} ${money(row.priceM)}`)
    } else {
      if ((sign?.stars ?? 0) > 0) sheet.draw('card', 'stars')
      if ((sign?.stars ?? 0) < 3) sheet.draw('card', 'sockets')
    }
    if (sign?.lack) {
      sheet.say('card:lack', LACK_LABEL[sign.lack])
      sheet.draw('card', `pennant.${sign.lack}`)
    }
    // R148: the platform's tower row (fbScreen's towerRow).
    const tc = towerCard(park, id)
    sheet.say('card:tower.sees', tc.sees)
    if (tc.offer) sheet.say('card:tower', `${tc.offer.label} ${money(tc.offer.priceM)}`)
    sheet.say('card:move', money(MOVE.priceM))
    sheet.draw('card', 'move')
    return
  }
  const b = buildingById(park, id)
  if (!b) return
  sheet.say('card:name', `${PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind}${b.armoury ? ` · ${ARMOURY_WORD}${b.weapons > 0 ? ` ${b.weapons}` : ''}` : ''}`)
  if (b.kind === 'station' && park.round >= SECTIONS.s11.round) {
    const price = (b.armoury ? 0 : ARMOURY.certifyM) + Math.max(0, weaponsNeeded(park) - weaponsHeld(park)) * ARMOURY.weaponM
    if (!b.armoury || price > 0) sheet.say('card:certify', `${BUTTON.certify} ${money(price)}`)
  }
  sheet.say('card:move', money(MOVE.priceM))
}

/** The letter, the verdict, the last card and the mammoths' card (fbScreen's drawLetter, drawLast, drawLanded). */
function letterCard(sheet: Sheet, f: Flow): void {
  const b = f.beat
  if (b.kind === 'last') {
    sheet.say('last:title', LAST_CARD.title)
    sheet.say('last:says', LAST_CARD.says)
    sheet.say('last:night', LAST_NIGHT(f.park.fallen.map((x) => x.name)))
    sheet.say('last:unit', GUESTS_A_DAY)
    sheet.say('last:button', LAST_CARD.button)
    sheet.draw('last', 'seals.row')
    for (const r of ROUNDS) sheet.say('last:seal.title', `${LETTER[r.partyId].from}: ${f.park.record.filter((x) => x.round === ROUNDS.indexOf(r)).at(-1)?.met ? 'met' : 'missed'}`)
    return
  }
  if (b.kind === 'landed') {
    sheet.say('landed:title', LANDED_CARD.title)
    sheet.say('landed:says', LANDED_CARD.says)
    sheet.say('landed:unit', GUESTS_A_DAY)
    sheet.say('landed:button', LANDED_CARD.button)
    sheet.draw('landed', 'stars')
    return
  }
  const party = b.kind === 'verdict' ? ROUNDS[b.round]!.partyId : ROUNDS[Math.min(f.park.round, ROUNDS.length - 1)]!.partyId
  const L = LETTER[party]
  sheet.say('letter:from', L.from)
  sheet.say(`letter:${party}`, L.says)
  sheet.draw('letter', `seal.${party}`)
  sheet.draw('letter', 'guests')
  if (b.kind === 'letter') {
    sheet.say(`letter:note.${party}`, letterNote(f.park, party))
    const round = ROUNDS[Math.min(f.park.round, ROUNDS.length - 1)]!
    sheet.say('letter:guests', `${round.guests} ${GUESTS_A_DAY}`)
    sheet.say('letter:date', `BY DAY ${f.park.deadline}`)
    for (const id of sectionsOpening(f.park)) {
      sheet.say(`letter:section.${id}`, SECTIONS[id].text)
      sheet.draw(`letter:section.${id}`, 'stamp.section')
    }
  } else if (b.kind === 'verdict') {
    sheet.say('verdict:guests', `${b.counted} / ${b.demand} ${PER_DAY}`)
    sheet.say(`verdict:stamp.${b.stamp}`, STAMP[b.stamp])
    sheet.draw('verdict', `stamp.${b.stamp}`)
    const moved = b.stamp === 'bridge' || b.stamp === 'late'
    // A copy of the screen's choice of the stamp's under-line (fbScreen.ts drawLetter, `const under`), fed the
    // same beat fields fbGame.ts passes it. The two drift again if either changes its condition or the words it
    // calls; the near miss's stamp did once (MET_LATE came to take `beat.nearMiss`, round seventeen).
    sheet.say('verdict:under', moved ? `${BY_DAY} ${b.byDay}` : b.late && b.nearMiss ? MET_LATE(b.nearMiss) : '')
  }
  sheet.say('letter:button', BUTTON.letter)
}

/**
 * The frame the flow `f` puts on screen, with the click about to be made (`next`, its part in hand and its
 * card open where it has one), and the eye after it.
 */
export function glimpse(f: Flow, eye: Eye, next: Action | null = null): { glimpse: Glimpse; eye: Eye } {
  const sheet = new Sheet()
  const b = f.beat
  let after: Eye = { ...eye, frame: eye.frame + 1 }
  const shownPark = b.kind === 'closing' || b.kind === 'verdict' ? b.shown : f.park
  const frame = fbFrame(shownPark, FB_IDLE)
  const round = b.kind === 'verdict' ? b.round : Math.min(shownPark.round, ROUNDS.length - 1)
  const cut = shownPark.attack !== null
  if (b.kind === 'end') return { glimpse: { round, frame: eye.frame, cut, texts: [], marks: [] }, eye: { ...after, before: shownPark } }
  const held = b.kind === 'build' && next ? heldOf(next) : null
  after = remember(after, shownPark, frame, held, b.kind === 'build')
  if (b.kind === 'build' && parkOpen(f.park) && after.openAt === null) after = { ...after, openAt: { day: f.park.day, staked: f.park.plots.length } }
  // A card (a letter, a verdict, the last card, the mammoths') is read before the park under it is played: the
  // eye reads the card alone, and the park's signs and pictures count from the next frame.
  const grew = eye.before !== null && maxXOf(shownPark) > maxXOf(eye.before)
  after = { ...after, fresh: b.kind === 'day' ? false : after.fresh || grew }
  const carded = b.kind === 'letter' || b.kind === 'verdict' || b.kind === 'last' || b.kind === 'landed'
  if (carded) letterCard(sheet, f)
  else {
    strip(sheet, frame, shownPark, b.kind === 'build')
    signs(sheet, frame)
    plan(sheet, shownPark, after.fresh)
    for (const line of lostLines(shownPark)) sheet.say('plan:lost', line)
    herdAndGrounds(sheet, shownPark)
  }
  // A word the advisor said a moment ago (a star earned, the day's end) stands over whatever comes.
  if (f.said) sheet.say(f.said.text.startsWith('Day ') ? 'react:day' : 'react:STAR_EARNED', f.said.text)
  if (b.kind === 'day' && b.waiting) {
    // The breakout's card: the bell, the animal and its name, the two answers with their bills (drawSiren).
    sheet.draw('siren', 'bell')
    sheet.say('siren:name', penById(f.park, b.waiting.pen)?.name)
    for (const a of b.waiting.answers.slice(0, 2)) sheet.say('siren:answer', `${a.rounds === 'stun' ? BUTTON.stun : BUTTON.lethal} -${money(a.billM)}`)
  }
  if (b.kind === 'build') {
    // Series A: the lab's lanes drawn being laid, with the advisor's word for them.
    if (f.park.round === STAR_ROUND.kept && after.lanesFor !== f.park.round) {
      after = { ...after, lanesFor: f.park.round }
      const reached = reading(f.park).pens.filter((p) => p.kept).map((p) => p.pen.name)
      if (reached.length) sheet.say('advisor:LANES_LAID', LANES_LAID(reached))
      sheet.draw('advisor:LANES_LAID', 'lane.brown')
    }
    palettePanel(sheet, frame, f.park, held, after.iceAgeSaid)
    // fbScreen's: the advisor's word on the threat meter's first move after it appears.
    if (frame.threat !== null && after.threatAt !== null && Math.abs(frame.threat - after.threatAt) > 1e-9 && !after.threatSaid) {
      sheet.say('react:THREAT_FIRST', THREAT_FIRST)
      after = { ...after, threatSaid: true }
    }
    // R148: the land for sale, its SALE board and price on the map (drawSale), the advisor's word the first time,
    // and a refused click's three words on the board.
    const sale = saleSign(f.park)
    if (sale && !held) {
      sheet.draw('plan', 'asset:prop.sign.sale')
      sheet.say('plan:sale', money(sale.priceM))
      if (next?.type === 'land' && sale.refused !== null) sheet.say('plan:sale', sale.refused)
    }
    if (sale && !after.landSaid) {
      sheet.say('react:LAND_FIRST', LAND_FIRST)
      after = { ...after, landSaid: true }
    }
    // One good spot for the part the advisor names, while that part is in hand (fbFrame's `suggested`).
    if (held && next && 'turn' in next && fbFrame(f.park, { held, turn: next.turn, hover: null }).suggested.length) sheet.draw('plan', 'spot.suggested')
    if (frame.needPen !== null) sheet.draw('plan', 'need.mark')
    const showReach = f.park.round >= SECTIONS.s7.round && (frame.need.kind === 'section' && frame.need.section === 's7' || (next?.type === 'building' && next.kind === 'station'))
    if (showReach) sheet.draw('plan', 'reach.station')
    if (f.park.round >= SECTIONS.s14.round && ((frame.need.kind === 'section' && frame.need.section === 's14') || (next?.type === 'building' && next.kind === 'shelter'))) sheet.draw('plan', 'ring.shelter')
    // The card a click opens: a pen's or a station's, for the move, the armoury or the mend made from it.
    if (next && (next.type === 'move' || next.type === 'certify' || next.type === 'mend' || next.type === 'tower')) card(sheet, f.park, frame, next.id)
    // The part in hand: the lit ground and the tickets, once a round for each part; then the hand at the click.
    let nowhere: string | null = null
    if (held && next) {
      const key = `${f.park.round}:${JSON.stringify(held)}:${'turn' in next ? next.turn : 'south'}`
      if (!after.handsRead.has(key)) {
        after = { ...after, handsRead: new Set([...after.handsRead, key]) }
        nowhere = heldOver(sheet, f.park, held, 'turn' in next ? next.turn : TURNS[2]!)
      }
      handOver(sheet, f.park, next)
    }
    const said = advisorLine(sheet, f, frame, after, held, nowhere)
    if (said === 'intro' && after.intro) after = { ...after, intro: { ...after.intro, shown: true } }
    if (said === 'owner' && after.owner) after = { ...after, owner: { ...after.owner, shown: true, day: f.park.day } }
    if (said === 'ice-age') after = { ...after, iceAgeSaid: true }
  }
  after = { ...after, before: shownPark, threatAt: carded ? after.threatAt : frame.threat }
  return { glimpse: { round, frame: eye.frame, cut, texts: sheet.texts, marks: sheet.marks }, eye: after }
}
