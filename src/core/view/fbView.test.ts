import { ARMOURY_WHERE, NEED_LINE } from './fbWords.ts'
import { describe, expect, it } from 'vitest'
import { BRIDGE, DAY, FB_SPECIES, ICE_AGE, LAND, ROUNDS, SECTIONS, TOWER } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { H, KIND, TURNS, W, maxXOf, newFbPark, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { morningAfter } from '../frontback/morning.ts'
import { breachesOf, readPark, uncoveredPath, weaponsHeld, weaponsNeeded } from '../frontback/rules.ts'
import { BOWL_MOVE, BUTTON, LETTER, LETTER_NOTE, MEND_PATH, SHUT_LINE, TOWER_MOVE, TOWER_TURN, FITS_CASH, SAVE_LAST, REPEAT_KIND } from './fbWords.ts'
import { followerMove, playFollower } from '../testing/fbPlay.ts'
import { flowRunDay, flowStart } from './fbFlow.ts'
import { advice } from '../frontback/players.ts'
import { gateSigns, iceAge, placing } from '../frontback/view.ts'
import { parkAtRound, playGame } from '../frontback/play.ts'
import { FB_IDLE, armouryOutOfReachM, lostLines, cornerAt, fenceShown, sectionsOpening, fbFrame, fitCorners, fitsKept, fitsOf, fitsTurned, handFrame, heldCorner, ownerMoment, saleSign, shownGain, shownPalette, shutOf, stationSpots, towerCard, towersOpened, towerSpots, towerTurn, towerWay, letterNote, gateRound, screenAdvice, viewsSpoiled, heldPaid, heldPriceM, keptInHand, grantOf, repeatKind, penClickedThrough } from './fbView.ts'
import { threatOf } from '../frontback/threat.ts'
import { parkAtTheCut } from '../testing/referenceParks.ts'
import { nextPart } from '../frontback/iceAge.ts'
import { FB_VIEW } from '../data/fbLook.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { preview, reading } from '../frontback/hand.ts'

describe("the owner's three lines (R118 (5))", () => {
  it('the cloning line belongs to the first look at the animals, before the first pen', () => {
    expect(ownerMoment(newFbPark(4), null)).toBe('clone')
  })

  it('"Personally I recommend..." comes with the first hunters on sale, and not before', () => {
    const park = newFbPark(4)
    const before = { ...park, round: 1, pens: [] }
    expect(ownerMoment(before, null)).toBeNull()
    const huntersRound = Math.min(...Object.values(FB_SPECIES).filter((s) => s.tags.includes('hunter')).map((s) => s.round))
    expect(ownerMoment({ ...park, round: huntersRound, cashM: 100 }, before)).toBe('expect')
  })

  it('"Underwhelmed?" comes when the tyrannosaurus is put in its pen', () => {
    const end = [1, 2, 3, 4, 5, 6].map((s) => playGame(s, 'optimiser').park).find((p) => p.pens.some((x) => x.species === 'tyrannosaurus'))
    expect(end).toBeDefined()
    const before = { ...end!, pens: end!.pens.filter((x) => x.species !== 'tyrannosaurus') }
    expect(ownerMoment(end!, before)).toBe('underwhelmed')
  })

  // Stranger L (docs/play/morning-l, finding Q10 and "Against the design"): on compact's morning, a click on
  // Copper, a dilophosaurus, brought "Underwhelmed? That's apex predators for you." The tyrannosaurus had stood
  // there since the day before; the line is the owner's for its arrival alone.
  it('is not said on a park the tyrannosaurus already stood in, whatever the click', () => {
    const end = [1, 2, 3, 4, 5, 6].map((s) => playGame(s, 'optimiser').park).find((p) => p.pens.some((x) => x.species === 'tyrannosaurus'))!
    expect(ownerMoment(end, null)).toBeNull()
    const clicked = { ...end, cashM: end.cashM - 1 }
    expect(ownerMoment(clicked, end)).toBeNull()
  })
})

describe('the ground a held part fits on', () => {
  it('is every cell of every square the part may be placed on, and no other', () => {
    const park = newFbPark(16)
    const part = { type: 'pen', species: 'triceratops', fence: 'wire' } as const
    const lit = new Set(fitsOf(park, { kind: 'part', part }, 'south'))
    const covered = new Set<number>()
    for (let corner = 0; corner < W * H; corner++) {
      if (act(park, placing(part, corner, 'south')).ok) for (const c of squareCells(corner, 4) ?? []) covered.add(c)
    }
    expect(covered.size).toBeGreaterThan(0)
    expect(lit).toEqual(covered)
  })
  it("has the advisor's one spot inside it, washed gold at least twice as strongly (stranger Y saw no gold square)", () => {
    const park = newFbPark(1)
    const f = fbFrame(park, { ...FB_IDLE, held: { kind: 'part', part: { type: 'pen', species: 'triceratops', fence: 'wire' } } })
    const lit = new Set(fitsOf(park, { kind: 'part', part: { type: 'pen', species: 'triceratops', fence: 'wire' } }, 'south'))
    expect(f.suggested.length).toBeGreaterThan(0)
    expect(f.suggested.every((c) => lit.has(c))).toBe(true)
    expect(FB_VIEW.suggestedOpacity).toBeGreaterThanOrEqual(2 * FB_VIEW.fitsOpacity)
  })
})

// Stranger Y: a second animal of a kind drew far fewer guests and nothing said why.
describe('an animal of a kind the park has, in hand', () => {
  it("is named as the second of its kind with its share of the first one's draw, and a new kind is not", () => {
    let f = flowStart(1)
    while (f.park.pens.length === 0) f = followerMove(f)!
    const first = f.park.pens[0]!.species
    const again = repeatKind(f.park, { kind: 'part', part: { type: 'pen', species: first, fence: 'wire' } })
    expect(again).toEqual({ species: first, nth: 2, share: 0.5 })
    expect(REPEAT_KIND('Triceratops', again!.nth, again!.share)).toBe("A second Triceratops draws 50% of the first's guests: people come for new kinds.")
    const other = (['gallimimus', 'stegosaurus', 'triceratops'] as const).find((s) => s !== first)!
    expect(repeatKind(f.park, { kind: 'part', part: { type: 'pen', species: other, fence: 'wire' } })).toBeNull()
    expect(repeatKind(f.park, null)).toBeNull()
  })
})

describe("s.11's line", () => {
  // Stranger I (278, 280): the advisor quoted s.11 and the armoury was found only inside a station's card.
  it('says where the armoury is certified', () => {
    const line = NEED_LINE.section({ kind: 'section', section: 's11' } as never, () => '')
    expect(line).toContain(SECTIONS.s11.text)
    expect(line).toContain(ARMOURY_WHERE)
  })
})

describe('a part that fits only turned', () => {
  // Stranger I (227, 261, 266): "No room for a tyrannosaurus on our land" stood while a spot fitted, turned.
  it('is told apart from a part that fits nowhere at all', () => {
    // Seed 4 (seed 2 until core eighteen's TOWER.view [5, 7], whose round-three park on seed 2 fits it turned north too).
    const park = parkAtRound(4, 'follower', 3)
    const held = { kind: 'part', part: { type: 'pen', species: 'diplodocus', fence: 'wire' } } as const
    expect(fitsOf(park, held, 'north')).toEqual([])
    expect(fitsTurned(park, held, 'north')).toBe(true)
    expect(fitsTurned({ ...park, cashM: 0 }, held, 'north')).toBe(false)
  })
})

describe('the palette at the licence and the headline', () => {
  it("offers the Act's buildings when the Ministry's round opens, and lights the one the section read out wants", () => {
    const park = parkAtRound(16, 'follower', SECTIONS.s7.round)
    const tiles = shownPalette(park, { kind: 'section', section: 's7' })
    expect(tiles.map((t) => t.id)).toEqual(expect.arrayContaining(['building.control', 'building.station', 'building.shelter']))
    expect(tiles.filter((t) => t.hinted).map((t) => t.id)).toEqual(['building.station'])
  })

  it('offers a large predator behind the electric fence once s.9 is in force, and every other animal behind wire', () => {
    const park = parkAtRound(16, 'follower', SECTIONS.s9.round)
    const pens = shownPalette(park, { kind: 'open' }).flatMap((t) => (t.part.type === 'pen' ? [t.part] : []))
    expect(pens.some((p) => p.species === 'tyrannosaurus' && p.fence === 'electric')).toBe(true)
    for (const p of pens) expect(p.fence).toBe(FB_SPECIES[p.species].large ? 'electric' : 'wire')
  })
})

// R128 (3), round fifteen: the advisor names a broken pen's missing path as well as its keeper, and rings it.
describe('the morning after', () => {
  // Round twenty-two (R160, gameplay's NightReport.fallen `cut`): the men the cut took before the night's first frame were
  // named "died at the station" in the morning like a man who died in the night, though no card of the night showed them.
  it('says a man the cut took was lost as the night began, and one who died in the night died there', () => {
    const cut = playGame(1, 'follower').park
    const station = cut.buildings.find((b) => b.kind === 'station')!
    const m = morningAfter(cut, { ending: 'escape', broken: [], fallen: [{ name: 'Reyes', building: station.id, cut: true }, { name: 'Okafor', building: station.id }] })
    expect(m.fallen).toEqual([{ name: 'Reyes', building: station.id, cut: true }, { name: 'Okafor', building: station.id }])
    expect(lostLines(m)).toEqual(['Reyes was lost at the station as the night began.', 'Okafor died at the station.'])
  })
  // Core eighteen: the compact park at the tower view [5, 7] named a man at the visitor center in the game's own
  // word for it, "Dana died at the visitorcenter." (tools/words.test.ts, the night on the test door's compact).
  it('names a man at the visitor center and the lab in words, as at the palette\'s buildings', () => {
    const cut = playGame(1, 'follower').park
    const at = (kind: string): number => cut.buildings.find((b) => b.kind === kind)!.id
    const m = morningAfter(cut, { ending: 'escape', broken: [], fallen: [{ name: 'Dana', building: at('visitorCenter') }, { name: 'Marsh', building: at('lab') }] })
    expect(lostLines(m)).toEqual(['Dana died at the visitor center.', 'Marsh died at the lab.'])
  })
  it('rings a broken pen no guest reaches, as the need the advisor names', () => {
    const cut = playGame(1, 'follower').park
    const m = morningAfter(cut, { ending: 'contain', broken: cut.pens.map((p) => p.id), fallen: [] })
    const pen = readPark(m).pens.find((p) => p.broken && p.seen)!.pen
    const kind = m.kind.slice()
    kind[penEnds(pen).front] = KIND.free
    const f = fbFrame({ ...m, kind, cashM: 200 }, FB_IDLE)
    expect(f.need).toEqual({ kind: 'path', pen: pen.id })
    expect(f.needPen).toBe(pen.id)
    expect(MEND_PATH(pen.name)).toContain('no guest reaches')
  })
})

// Stranger I (docs/play/first-half-i, 176 to 255): "A scene draws 25% more guests." and nothing said what a
// scene is; the round was missed. Stranger R (round nineteen): the Tourist Board's letter named a tower in a round
// that did not open it, and nothing on screen showed one. The letter of the round that opens towers says what makes
// one and where it is made; no other letter names a tower.
// Stranger Y (whole-y, 042): after the last keeper yard the cash paid for, the tool stayed in hand, grey, and the advisor
// said "No room for a keeper yard on our land. Click a pen to move it."
describe('a tool the cash no longer pays for', () => {
  it('leaves the hand once placed, and while held is said as money, not as land', () => {
    const park = playFollower(1, (f) => f.park.round === 1 && f.beat.kind === 'build').park
    const yard = { type: 'building', kind: 'yard' } as const
    const held = { kind: 'part', part: yard } as const
    const action = { ...yard, corner: 0, turn: 'south' } as const
    const rich = { ...park, cashM: 100 }, poor = { ...park, cashM: heldPriceM(park, held) - 0.2 }
    expect(heldPriceM(park, held)).toBeGreaterThan(0)
    expect(keptInHand(rich, held, action)).toBe(true)
    expect(keptInHand(poor, held, action)).toBe(false)
    expect(heldPaid(poor, held)).toBe(false)
    expect(FITS_CASH('Keeper yard', heldPriceM(park, held), poor.cashM)).not.toMatch(/room|land/)
    for (const kind of ['control', 'shelter'] as const) expect(keptInHand(rich, { kind: 'part', part: { type: 'building', kind } }, { type: 'building', kind, corner: 0, turn: 'south' })).toBe(false)
  })
  // Stranger Y: "No room for a keeper yard on our land. Click a pen to move it." while a click on a pen did nothing.
  it('opens the pen a refused click lands on, and builds where the click is not refused', () => {
    const park = playFollower(1, (f) => f.park.round === 1 && f.beat.kind === 'build').park
    const pen = park.pens[0]!
    const yard = { type: 'building', kind: 'yard' } as const
    const held = { kind: 'part', part: yard } as const
    const onPen = { ...yard, corner: pen.corner, turn: 'south' } as const
    expect(act(park, onPen).ok).toBe(false)
    expect(penClickedThrough(park, held, onPen, pen.corner)).toBe(pen.id)
    expect(penClickedThrough(park, held, null, pen.corner)).toBe(pen.id)
    const fits = fitCorners(park, held, 'south')[0]!
    expect(penClickedThrough(park, held, { ...yard, corner: fits, turn: 'south' }, pen.corner)).toBeNull()
    expect(penClickedThrough(park, { kind: 'moving', id: pen.id }, onPen, pen.corner)).toBeNull()
    const ground = park.owner.findIndex((o) => o === -1)
    expect(penClickedThrough(park, held, onPen, ground)).toBeNull()
  })
})

// Stranger Y (whole-y, 025, 062): "$5.2M plus the day's $1.5M became $36.5M" with no line saying why; and (047) on a
// round's last day, $0.2M short of the cheapest animal, "Save up: run a day and the gate pays."
describe('money said where it moves', () => {
  it("names the party's money at its round's first build, what a bridge left of it, and none once a day has run", () => {
    const seen = new Set<number>()
    // Seeds re-picked at the merge of 2026-12-19: with the advisor's section mend (core seventeen) the follower no
    // longer meets round 4 after a bridge on seed 10; seed 9 meets round 3 after one, seed 4 misses after one.
    // Re-picked again for R171's tower view [5, 7] (core eighteen, .audit/c18/fbview5.ts): the follower bridges far
    // less; seed 23 meets a round after a bridge and seed 77 misses one after a bridge (both meet the others whole).
    for (const seed of [23, 77]) {
      let f = flowStart(seed)
      for (let i = 0; i < 100_000; i++) {
        const n = followerMove(f)
        if (!n) break
        if (n.park.round > f.park.round && n.park.round <= 4) {
          let b = n
          while (b.beat.kind !== 'build' && b.beat.kind !== 'end') b = followerMove(b)!
          const g = grantOf(b.park)
          expect(g).not.toBeNull()
          const spec = ROUNDS[b.park.round]!
          const last = b.park.record.at(-1)!
          expect(g!.grantM).toBeCloseTo(spec.grantM * (!last.bridged ? 1 : last.met ? BRIDGE.nextGrantShare : BRIDGE.secondMissGrantShare), 9)
          expect(fbFrame(b.park, FB_IDLE).bar).toBeDefined()
          seen.add(g!.grantM / spec.grantM)
          let c = flowRunDay(b)
          while (c.beat.kind !== 'build' && c.beat.kind !== 'end') c = followerMove(c)!
          if (c.park.round === b.park.round) expect(grantOf(c.park)).toBeNull()
        }
        f = n
      }
    }
    // A round met (all of it), met after a bridge, and missed after one.
    expect([...seen].sort()).toEqual([BRIDGE.secondMissGrantShare, BRIDGE.nextGrantShare, 1].sort())
  })
  it("says on a round's last day that nothing fits the cash before it ends, not to save up for a day", () => {
    const park = playFollower(1, (f) => f.park.round === 1 && f.beat.kind === 'build').park
    const last = { ...park, cashM: 0.1, day: park.deadline - 1 }
    const before = { ...park, cashM: 0.1, day: park.deadline - 2 }
    expect(advice(last).need.kind).toBe('save')
    expect(fbFrame(last, FB_IDLE).line).toBe(SAVE_LAST)
    expect(fbFrame(before, FB_IDLE).line).toBe(NEED_LINE.save({ kind: 'save', species: 'gallimimus' }, () => ''))
  })
})

describe('the letter that opens the towers', () => {
  it('is the round towers open in, and says what makes one and where it is made', () => {
    const party = ROUNDS[TOWER.round]!.partyId
    const note = (LETTER_NOTE[party] ?? '').toLowerCase()
    expect(note).toContain('themed viewing tower')
    // Round twenty: what three of a kind is, and where to look.
    expect(note).toMatch(/three of a kind, like three hunters/)
    expect(note).toMatch(/click a platform/)
    // Round twenty-one: art's tall sheet has three lines under its rule; at 156 characters it ran off the sheet's foot.
    expect(note.length).toBeLessThanOrEqual(FB_VIEW.tallNoteChars)
    for (const [id, l] of Object.entries(LETTER)) if (id !== party) expect(`${l.says} ${LETTER_NOTE[id as keyof typeof LETTER] ?? ''}`.toLowerCase()).not.toContain('tower')
  })
  // Round twenty, stranger R: he read the note, clicked platforms, and their cards said nothing of a tower; he never
  // found one. A plain platform's card says how near it is, and a held pen's spot that opens one is named.
  it("leads a player who reads it to a tower: the platform's card says how near, the held spot says it opens one", () => {
    let opened = 0
    for (let seed = 1; seed <= 20 && opened === 0; seed++) {
      const park = playGame(seed, 'follower', undefined, { stopAtRound: TOWER.round }).park
      for (const p of park.pens) if (!towerCard(park, p.id).offer && !p.tower) expect(towerCard(park, p.id).sees ?? '').toMatch(/tower\.$/)
      for (const species of Object.keys(FB_SPECIES) as (keyof typeof FB_SPECIES)[]) {
        if (FB_SPECIES[species].round > park.round || opened) continue
        for (let corner = 0; corner < W * H && !opened; corner++) {
          const pr = preview(park, { type: 'pen', species, fence: fenceShown(park, species), corner, turn: TURNS[0]! })
          if (!pr.ok) continue
          const opens = towersOpened(park, pr)
          for (const id of opens) expect(towerCard(pr.after, id).offer?.label).toBe(BUTTON.tower)
          if (opens.length) opened++
          else for (const q of pr.after.pens) if (!q.tower && penById(park, q.id)) expect(!!towerCard(pr.after, q.id).offer).toBe(!!towerCard(park, q.id).offer)
        }
      }
    }
    expect(opened).toBe(1)
  })
  // Round twenty-one (the builder's own round twenty finding): nothing on the map lit the spots that open a tower, and
  // the advisor named another animal elsewhere while the letter asked for one (seed 9: velociraptors).
  it('marks every spot where the held pen opens a tower, and the advisor names a pen that opens one while none stands', () => {
    let named = 0
    for (const seed of [7, 9, 13, 14]) {
      const park = playFollower(seed, (f) => f.park.round === TOWER.round && f.beat.kind === 'build').park
      for (const species of ['gallimimus', 'stegosaurus'] as const) {
        const part = { type: 'pen', species, fence: fenceShown(park, species) } as const
        for (const turn of TURNS) {
          // The same corners as trying the hand at every corner the pen fits.
          const every = fitCorners(park, { kind: 'part', part }, turn).filter((c) => {
            const pr = preview(park, placing(part, c, turn))
            return pr.ok && towersOpened(park, pr).length > 0
          })
          expect(towerSpots(park, { kind: 'part', part }, turn).map((t) => t.corner)).toEqual(every)
        }
      }
      const f = fbFrame(park, FB_IDLE)
      if (f.need.kind === 'animal' && f.need.scene) {
        named++
        const tile = { kind: 'part', part: { type: 'pen', species: f.need.species, fence: fenceShown(park, f.need.species) } } as const
        expect(TURNS.some((t) => towerSpots(park, tile, t).length > 0)).toBe(true)
        expect(f.line).toMatch(/themed tower/)
      }
    }
    expect(named).toBe(4)
  })
  // Round twenty-two (.audit/r22/towerDay.ts): at the letter, on 7 parks of 20 only moving a pen of the park's own opens a
  // tower, and the advisor named none of it; on 5 none can be made, and the letter still said "Click a platform to see."
  it("names a pen to move where only a move opens a tower, with its picture, and asks for no tower where none can be made", () => {
    let moves = 0
    // Core eighteen (R171): at the tower view [5, 7] every follower park at the letter can make a tower without moving a
    // pen (20 of 20, .audit/c18/fbview2.ts). Kept to $7.5M, which pays a move ($1M) and not the pen that would open
    // one, seeds 13, 14 and 17 can make one only by a move (.audit/c18/fbview4.ts); at $0.5M none can be made.
    const atTheLetter = (seed: number, cashM: number): FbPark => ({ ...playFollower(seed, (f) => f.park.round === TOWER.round && f.beat.kind === 'build').park, cashM })
    for (const seed of [13, 14, 17]) {
      const park = atTheLetter(seed, 7.5)
      const f = fbFrame(park, FB_IDLE)
      expect(f.letter.note).toBe(LETTER_NOTE.investors)
      if (f.towerMove === null) continue
      moves++
      const name = gateSigns(park).find((x) => x.pen === f.needPen)!.name
      expect(f.line).toBe((f.towerMove.turnOnly ? TOWER_TURN : TOWER_MOVE)(name, f.towerMove.tag))
      // No palette tile is lit: the pen is the park's own.
      expect(f.palette.some((t) => t.hinted)).toBe(false)
      const pen = penById(park, f.needPen!)!
      expect(f.towerMove.from).toEqual(squareCells(pen.corner, sideOf(pen.species)))
      expect(f.towerMove.seen.length).toBeGreaterThan(0)
      // Round twenty-four: the turn's picture runs round the pen's own fence from its gate to the gate the turn makes.
      expect(f.towerMove.gates.from).toBe(penEnds(pen).front)
      if (f.towerMove.turnOnly) expect(f.towerMove.gates.to).not.toBe(f.towerMove.gates.from)
      // Following it: the pen lifted, the advisor's ground is lit, and the move there lets a platform be a tower.
      const held = fbFrame(park, { ...FB_IDLE, held: { kind: 'moving', id: pen.id } })
      expect(held.suggested).toEqual(f.towerMove.to)
      const click = screenAdvice(park).click
      expect(click?.type).toBe('move')
      const pr = preview(park, click!)
      expect(pr.ok && towersOpened(park, pr).length).toBeGreaterThan(0)
    }
    expect(moves).toBe(3)
    for (const seed of [1, 3]) {
      const park = atTheLetter(seed, 0.5)
      expect(towerWay(park)).toBeNull()
      expect(fbFrame(park, FB_IDLE).letter.note).toBeNull()
      expect(letterNote(park, 'investors')).toBeNull()
    }
  })
  // Round twenty-one, measured on the page (.audit/r21/towerSeen.ts): on seeds 7, 11 and 12 of 20 the pen the advisor
  // wants opens a tower only turned, and taken in hand as the last pen was turned (south) it marked no spot at all.
  it('turns a pen taken in hand to where it opens a tower when it opens none as it is', () => {
    let turned = 0
    for (const seed of [7, 9, 11, 12, 13, 14, 16, 17]) {
      const park = playFollower(seed, (f) => f.park.round === TOWER.round && f.beat.kind === 'build').park
      const f = fbFrame(park, FB_IDLE)
      if (f.need.kind !== 'animal') continue
      const held = { kind: 'part', part: { type: 'pen', species: f.need.species, fence: fenceShown(park, f.need.species) } } as const
      for (const turn of TURNS) {
        const t = towerTurn(park, held, turn)
        const most = Math.max(...TURNS.map((x) => towerSpots(park, held, x).length))
        if (towerSpots(park, held, turn).length > 0) expect(t).toBe(turn)
        else {
          expect(towerSpots(park, held, t).length).toBe(most)
          if (most > 0) turned++
        }
      }
    }
    expect(turned).toBeGreaterThan(0)
  })
})

// Stranger I (205, 269): a pen previewed "+24" shut the park to 0 once placed (its path outside every station's reach).
// Stranger R (f146): Saffron's ghost said "-994" (the park's whole count, the shut) and one red line, though its lane
// spoiled Bramble's and Juniper's views too and cost 36 once a station stood.
describe('the guests the hand shows', () => {
  it('is the park\'s net change, and a click that puts the park in breach says so as a shut', () => {
    let found = 0
    for (let seed = 1; seed <= 4 && found === 0; seed++) {
      const park = { ...parkAtRound(seed, 'follower', 5), cashM: 1000 }
      if (reading(park).breaches.length > 0) continue
      for (let c = 0; c < H * W && found === 0; c++) {
        const pr = preview(park, { type: 'pen', species: 'gallimimus', corner: c, turn: 'south', fence: 'wire' })
        if (!pr.ok || pr.reading.breaches.length === 0 || pr.guestsDelta <= 0) continue
        found++
        const gain = shownGain(park, pr)
        expect(gain.guests).toBe(Math.round(pr.guestsDelta))
        expect(gain.guests).toBeGreaterThan(-reading(park).counted)
        expect(gain.shuts).toBe(pr.reading.breaches[0])
        expect(gain.ticket).toMatch(/^SHUT\. /)
      }
    }
    expect(found).toBe(1)
  })

  // Round twenty-one, stranger U (docs/play/first-half-u frame 209): 'SHUT. ARMOURY SHORT' stood on the tyrannosaur's
  // ghost however many armouries stood, and she built three when the shut was the weapons. The ticket counts them.
  it("counts s.11's weapons on the large predator's ghost: held of needed", () => {
    let found = 0
    for (let seed = 1; seed <= 4 && found === 0; seed++) {
      const park = { ...parkAtRound(seed, 'follower', SECTIONS.s11.round), cashM: 1000 }
      if (reading(park).breaches.includes('s11')) continue
      const fence = fenceShown(park, 'tyrannosaurus')
      for (let c = 0; c < H * W && found === 0; c++) {
        for (const turn of TURNS) {
          const pr = preview(park, { type: 'pen', species: 'tyrannosaurus', corner: c, turn, fence })
          if (!pr.ok || shownGain(park, pr).shuts !== 's11') continue
          found++
          expect(shownGain(park, pr).ticket).toBe(`SHUT. WEAPONS ${weaponsHeld(pr.after)} OF ${weaponsNeeded(pr.after)}`)
          expect(weaponsNeeded(pr.after)).toBeGreaterThan(weaponsHeld(pr.after))
          break
        }
      }
    }
    expect(found).toBe(1)
  })

  it('says no shut for a click that leaves the park as open as it was', () => {
    const park = { ...parkAtRound(1, 'follower', 5), cashM: 1000 }
    const open = Array.from({ length: H * W }, (_, c) => preview(park, { type: 'pen', species: 'gallimimus', corner: c, turn: 'south', fence: 'wire' }))
      .find((pr): pr is Extract<typeof pr, { ok: true }> => pr.ok && pr.reading.breaches.length === reading(park).breaches.length)
    expect(open).toBeDefined()
    expect(shownGain(park, open!).shuts).toBeNull()
  })

  it('draws a red line to every view the click spoils, not only a third star lost', () => {
    let found = 0
    for (let seed = 1; seed <= 6 && found === 0; seed++) {
      const park = { ...parkAtRound(seed, 'follower', 3), cashM: 1000 }
      const unfed = new Set(reading(park).pens.filter((r) => r.stars < 3).map((r) => r.pen.id))
      if (unfed.size === 0) continue
      for (let c = 0; c < H * W && found === 0; c++) {
        const pr = preview(park, { type: 'building', kind: 'yard', corner: c, turn: 'south' })
        if (!pr.ok) continue
        const spoiled = viewsSpoiled(park, pr)
        const extra = spoiled.filter((id) => !pr.spoils.includes(id))
        if (extra.length === 0) continue
        found++
        for (const id of extra) {
          const was = reading(park).pens.find((r) => r.pen.id === id)!
          const now = pr.reading.pens.find((r) => r.pen.id === id)!
          expect(now.spoiledBy.some((x) => !was.spoiledBy.includes(x))).toBe(true)
        }
        expect(pr.spoils.every((id) => spoiled.includes(id))).toBe(true)
      }
    }
    expect(found).toBe(1)
  })
})

describe('the ground a held thing fits on, kept between frames', () => {
  // Stranger L (docs/play/morning-l, finding 4, day-stake-armed.jpg): with $0.8M he lifted Marrow (a move is
  // $1.0M: it fits nowhere), put it back, took the Ice Age's stake, and was told "No room for a mammoth ground
  // on our land" beside the stakes it fitted by. The kept ground was the lifted pen's, under the same key.
  it('is the stake’s own after a lifted pen on the same park', () => {
    const park = { ...referencePark('sprawling').park, attack: null, cashM: 0.8 }
    const kept = fitsKept()
    expect(kept.fits(park, { kind: 'moving', id: park.pens[0]!.id }, 'south')).toEqual([])
    expect(kept.fits(park, { kind: 'stake' }, 'south').length).toBeGreaterThan(0)
    expect(kept.fits(park, { kind: 'stake' }, 'south')).toEqual(fitsOf(park, { kind: 'stake' }, 'south'))
  })
})

describe("the Ice Age's part in hand (R142 (1): placing one is never a hunt)", () => {
  // Round sixteen, frames 15 and 19: by the site's edge the ghost stood red in one place as the pointer moved.
  it('goes to the corner nearest the pointer where it may be staked, wherever the pointer is', () => {
    const park = parkAtRound(1, 'optimiser', ICE_AGE.round)
    const corners = new Set(iceAge(park).corners)
    expect(corners.size).toBeGreaterThan(0)
    const dist = (a: number, b: number) => Math.hypot(xOf(a) - xOf(b), yOf(a) - yOf(b))
    for (const cell of [0, W - 1, (H - 1) * W, H * W - 1, (H >> 1) * W + (W >> 1)]) {
      const corner = heldCorner(park, { kind: 'stake' }, cell, 'north')
      expect(corners.has(corner)).toBe(true)
      const at = cornerAt(cell, nextPart(park)!)
      for (const c of corners) expect(dist(corner, at)).toBeLessThanOrEqual(dist(c, at) + 1e-9)
      const hand = handFrame(park, { ...FB_IDLE, held: { kind: 'stake' }, hover: cell })!
      expect(hand.corner).toBe(corner)
      expect(hand.preview.ok).toBe(true)
    }
  })
})

describe('a part in hand near a place it fits', () => {
  // Round seventeen's play: a diplodocus and two keeper yards took eight tries each on a crowded Series A.
  it('goes to the nearest corner it fits within FB_VIEW.snapCells, and stays under the pointer to say why when none is near', () => {
    const park = parkAtRound(1, 'optimiser', 2)
    const tile = shownPalette(park, { kind: 'none' } as never).find((t) => t.part.type === 'building' && t.part.kind === 'yard')!
    const held = { kind: 'part' as const, part: tile.part }
    const fits = new Set(fitCorners(park, held, 'north'))
    const cheb = (a: number, b: number) => Math.max(Math.abs(xOf(a) - xOf(b)), Math.abs(yOf(a) - yOf(b)))
    let near = 0, far = 0, offLand = 0
    for (let cell = 0; cell < W * H; cell++) {
      const at = cornerAt(cell, 2)
      // Off our land it stays under the pointer to say so (stranger N: it "snaps back to its old spot with no label").
      if (xOf(cell) > maxXOf(park)) { expect(heldCorner(park, held, cell, 'north')).toBe(at); offLand++; continue }
      if (fits.has(at)) { expect(heldCorner(park, held, cell, 'north')).toBe(at); continue }
      const to = heldCorner(park, held, cell, 'north')
      if ([...fits].some((c) => cheb(c, at) <= FB_VIEW.snapCells)) { near++; expect(fits.has(to) && cheb(to, at) <= FB_VIEW.snapCells).toBe(true) } else { far++; expect(to).toBe(at) }
    }
    expect(near).toBeGreaterThan(0)
    expect(far).toBeGreaterThan(0)
    expect(offLand).toBeGreaterThan(0)
  })
})

// R146 (2), stranger N (229, 250): the park stood shut at 0 for three letters with nothing at the place to say
// why, and the station's reach showed only once a spot was valid.
describe('a shut park, at the place', () => {
  const shutByPath = () => {
    for (let seed = 1; seed <= 6; seed++) {
      const built = { ...parkAtRound(seed, 'follower', 5), cashM: 1000 }
      const park = { ...built, buildings: built.buildings.filter((b) => b.kind !== 'station') }
      if (shutOf(built) === null && uncoveredPath(park).length > 0) return park
    }
    throw new Error('no follower park to take its stations from')
  }

  it('names the first section it breaches, the cells it is about and the pen nearest them', () => {
    const park = shutByPath()
    const shut = shutOf(park)!
    expect(shut.section).toBe('s7')
    expect([...shut.cells].sort()).toEqual([...uncoveredPath(park)].sort())
    const gap = (p: (typeof park.pens)[number]) => Math.min(...(squareCells(p.corner, sideOf(p.species)) ?? []).flatMap((c) => shut.cells.map((d) => Math.hypot(xOf(c) - xOf(d), yOf(c) - yOf(d)))))
    const nearest = park.pens.reduce((a, b) => (gap(b) < gap(a) ? b : a))
    expect(gap(park.pens.find((p) => p.id === shut.pen)!)).toBe(gap(nearest))
    expect(SHUT_LINE.s7(nearest.name, { short: 0, shelter: true, armouryM: null })).toContain(nearest.name)
  })

  it('is not shut when no section in force is breached', () => {
    expect(shutOf(newFbPark(4))).toBeNull()
  })

  it('with a station in hand, lights every corner where it fits and would reach some of the red path, and no other', () => {
    const park = shutByPath()
    const held = { kind: 'part' as const, part: { type: 'building' as const, kind: 'station' as const } }
    const spots = stationSpots(park, held, 'south')
    const open = uncoveredPath(park)
    expect(spots.length).toBeGreaterThan(0)
    for (const corner of fitCorners(park, held, 'south')) {
      const out = act(park, { type: 'building', kind: 'station', corner, turn: 'south' })
      const reaches = out.ok && open.some((c) => !uncoveredPath(out.park).includes(c))
      expect(spots.includes(corner)).toBe(reaches)
    }
  })

  it('lights nothing for any other part in hand', () => {
    const park = shutByPath()
    expect(stationSpots(park, { kind: 'part', part: { type: 'building', kind: 'shelter' } }, 'south')).toEqual([])
  })
})

describe("the owner's tower line (R144, R148)", () => {
  // The core's moment: park.nearSpot turns from null when the first pen is placed near another where towers are open.
  const park = (seed = 1): FbPark => { const p = parkAtRound(seed, 'follower', TOWER.round); return { ...p, cashM: 1000, nearSpot: null } }
  it('is said for a pen just placed with its platform near another pen’s, and not for one placed far off', () => {
    let near: ReturnType<typeof act> | null = null, far: ReturnType<typeof act> | null = null
    for (let seed = 1; seed <= 6 && (!near || !far); seed++) for (let c = 0, before = park(seed); c < W * H && (!near || !far); c++) for (const turn of TURNS) {
      const out = act(before, placing({ type: 'pen', species: 'gallimimus', fence: 'wire' }, c, turn))
      if (!out.ok) continue
      if (ownerMoment(out.park, before) === 'tower') near ??= out
      else far ??= out
    }
    expect(near).not.toBeNull()
    expect(far).not.toBeNull()
  })
  it('is not said on a screen’s first frame, nor when no pen was placed', () => {
    const p = { ...park(), nearSpot: 1 }
    expect(ownerMoment(p, null)).not.toBe('tower')
    expect(ownerMoment(p, p)).not.toBe('tower')
  })
})

describe('the themed tower on a pen’s card (R148)', () => {
  // Core round eleven: the follower's seed 9 stands a tower in Series B.
  const park = parkAtRound(9, 'follower', TOWER.round + 1)
  const towers = readPark(park).towers
  it('says what a tower sees, by its animals’ names and their mark in plain words', () => {
    const t = towers.find((x) => x.tag !== null)!
    const sees = towerCard(park, t.pen).sees!
    for (const id of t.animals) expect(sees).toContain(park.pens.find((p) => p.id === id)!.name)
    expect(sees).not.toMatch(/scene/i)
  })
  it('offers the upgrade exactly where the rules would take it, shut while the money is short', () => {
    let offered = 0
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9]) for (const round of [TOWER.round, TOWER.round + 1, TOWER.round + 2]) {
      const rich = { ...parkAtRound(seed, 'careful', round), cashM: 1000 }
      for (const p of rich.pens) {
        const offer = towerCard(rich, p.id).offer
        if (offer) offered++
        expect(offer !== null, p.name).toBe(act(rich, { type: 'tower', id: p.id }).ok)
        if (offer) expect(towerCard({ ...rich, cashM: 0 }, p.id).offer?.affordable).toBe(false)
      }
    }
    expect(offered).toBeGreaterThan(0)
  })
  it('says nothing of towers before their round', () => {
    const early = parkAtRound(9, 'follower', TOWER.round - 1)
    for (const p of early.pens) expect(towerCard(early, p.id)).toEqual({ sees: null, offer: null })
  })
})

