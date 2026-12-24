import re
def rd(p): return open(p).read()
def wr(p,s): open(p,'w').write(s)
R=re.compile(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n",re.S)
def res(p,new):
    s=rd(p); n=len(R.findall(s)); assert n==len(new),(p,n); it=iter(new)
    wr(p,R.sub(lambda m:next(it)(m.group(1),m.group(2)),s))
def sub(p, pairs):
    s=rd(p)
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    wr(p,s)
res('src/contract/game.ts',[lambda a,b:b+''.join(l+'\n' for l in a.split('\n') if 'journey' in l and 'laidOn' not in l or 'The night across the island' in l)])
def on(a,b): return b
res('src/core/breach/oneNight.ts',[on])
res('src/core/save.ts',[on,lambda a,b:''])
W='''import { withOneNight } from '../../core/breach/oneNight.ts'
import { layLeg } from '../../core/journey/legs.ts'
import { openNight } from '../../core/keep/nightKeep.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { Cuttable } from '../../core/areas/night.ts'

/** A cut to lay the night on, or a leg of the journey over an island (R339); and the night that was left on it (`encodeNight`'s text). */
export type LayAsk = ({ readonly cut: BreachAct; readonly built?: MapSource; readonly how?: Laying } | { readonly isle: Cuttable; readonly journey: Journey }) & { readonly left?: string }

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayAsk>) => void) | null; postMessage(night: BreachAct | null): void }
thread.onmessage = ({ data }) => {
  const laid = 'isle' in data ? layLeg(data.isle, data.journey) : withOneNight(data.cut, { built: data.built, how: data.how })
  thread.postMessage(data.left === undefined ? laid : openNight(data.left, laid))
}
'''
res('src/game/app/oneNight.worker.ts',[lambda a,b:W])
C='''const asked = (cut: BreachAct, built?: MapSource): LayAsk => ({ cut, ...(built === undefined ? {} : { built: { pens: built.pens, grounds: built.grounds, terrain: built.terrain, kind: Array.from(built.kind) } }) })
/** What of the island a leg is laid from, and nothing that cannot be sent. */
const isleAsked = ({ seed, areas, bred, lost, day }: Cuttable, journey: Journey): LayAsk => ({ isle: { seed, areas, bred, ...(lost === undefined ? {} : { lost }), ...(day === undefined ? {} : { day }) }, journey })
'''
res('src/game/app/cutNight.ts',[lambda a,b:C])
sub('src/game/app/cutNight.ts',[
('''export const layOneNight = (cut: BreachAct, built?: MapSource): Promise<BreachAct> =>
  offThePage(asked(cut, built), async () => (await import('../../core/breach/oneNight.ts')).withOneNight(cut, { built }))
''','''export const layOneNight = (cut: BreachAct, built?: MapSource, how?: Laying): Promise<BreachAct> =>
  offThePage({ ...asked(cut, built), ...(how === undefined ? {} : { how }) }, async () => (await import('../../core/breach/oneNight.ts')).withOneNight(cut, { built, how }))

/** A leg of the night across the island (R339): its first, or one laid while he is still on the leg before. */
export const layNextLeg = (isle: Cuttable, journey: Journey): Promise<BreachAct> =>
  offThePage(isleAsked(isle, journey), async () => (await import('../../core/journey/legs.ts')).layLeg(isle, journey))
'''),
('''/** Seconds the picture takes to go. */''','''/** The same for a night left on a leg of the journey: `journey` is the one written with it (nightKeep.ts `journeyIn`). */
export const layLegLeft = (left: string, isle: Cuttable, journey: Journey): Promise<BreachAct | null> =>
  offThePage({ ...isleAsked(isle, journey), left }, async () => {
    const [{ layLeg }, { openNight }] = await Promise.all([import('../../core/journey/legs.ts'), import('../../core/keep/nightKeep.ts')])
    return openNight(left, layLeg(isle, journey))
  })

/** Seconds the picture takes to go. */'''),
])
res('src/game/areas/isleDay.ts',[
 lambda a,b:"    whileItIsLaid(far === null ? layOneNight(act, park) : layNextLeg(r.isle, far.act.journey!), (night) => playTheNight(r, night, park, !start.headless), true)\n",
 lambda a,b:'''      ...(night.journey === undefined ? {} : { legs: legsOf(r.isle) }),
      saving: keep && keptBy((act) => keep.night(isle, encodeNight(act, Date.now())), keep.works),
      morning: {
        ended(level, card, journey) {
          // R339: of every area the night went through.
          const [first, ...others] = journey === undefined ? [] : morningsOf(r.isle, journey, card)
          const report = first?.report ?? nightReportOf(park, level, card)
          enterIsle(r, { tick: r.tick, kind: 'morning', report, ...(others.length === 0 ? {} : { others }) })
          after = { run: r, night: report }
'''])
sub('src/game/areas/isleDay.ts',[
('''  const { act, park } = cutArea(left.run.isle, chairIn(left.run.isle))!
  whileItIsLaid(layNightLeft(night, act, park), (laid)''','''  const { isle } = left.run, { act, park } = cutArea(isle, chairIn(isle))!
  // A night kept from before there was a journey (R339) is on the landing alone, and is played there to its end.
  const journey = journeyIn(night, isle)
  whileItIsLaid(journey === null ? layNightLeft(night, act, park) : layLegLeft(night, isle, journey), (laid)'''),
("import { encodeNight } from '../../core/keep/nightKeep.ts'","import { encodeNight, journeyIn } from '../../core/keep/nightKeep.ts'"),
("cutJourney, journeyOn, keptBy, layingOf, layNightLeft, layOneNight,","cutJourney, journeyOn, keptBy, layLegLeft, layNextLeg, layNightLeft, layOneNight,"),
])
sub('src/game/app/nightPage.ts',[("export { journeyOn, layNightLeft, layOneNight, whileItIsLaid } from './cutNight.ts'","export { journeyOn, layLegLeft, layNextLeg, layNightLeft, layOneNight, whileItIsLaid } from './cutNight.ts'")])
s=rd('src/core/journey/legs.ts')
i=s.index("/** The leg `j.leg` laid fresh"); j=s.index("/** Those of its own that got away by day")
s=s[:i]+'''/** The leg `j.leg` laid fresh, nobody on it yet: from the island and the journey and nothing else, so that a night left on it is laid again the same. */
export function layLeg(isle: Cuttable, j: Journey): BreachAct {
  const { leg } = j
  // The men and the books are the night's: those of its first area's cut.
  const first = cutArea(isle, j.areas[0]!)
  if (first === null) throw new Error(`the night has no ${j.areas[0]}`)
  if (leg.kind === 'road') return { ...roadNight(leg.road, first.act), journey: j }
  const how = layingOf(isle, j)
  if (how.chair === true) return { ...withOneNight({ ...first.act, level: awayFrom(first.act) }, { built: first.park, how }), journey: j }
  const cut = cutArea(isle, leg.area)
  if (cut === null) throw new Error(`the night has no ${leg.area}`)
  // Nobody waits at its huts, and it takes nobody.
  const { level } = cut.act
  const act: BreachAct = { ...cut.act, seed: first.act.seed, level: { ...level, detail: { injured: [], culled: [], inRoom: null, scattered: [] }, stations: level.stations.map((s) => ({ ...s, waiting: [] })) } }
  return { ...withOneNight({ ...act, level: worsened(awayFrom(act), act.park, how.late) }, { built: cut.park, how }), journey: j }
}

'''+s[j:]
s=s.replace("layLeg(isle, legAfter(isle, remembering(act), act.journey!.through!.to), act))","layLeg(isle, legAfter(isle, remembering(act), act.journey!.through!.to)))")
wr('src/core/journey/legs.ts',s)
sub('src/game/app/journeyLegs.ts',[("layNextLeg(isle, journeyToward(isle, act, to), act)","layNextLeg(isle, journeyToward(isle, act, to))")])
s=rd('src/core/journey/road.ts')
s=s.replace(", laidOn: { level: STUB, road: spec } })"," })").replace("  return { ...act, level: { ...act.level, loose:","  const whole = { ...act.level, loose:").replace("rounds: r.n }))] } }\n","rounds: r.n }))] }\n  return { ...act, level: whole, ground: fnv1a(JSON.stringify(whole)) }\n")
i=s.index("/** What a save writes in a road's place") if "/** What a save writes in a road's place" in s else None
if i:
    j=s.index("as unknown as BreachLevel\n",i)+len("as unknown as BreachLevel\n"); s=s[:i].rstrip()+"\n"+s[j:]
wr('src/core/journey/road.ts',s)
sub('src/core/keep/nightKeep.ts',[
("savedAt, breach: act.breach }, keepNegativeZero)","savedAt, ...(act.journey === undefined ? {} : { journey: act.journey }), breach: act.breach }, keepNegativeZero)\n\n/** The journey a night was left on (R339), with what one of an older version had not from one begun today on the same island; null: it was on the landing alone. */\nexport function journeyIn(text: string, isle: Isle): Journey | null {\n  try {\n    const { journey } = JSON.parse(text, restoreNegativeZero) as { journey?: Journey }\n    return journey === undefined || !Array.isArray(journey.areas) ? null : filled(journey, startJourney(isle), JOURNEY)\n  } catch { return null }\n}"),
("const WAY: Always<MapNight>","const JOURNEY: Always<Journey> = { areas: 1, owns: 1, seen: 1, done: 1, leg: 1, before: 1, past: 1 }\nconst WAY: Always<MapNight>"),
("const { up: _up, fell: _fell, feet,","const { up: _up, fell: _fell, jeep: _jeep, feet,"),
("    ...(was.cut ? { cut:","    // R340: where he comes in again on this leg, and the road's jeeps where they stand.\n    ...(was.arrived ? { arrived: { ...was.arrived, snapshot: snapshot(was.arrived.snapshot) } } : {}),\n    ...(fresh.jeeps ? { jeeps: fresh.jeeps } : {}),\n    ...(was.cut ? { cut:"),
("import type { RoomsNight, ZoneNight }","import type { Journey } from '../../contract/journey.ts'\nimport type { RoomsNight, ZoneNight }"),
("import { advanceBreach } from '../acts/breach.ts'\n","import { advanceBreach } from '../acts/breach.ts'\nimport type { Isle } from '../areas/state.ts'\nimport { startJourney } from '../journey/areas.ts'\n"),
])
