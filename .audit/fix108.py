root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:100])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


edit('src/contract/prowl.ts',
     ("and how many shots that hit nobody have gone off near it of late, and\n   * when the last did (`bangs`). Absent: nothing yet.", "and when a bang that hit\n   * nobody last sent it off (`bang`). Absent: nothing yet."),
     ("readonly bangs?: { readonly n: number; readonly at: Tick } }", "readonly bang?: Tick }"))
edit('src/contract/ownHands.ts',
     ("  readonly hurtOne?: true\n", "  readonly hurtOne?: true\n  /** R401: how many shots of his that hit nobody have gone off of late, and when the last did (data/prowl.ts `BANG`): all that hunt him have heard them, one by one or from one another. Absent: none. */\n  readonly bangs?: { readonly n: number; readonly at: Tick }\n"))
edit('src/contract/breach.ts',
     ("  /** R372: which area of the night this is, the first 1; on a road the one he comes from. Absent: a night on one park. */\n", "  /** R401: how many shots that hit nobody he has fired of late, before this tick. Absent: none. */\n  readonly bangs?: number\n  /** R372: which area of the night this is, the first 1; on a road the one he comes from. Absent: a night on one park. */\n"))
edit('src/core/acts/breach.ts',
     ("    ...(b.hands !== undefined && b.hands.hurtOne !== true && b.armed ? { quiet: true as const } : {}),\n", "    ...(b.hands !== undefined && b.hands.hurtOne !== true && b.armed ? { quiet: true as const } : {}), ...(bangsNow(b.hands, b.tick) > 0 ? { bangs: bangsNow(b.hands, b.tick) } : {}),\n"),
     ("hands: { ...b.hands, hurtOne: true } }\n", "hands: { ...b.hands, hurtOne: true } }\n  else if (shotFrom !== null && shotHit === null && !shotBigOne && b.hands !== undefined) b = { ...b, hands: { ...b.hands, bangs: { n: bangsNow(b.hands, b.tick) + 1, at: b.tick } } }\n"))
edit('src/core/data/prowl.ts',
     ("at the first it runs some way, at the next within `tires` seconds only out of his way, and at any after that it is used to it.", "at the first it runs some way, at the next within `tires` seconds only out of his way, and after that none of them minds it: they have\n * all heard it, and nobody was the worse for it (HandsState.bangs)."),
     ("made a night\n * safe, 1.8 bites against 4.9 of one who never fires.)", "made a night\n * safe, 1.8 bites against 4.9 of one who never fires; with each pair counting its own bangs, 2.3.)"))
edit('src/core/breach/animals/knowsHim.ts',
     ("/** How many bangs that hit nobody it has had near it of late. */\nexport const bangsOf = (m: Pick<PairMind, 'his'>, tick: Tick): number => (m.his?.bangs !== undefined && tick - m.his.bangs.at <= BANG.tires * TICK_HZ ? m.his.bangs.n : 0)\n",
      "/** How many shots that hit nobody he has fired of late. */\nexport const bangsNow = (h: Pick<HandsState, 'bangs'> | undefined, tick: Tick): number => (h?.bangs !== undefined && tick - h.bangs.at <= BANG.tires * TICK_HZ ? h.bangs.n : 0)\n/** Whether it is off, or back, from a bang. */\nexport const banged = (m: Pick<PairMind, 'his' | 'ends'>, tick: Tick): boolean => m.ends?.how === 'flees' && m.his?.bang !== undefined && tick - m.his.bang <= 30 * TICK_HZ\n"),
     ("  const bangs = off <= BANG.metres ? { bangs: { n: bangsOf(was, tick) + 1, at: tick } } : his.bangs === undefined ? {} : { bangs: his.bangs }\n", "  const bang = loud?.kind === 'shot' && now.knows === 'ending' && now.ends?.how === 'flees' && now.ends.since === tick ? { bang: tick } : his.bang === undefined ? {} : { bang: his.bang }\n"),
     ("return put({ times: 0, ...bangs, ...(his.hurt", "return put({ times: 0, ...bang, ...(his.hurt"),
     ("import type { Tick } from '../../../contract/ids.ts'\n", "import type { Tick } from '../../../contract/ids.ts'\nimport type { HandsState } from '../../../contract/ownHands.ts'\n"))
edit('src/core/breach/animals/prowl.ts',
     ("BANG.runs[bangsOf(m, tick)]", "BANG.runs[input.bangs ?? 0]"),
     ("m.ends!.leg === 0 && bangsOf(m, tick) > 0 &&", "m.ends!.leg === 0 && banged(m, tick) &&"),
     ("(m.ends!.how === 'flees' && bangsOf(m, tick) > 0 && ((m.pack as number) + bangsOf(m, tick)) % 2 === 0 ?", "(banged(m, tick) && ((m.pack as number) + (input.bangs ?? 0)) % 2 === 0 ?"),
     ("import { bangsOf, kept,", "import { banged, kept,"))
s = open(root + 'src/core/acts/breach.ts', encoding='utf-8').read()
i = s.index("import { stepMenHeard") if "import { stepMenHeard" in s else s.index("import { phoneSpeaks, pipeAnswers, stepMenHeard }")
s = s[:i] + "import { bangsNow } from '../breach/animals/knowsHim.ts'\n" + s[i:]
open(root + 'src/core/acts/breach.ts', 'w', encoding='utf-8').write(s)
edit('src/core/breach/animals/knowsHim.test.ts',
     ("for (const you of [sky, away]) expect(shot(60, false, you)).toEqual({ times: 0, bangs: { n: 1, at: b.tick } })", "for (const you of [sky, away]) expect(shot(60, false, you)).toEqual({ times: 0 })"),
     ("coming: BreachAct = { ...from, breach: { ...b, armed: true, prowl:", "coming: BreachAct = { ...from, breach: { ...b, armed: true, hands: { ...b.hands!, ...(n === 0 ? {} : { bangs: { n, at: b.tick } }) }, prowl:"),
     ("senser: b.actors.find((a) => a.pack === pack)!.id, ...(n === 0 ? {} : { his: { times: 0, bangs: { n, at: b.tick } } }) })) } }", "senser: b.actors.find((a) => a.pack === pack)!.id })) } }"))