describe('the land for sale on screen (R148)', () => {
  const seriesA = parkAtRound(1, 'follower', LAND.plots[0]!.round)
  it('shows its sign from its round, beyond the land owned, at its price', () => {
    expect(saleSign(parkAtRound(1, 'follower', 0))).toBeNull()
    const sign = saleSign({ ...seriesA, cashM: 100 })!
    expect(sign).toEqual({ x: maxXOf(seriesA) + 1, columns: LAND.plots[0]!.columns, priceM: LAND.plots[0]!.priceM, refused: null })
  })
  it('says in three words or fewer why a click cannot buy it', () => {
    const poor = { ...seriesA, cashM: LAND.plots[0]!.priceM - 1 }
    const refused = saleSign(poor)!.refused!
    expect(refused).toBe(`NEED $${LAND.plots[0]!.priceM.toFixed(1)}M`)
    expect(refused.split(/\s+/).length).toBeLessThanOrEqual(3)
  })
  it('is gone once bought, and the land is ours like any other', () => {
    const rich = { ...seriesA, cashM: 100 }
    const out = act(rich, { type: 'land' })
    if (!out.ok) throw new Error(out.refusal.code)
    expect(maxXOf(out.park)).toBe(maxXOf(rich) + LAND.plots[0]!.columns)
    expect(saleSign(out.park)).toBeNull()
    expect(fbFrame(out.park, FB_IDLE).parcelMaxX).toBe(maxXOf(out.park))
  })
})

