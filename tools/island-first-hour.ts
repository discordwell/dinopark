// Usage: node tools/island-first-hour.ts [--seeds 2,3] [--minutes 46] [--md] [--idle] [--without]
// 07 section 2, "The first hour as built (R161)": a person who does what each of the assistant's lines says, through the
// screen's own values and clicks (islandView, islandClick), at a person's pace: the month ends when they end it, after
// the last thing a line asked for that the money pays. The lines and what each asks are section 2's, in its order; each
// fires when what it speaks of is on the screen. The pace is sim.mjs's for the first-timer (FIRST_HOUR_PACE): a month's
// end, each click, each new kind of click, and the minutes lost where a rule bites before it is read. On the
// first-timer's zoo (the follower's, lobbied on odd seeds). Rows: island minute, month, what the hand does, the top bar
// after the month's end (money, guests in beds of those who would come and the beds, the open letter). A month with no
// click but the month's end is marked "nothing to do". --idle (core sixteen, step 2) adds to it what a sensible player
// could buy or set that month to raise guests or pay (tools/islandIdle.ts), or "idle" where nothing would, and the money
// held at each letter's outcome and at the cut.
import { LIGHTS_NOTE } from './islandLightsUndo.ts'
import { FIRST_HOUR_PACE as PACE } from '../src/core/data/islandPlayers.ts'
import { zooOf } from '../src/core/island/play.ts'
import { islandStart } from '../src/core/island/start.ts'
import type { Island } from '../src/core/island/state.ts'
import { islandClick, islandView, type Button, type IslandClick, type IslandView, type ZoneView } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { raiser } from './islandIdle.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const SEEDS = arg('--seeds', '2,3').split(',').map(Number)
const MINUTES = Number(arg('--minutes', '46'))
const MD = process.argv.includes('--md')
const IDLE = process.argv.includes('--idle')

type Line = 'crates' | 'zone' | 'tours' | 'prey' | 'chip' | 'beds' | 'raptors' | 'keep' | 'stable' | 'hunt' | 'trex' | 'field' | 'runway' | 'stall' | 'ice'
/** What each line asks, in section 2's words, short. */
const SAYS: Record<Line, string> = {
  crates: '"Drop the crates here."',
  zone: '"Each square\'s a zone. Far from town it\'s dirt cheap."',
  tours: 'Tours (the price on the button)',
  prey: '"Prey first! A dozen gallimimus ..."',
  chip: '"Every zone gets a security rating ..."',
  beds: '"Beds are full! A resort sleeps 40 more."',
  raptors: '"... Then raptors." (the prey doubled)',
  keep: '"... Set a keep and I\'ll sell any above it."',
  stable: '"A stable lets guests ride the big ones, four or more."',
  hunt: '"Hunters pay to shoot raptors down to your keep, and they sleep in your beds."',
  stall: 'the next idea when a letter stalls (07 section 7): "a second safari when beds stand empty"',
  trex: '"Guests on the drive all ask for a T. rex."',
  field: '"Plant a field and the land feeds more."',
  runway: '"Airstrip\'s full! A runway lands 400 a month."',
  ice: '"Mammoths land in six months. Mark out their ground on the high land."',
}