describe('the threat meter on screen (R148)', () => {
  it('reads the core’s number from the first pen, and nothing before it', () => {
    const p = parkAtRound(1, 'follower', 1)
    expect(fbFrame({ ...p, pens: [] }, FB_IDLE).threat).toBeNull()
    expect(fbFrame(p, FB_IDLE).threat).toBe(threatOf(p))
  })
  it('reads the same on the day of the attack as on any other: the cut is not among what it reads', () => {
    const p = parkAtTheCut(1, 'follower')
    expect(fbFrame({ ...p, attack: null }, FB_IDLE).threat).toBe(fbFrame(p, FB_IDLE).threat)
  })
})

// Stranger R (f251, f256) and the builder's own seed 1 at the headline with $3.3M: "Shut: armoury 3 weapons short."
// sent the player to an Armoury button he could not pay, and nothing said what to do.
describe('s.11 shut with the weapons out of reach', () => {
  it('says the price and the way out (a day run), and a day run does earn it', () => {
    let found = 0
    for (let seed = 1; seed <= 8 && found === 0; seed++) {
      const at = playGame(seed, 'follower', undefined, { stopAtRound: 5 }).park
      if (!at.buildings.some((b) => b.kind === 'station')) continue
      // The headline's large predator standing, no armoury certified, and the cash low.
      const shut: FbPark = { ...at, buildings: at.buildings.map((b) => ({ ...b, armoury: false, weapons: 0 })), cashM: 3.3 }
      if (!breachesOf(shut).includes('s11')) continue
      found++
      const need = armouryOutOfReachM(shut)
      expect(need).not.toBeNull()
      expect(need ?? 0).toBeGreaterThan(shut.cashM)
      const line = SHUT_LINE.s11(null, { short: 3, shelter: true, armouryM: need })
      expect(line).toContain(`$${(need ?? 0).toFixed(1)}M`)
      expect(line).toContain('Run the day')
      expect(armouryOutOfReachM({ ...shut, cashM: need ?? 0 })).toBeNull()
      // A shut park's guests still pay: one day earns what the weapons cost.
      expect(reading(shut).guests * DAY.ticketM).toBeGreaterThan((need ?? 0) - shut.cashM)
    }
    expect(found).toBe(1)
  })
})