function firstHour(seed: number): string[] {
  let island: Island = islandStart(seed, zooOf('firstTimer', seed, zooSourceLive('firstTimer', seed)))
  const said = new Set<Line>()
  const learned = new Set<string>()
  let minute = 0
  const safaris: number[] = []
  let roam: number | null = null
  let hunt: number | null = null
  let wantSafari = false
  const rows: string[] = []
  let crashSeen = false
  const cashAt: string[] = []
  while (!island.cut && minute < MINUTES) {
    const raise = IDLE ? raiser(island) : null
    const hand: string[] = []
    const lines: Line[] = []
    let clicks = 0
    let news = 0
    let lost = 0
    const click = (c: IslandClick, what: string): boolean => {
      const r = islandClick(island, c)
      if (!r.ok) return false
      island = r.island
      clicks++
      const kind = c.do === 'pack' || c.do === 'herd' ? 'stock' : c.do === 'set' ? `set ${c.to}` : c.do === 'build' ? c.what : c.do
      if (!learned.has(kind)) { learned.add(kind); news++; lost += kind === 'keep' ? PACE.lost.keep : kind === 'station' ? PACE.lost.station : 0 }
      hand.push(what)
      return true
    }
    const press = (b: Button | null | undefined, what: string): boolean => !!b && b.offer.ok && click(b.click, what)
    const say = (l: Line): void => { if (!said.has(l)) { said.add(l); lines.push(l) } }
    const v = (): IslandView => islandView(island)
    const zoneOf = (z: number | null): ZoneView | null => (z === null ? null : v().zones[z]!)
    // The crates, by the plane.
    if (v().crates.length) { say('crates'); for (const c of v().crates) click({ do: 'pen', zone: v().landing.zone, crate: c.crate }, `${c.name} the ${c.species} penned`) }
    // The council met: the first zone, Tours, a dozen gallimimus.
    const councilMet = v().decided.some((d) => d.id === 'council' && d.how !== 'missed')
    // A letter stalled short with beds to spare: the assistant's next idea (07 section 7; the rules' LetterView.stalled).
    const L0 = v().letter
    if (L0?.stalled && safaris.length < 3 && safaris.every((z) => !!zoneOf(z)!.open!.sign?.pack)) { say('stall'); wantSafari = true }
    if ((councilMet && safaris.length === 0) || wantSafari) {
      say('zone')
      // The safari's land: grass, else scrub or forest (a dozen prey cannot double on beach or high land).
      const rank = (t: string): number => ['grass', 'scrub', 'forest'].indexOf(t)
      const grass = v().zones.filter((z) => z.land === 'wild' && z.take.ok && rank(z.terrain) >= 0).sort((a, b) => rank(a.terrain) - rank(b.terrain) || a.priceM - b.priceM)[0]
      if (grass && click({ do: 'take', zone: grass.zone }, `takes zone ${grass.zone} (${grass.terrain}, $${grass.priceM}M)`)) { safaris.push(grass.zone); wantSafari = false }
    }
    for (const safari of safaris) {
      if (zoneOf(safari)!.open!.setting === 'locked') {
        say('tours')
        const t = zoneOf(safari)!.open!.switch[1]!
        if (t.offer.ok) click({ do: 'set', zone: safari, to: 'tours' }, `Tours on ${safari} ($${t.offer.priceM}M; hover: +$${t.payM.toFixed(1)}M a month, ${t.guests} in beds of ${t.wanted.toFixed(0)} wanting, ${t.beds} beds)`)
      }
      if (!zoneOf(safari)!.open!.sign?.prey) {
        say('prey')
        const lot = v().animals.find((a) => a.kind === 'gallimimus')!.drop.find((d) => d.zone === safari)!
        press(lot.loose, `a dozen gallimimus on ${safari} ($12M)`)
      }
      // The prey doubled: six raptors.
      const sg = zoneOf(safari)!.open!.sign
      if (sg?.prey && sg.prey.n >= 24 && !sg.pack) {
        say('raptors')
        const lot = v().animals.find((a) => a.kind === 'velociraptor')!.drop.find((d) => d.zone === safari)!
        if (press(lot.loose, `six raptors on ${safari} ($12M)`)) {
          const s = zoneOf(safari)!.open!.sign!.pack!
          hand[hand.length - 1] += `: sign ${s.n} raptors, ${s.red} red${s.starvesIn !== null ? `, too soon: one starves in ${s.starvesIn}` : ''}`
        }
      }
    }
    const safari = safaris[0] ?? null
    const sign = safari !== null ? zoneOf(safari)!.open!.sign : null
    // A red head: the keep at the suggestion.
    for (const z of v().zones.filter((x) => x.open?.sign?.keep && x.open.sign.pack && x.open.sign.pack.red > 0 && x.open.sign.keep!.n === null)) {
      say('keep')
      press(z.open!.sign!.keep!.suggest, `keep ${z.open!.sign!.keep!.suggested} on ${z.zone}`)
    }
    // The chip under the band: the lit pieces, in the bar's order, while they are lit.
    for (const zone of [...safaris, roam, hunt]) {
      for (let k = 0; k < 4; k++) {
        const z = zoneOf(zone)
        const piece = z?.open?.chip ? z.open.build.find((b) => b.lit && b.what !== 'resort' && b.what !== 'stable' && b.what !== 'restaurant' && b.offer.ok) : undefined
        if (!piece) break
        say('chip')
        if (!click({ do: 'build', zone: zone!, what: piece.what }, `${piece.what} on ${zone} (+${piece.adds}, $${piece.offer.ok ? piece.offer.priceM : 0}M)`)) break
      }
    }
    // Beds full: a resort.
    if (v().landing.bedsFull) {
      say('beds')
      const where = safari ?? v().landing.zone
      const r = v().zones[where]!.open!.build.find((b) => b.what === 'resort')!
      press({ click: { do: 'build', zone: where, what: 'resort' }, offer: r.offer }, `a resort on ${where} ($12M)`)
    }
    // The Tourist Board's letter, raptors in: a second zone, triceratops to roam, the stable.
    const letter = v().letter
    if (letter && letter.id !== 'council' && sign?.pack && roam === null && v().cashM >= 4 + 20 + 1) {
      const land = v().zones.filter((z) => z.land === 'wild' && z.take.ok && z.terrain !== 'forest').sort((a, b) => a.priceM - b.priceM)[0]
      if (land && click({ do: 'take', zone: land.zone }, `takes zone ${land.zone} (${land.terrain})`)) {
        roam = land.zone
        say('stable')
        click({ do: 'set', zone: roam, to: 'roam' }, `Roam on ${roam}`)
        const lot = v().animals.find((a) => a.kind === 'triceratops')!.drop.find((d) => d.zone === roam)!
        press(lot.loose, `four triceratops on ${roam} ($20M)`)
      }
    }
    if (roam !== null) { const st = zoneOf(roam)!.open!.build.find((b) => b.what === 'stable')!; if (st.lit) press({ click: { do: 'build', zone: roam, what: 'stable' }, offer: st.offer }, `a stable on ${roam} ($10M)`) }
    // A pack cut to its keep (the surplus sold): hovering Hunt, a forest zone set to Hunt, where the surplus goes.
    const cut = safaris.some((z) => { const m = zoneOf(z)!.open!.lastMonth; return !!m && m.sold + m.served > 0 })
    if (cut && hunt === null) {
      const land = v().zones.filter((z) => z.land === 'wild' && z.take.ok).sort((a, b) => (a.terrain === 'forest' ? 0 : 1) - (b.terrain === 'forest' ? 0 : 1) || a.priceM - b.priceM)[0]
      if (land && v().cashM >= land.priceM + 1 && click({ do: 'take', zone: land.zone }, `takes zone ${land.zone} (${land.terrain})`)) {
        hunt = land.zone
        say('hunt')
        const hv = zoneOf(hunt)!.open!.switch[3]!
        click({ do: 'set', zone: hunt, to: 'hunt' }, `Hunt on ${hunt} (hover: +$${hv.payM.toFixed(1)}M a month; keep ${zoneOf(hunt)!.open!.sign?.keep?.n ?? 'at the suggestion'})`)
      }
    }
    // The investors' letter: a T. rex in a pen on the drive.
    if (letter?.id === 'investors' && safari !== null && !v().zones.some((z) => z.pens.some((p) => p.species === 'tyrannosaurus'))) {
      say('trex')
      const lot = v().animals.find((a) => a.kind === 'tyrannosaurus')!.drop.find((d) => d.zone === safari)!
      press(lot.pen, `a T. rex penned on ${safari} ($31M)`)
    }
    // The Ice Age's letter: the high zone marked, then its parts staked as the month allows; the Nth part is the cut.
    const ice = v().ice
    if (ice) {
      say('ice')
      if (ice.zone === null) {
        const m = ice.mark.filter((x) => x.offer.ok).sort((a, b) => (a.offer.ok ? a.offer.priceM : 0) - (b.offer.ok ? b.offer.priceM : 0))[0]
        if (m) click({ do: 'ice', zone: m.zone }, `marks the high zone ${m.zone} (part 1 of ${ice.of})`)
      }
      while (!island.cut && v().ice!.zone !== null && v().ice!.stake.offer.ok) click({ do: 'stake' }, `stakes part ${v().ice!.parts + 1}`)
      if (island.cut) { hand.push(`the cut at part ${island.ice.asked !== null ? island.ice.parts : '?'}`); rows.push(MD ? `| ${minute.toFixed(1)} | ${island.month} | ${hand.join('; ')} | ${lines.map((l) => SAYS[l]).join(' ')} | the night |` : [minute.toFixed(1), island.month, hand.join('; ')].join('\t')); minute += clicks * PACE.clickMin + news * PACE.newKindMin + lost; break }
    }
    // The field after a crash or a falling herd; the runway when the seats are full.
    for (const z of v().zones.filter((x) => x.open?.plantLit)) { say('field'); press({ click: { do: 'plant', zone: z.zone }, offer: z.open!.plant }, `a field on ${z.zone}`) }
    if (v().landing.seatsFull) { say('runway'); press({ click: { do: 'runway' }, offer: v().landing.buildRunway }, 'the runway ($20M)') }
    // The month's end.
    const end = islandClick(island, { do: 'endMonth' })
    if (!end.ok) break
    island = end.island
    const rep = end.month!
    if (rep.zones.some((z) => z.crashed) && !crashSeen) { crashSeen = true; lost += PACE.lost.crash; hand.push('a pack crashed') }
    const after = islandView(island)
    const L = after.letter
    const bar = `$${after.cashM.toFixed(1)}M; ${after.guests} in beds of ${after.wanted.toFixed(0)} wanting, ${after.beds} beds; ${L ? `${L.id} ${L.count} of ${L.ask} by month ${L.by}` : 'no letter'}${rep.grantM ? `; the ${rep.letter && 'id' in rep.letter ? rep.letter.id : ''}'s grant +$${rep.grantM}M` : ''}`
    if (IDLE && rep.letter && rep.letter.how !== 'bridged') cashAt.push(`${rep.letter.id} ${rep.letter.how} at month ${rep.month}: $${island.cashM.toFixed(0)}M`)
    const did = hand.length ? hand.join('; ') : `**nothing to do**: ends the month${IDLE ? (raise ? ` (would raise guests or pay: ${raise})` : ' (idle: nothing would raise guests or pay)') : ''}`
    const said2 = lines.map((l) => SAYS[l]).join(' ')
    rows.push(MD ? `| ${minute.toFixed(1)} | ${rep.month} | ${did} | ${said2} | ${bar} |` : [minute.toFixed(1), rep.month, did, said2, bar].join('\t'))
    minute += PACE.monthMin + clicks * PACE.clickMin + news * PACE.newKindMin + lost
  }
  rows.push(`${MD ? '' : '  '}${island.cut ? `The cut by the ${island.cut.by} at month ${island.cut.month}` : `Month ${island.month}`}, island minute ${minute.toFixed(1)}`)
  if (IDLE) rows.push(`${MD ? '' : '  '}Money: ${[...cashAt, `at the cut $${island.cashM.toFixed(0)}M`].join('; ')}`)
  return rows
}

for (const seed of SEEDS) {
  console.log(`\nseed ${seed} (the first-timer's zoo${seed % 2 ? ', lobbied' : ''}; ${LIGHTS_NOTE})`)
  if (MD) console.log('| Island min | Month | What the hand does | The line | The top bar at the month\'s end |\n|---|---|---|---|---|')
  for (const r of firstHour(seed)) console.log(r)
}