// Stranger R: after the tyrannosaur nothing ever asked for s.9's electric fence or moat. The letter leaves s.9 off
// because nothing can breach it; if a large predator ever comes before s.9 or behind wire, s.9 goes back in.
describe("s.9 in the tyrannosaur's letter", () => {
  it('is left off because no pen can breach it: every large predator comes in s.9\'s round or later, behind electric', () => {
    for (const [s, sp] of Object.entries(FB_SPECIES)) {
      if (!sp.large) continue
      expect(sp.round).toBeGreaterThanOrEqual(SECTIONS.s9.round)
      for (let round = sp.round; round < ROUNDS.length; round++) expect(fenceShown({ ...newFbPark(1), round }, s as keyof typeof FB_SPECIES)).toBe('electric')
    }
    const park = { ...newFbPark(1), round: SECTIONS.s9.round }
    expect(sectionsOpening(park)).not.toContain('s9')
    expect(sectionsOpening(park)).toContain('s11')
  })
})

// Stranger R, Marrow: "Put a keeper yard beside its lane: the gold line shows whom it feeds." with no yard spot that
// fed it (every ghost +0); the advisor's own click was to move the pen. The line and the palette follow the click.
describe('a hungry pen no yard can reach', () => {
  it('is told to move, and the palette does not light the keeper yard', () => {
    // Seed 3 (seed 9 until core eighteen's TOWER.view [5, 7], whose follower on seed 9 never meets such a pen).
    const f = playFollower(3, (x) => x.beat.kind === 'build' && (() => { const a = advice(x.park); return a.need.kind === 'bowl' && a.click?.type === 'move' })())
    expect(f.beat.kind).toBe('build')
    const a = advice(f.park)
    if (a.need.kind !== 'bowl') throw new Error('no hungry pen')
    const name = f.park.pens.find((p) => p.id === (a.need as { pen: number }).pen)!.name
    const frame = fbFrame(f.park, FB_IDLE)
    expect(frame.line).toBe(BOWL_MOVE(name))
    expect(frame.line).not.toContain('keeper yard')
    expect(frame.palette.find((t) => t.id === 'building.yard')?.hinted ?? false).toBe(false)
  })
})

// Round twenty-four: the tower's turn is drawn as the pen's gate going round its fence (round twenty-three's circle read
// as turning the camera): the short way round, through the corners between the two gates.
describe("a turned pen's gate, round its fence", () => {
  const c = { x: 10, y: 10 }
  const cell = (x: number, y: number) => y * W + x
  it('goes the short way, by the corners between', () => {
    // North gate (outside cell above column 11) to east gate (outside cell right of row 12): by the top-right corner.
    expect(gateRound(c, 4, cell(11, 9), cell(14, 12))).toEqual([{ x: 11.5, y: 10 }, { x: 14, y: 10 }, { x: 14, y: 12.5 }])
    // North to west: by the top-left corner.
    expect(gateRound(c, 4, cell(11, 9), cell(9, 12))).toEqual([{ x: 11.5, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 12.5 }])
    // North to south, the gates level: two corners whichever way, ending on the south fence.
    const across = gateRound(c, 4, cell(11, 9), cell(11, 14))
    expect(across).toHaveLength(4)
    expect(across.at(-1)).toEqual({ x: 11.5, y: 14 })
  })
})
