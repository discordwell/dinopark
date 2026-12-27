root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'


def edit(f, *pairs):
    s = open(root + f, encoding='utf-8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:100])
        s = s.replace(a, b)
    open(root + f, 'w', encoding='utf-8').write(s)


edit('src/contract/prowl.ts', (
    "what it has had of him with no gun in it: how often it was by him, or after him, and is gone again (`times`); whether it is by him now (`by`); a shot of his it has heard, and\n   * then it is none of these any more (`shot`); and since when it has stood before him and knows him (`met`). Absent: nothing yet.\n   */\n  readonly his?: { readonly times: number; readonly by?: true; readonly shot?: true; readonly met?: Tick }\n",
    "what it has had of him that did it no hurt: how often it was by him, or after him, and is gone again (`times`); whether it is by him now (`by`); a shot of his it has heard that hurt\n   * one, or that went close by it, and then it is none of these any more (`hurt`, R401); since when it has stood before him and knows him (`met`); and how many shots that hit nobody have gone off near it of late, and\n   * when the last did (`bangs`). Absent: nothing yet.\n   */\n  readonly his?: { readonly times: number; readonly by?: true; readonly hurt?: true; readonly met?: Tick; readonly bangs?: { readonly n: number; readonly at: Tick } }\n"))
edit('src/contract/breach.ts', (
    "he carries a gun and has not fired it all night. Absent: he has, or it is no night with his own hands. */",
    "he carries a gun and has hurt nothing with it all night (R401: that it has spoken is no matter). Absent: he has, or it is no night with his own hands. */"))
edit('src/contract/ownHands.ts', (
    "  readonly fell?: number\n  readonly fellAt?: Tick\n",
    "  readonly fell?: number\n  readonly fellAt?: Tick\n  /** R401: a shot of his has hit an animal tonight. Absent: none has. */\n  readonly hurtOne?: true\n"))
edit('src/core/acts/breach.ts', (
    "b.hands.shotAt === undefined && b.armed ? { quiet: true as const }",
    "b.hands.hurtOne !== true && b.armed ? { quiet: true as const }"), (
    "  if (fell > 0) b = { ...b, hands: taught(b.hands!, fell, b.tick) }\n",
    "  if (fell > 0) b = { ...b, hands: taught(b.hands!, fell, b.tick) }\n  // R401: and that he has hurt one is known of him, not that he has fired.\n  if ((shotHit !== null || shotBigOne) && b.hands !== undefined && b.hands.hurtOne !== true) b = { ...b, hands: { ...b.hands, hurtOne: true } }\n"))
edit('src/core/data/prowl.ts', (
    "export const KNOWS_HIM = {",
    "/**\n * R401 (playtest far-9, who has worked with dogs for eleven years and does not shoot at animals: \"I pointed the rifle straight up and FIRED ONE SHOT AT THE SKY. BOTH RAN\"): a bang that hits nobody drives off a pair that is\n * about him, or after him, and hears it no farther off than `metres`: the first runs far, the next within `tires` seconds of it only out of his way, and any after that finds it used to it. It is as loud as ever, and calls\n * whoever hunts within its hearing. What is meant for one it knows: a shot that goes by within `misses.by` of one no farther off than `misses.metres` is as if it had hurt it.\n */\nexport const BANG = { metres: 24, runs: [[46, 34, 24], [15, 10]] as readonly (readonly number[])[], tires: 110, misses: { metres: 16, by: 1.4 } } as const\n\nexport const KNOWS_HIM = {"))
s = open(root + 'src/core/data/prowl.ts', encoding='utf-8').read()

k = 'src/core/breach/animals/knowsHim.ts'
edit(k, (
    "A pair that has gone by him and\n * away again twice, or been after him and given him up, and has never heard a shot of his, does not come",
    "A pair that has gone by him and\n * away again twice, or been after him and given him up, and that he has never hurt one within hearing of, does not come"), (
    "Unless he runs from it, or fires. Whoever shoots has his night as it was: nothing of this is his.\n */",
    "Unless he runs from it, or hurts one. Whoever shoots them has his night as it was: nothing of this is his.\n *\n * R401 (playtest far-9: bitten, it fired at the sky and hit nobody, \"BEST MOMENT so far\"; until then whoever had heard his gun once never knew him any more): what they know of him is whether he has hurt one of them, and\n * not whether his gun has spoken. A bang that hits nobody is a fright: the pair near by runs (prowl.ts `BANG`) and begins its count again, and may come to know him later the same night. One that hurt an animal is told by\n * its cry and its blood to all who hear it. And a shot that misses one close by is meant for it, and it knows that as well as if it had been hit: it was looked at down a barrel, and the crack went by its head.\n */"), (
    "/** Whether it has had him by it often enough, and never heard his gun. */",
    "/** Whether it has had him by it often enough, and he has hurt none that it knows of. */"), (
    "K.on && m.his?.shot !== true &&", "K.on && m.his?.hurt !== true &&"), (
    "/** What it keeps of him after this tick: `was` before it, `now` as it thinks. `loud`: a shot this tick. */\nexport function kept(was: PairMind, now: PairMind, pair: readonly Actor[], player: PlayerState, loud: MadeSound | undefined, tick: Tick): PairMind {\n  if (!K.on) return now\n  const his = now.his ?? NONE, put = (to: His): PairMind => (to === his ? now : { ...now, his: to })\n  if (his.shot === true) return now\n  if (loud?.kind === 'shot' && pair.some((a) => distance(a.at, loud.at) <= loud.metres)) return put({ times: 0, shot: true })\n",
    "/** How many bangs that hit nobody it has had near it of late. */\nexport const bangsOf = (m: Pick<PairMind, 'his'>, tick: Tick): number => (m.his?.bangs !== undefined && tick - m.his.bangs.at <= BANG.tires * TICK_HZ ? m.his.bangs.n : 0)\n/** Whether his shot goes by close to one of them, from where he looks. */\nconst goesBy = (you: PlayerState, a: Actor): boolean => {\n  const d = sub(a.at, you.at), f = { x: -exact.sin(you.yaw), z: -exact.cos(you.yaw) }, along = d.x * f.x + d.z * f.z, M = BANG.misses\n  return along > 0 && along <= M.metres && Math.abs(d.x * f.z - d.z * f.x) <= M.by && Math.abs(0.7 + (along * exact.sin(you.pitch)) / Math.max(0.05, exact.cos(you.pitch))) <= M.by + 0.4\n}\n\n/** What it keeps of him after this tick: `was` before it, `now` as it thinks. `loud`: a shot this tick; `hits`: it hit an animal. */\nexport function kept(was: PairMind, now: PairMind, pair: readonly Actor[], player: PlayerState, loud: MadeSound | undefined, tick: Tick, hits = false): PairMind {\n  if (!K.on) return now\n  const his = now.his ?? NONE, put = (to: His): PairMind => (to === his ? now : { ...now, his: to }), off = loud?.kind !== 'shot' ? Infinity : Math.min(...pair.map((a) => distance(a.at, loud.at)))\n  const bangs = off <= BANG.metres ? { bangs: { n: bangsOf(was, tick) + 1, at: tick } } : his.bangs === undefined ? {} : { bangs: his.bangs }\n  if (loud?.kind === 'shot' && off <= loud.metres) return put({ times: 0, ...bangs, ...(his.hurt === true || hits || pair.some((a) => goesBy(player, a)) ? { hurt: true as const } : {}) })\n  if (his.hurt === true) return now\n"), (
    "return put({ times: his.times, met: tick })", "return put({ ...without(his), met: tick })"), (
    "import { KNOWS_HIM as K } from '../../data/prowl.ts'\n", "import { BANG, KNOWS_HIM as K } from '../../data/prowl.ts'\nimport { TICK_HZ } from '../../data/scale.ts'\n"))

p = 'src/core/breach/animals/prowl.ts'
edit(p, (
    "loud, called: called.get(m.pack), felled, last, other })", "loud, called: called.get(m.pack), felled, hits, last, other })"), (
    "    return kept(m, now, pair, player, loud, input.tick)\n", "    return kept(m, now, pair, player, loud, input.tick, hits)\n"), (
    "  const next = minds.map((was): PairMind => {\n", "  const hits = input.shotHit !== null\n  const next = minds.map((was): PairMind => {\n"), (
    "  // R386: once it has run off, a pair goes its own way (temper.ts); it bites nobody till those seconds are over all the same.\n",
    "  // R401: a bang near by that hits nobody, and it is off, whatever it was about; those that know his gun know better (learned.ts), and what is kept in a pen has nowhere to go.\n  if (now.loud?.kind === 'shot' && !now.hits && pen === null && !asleepIn && learned === undefined && (m.knows === 'coming' || m.knows === 'searching' || m.knows === 'curious' || (m.knows === 'ending' && m.ends!.how !== 'flees'))\n    && !pair.some((a) => a.mode === 'leap') && pair.some((a) => distance(a.at, now.loud!.at) <= BANG.metres)) {\n    const far = BANG.runs[bangsOf(m, tick)], off = far === undefined ? null : fleesFrom(level, calmed(m), endNow(undefined), spot(now.loud.at), far)\n    if (off !== null) return off\n  }\n  // R386: once it has run off, a pair goes its own way (temper.ts); it bites nobody till those seconds are over all the same.\n"))
edit('src/core/breach/animals/ends.ts', (
    "export function fleesFrom(level: BreachLevel, m: PairMind, now: EndNow, gun: Spot): PairMind | null {\n  const lead = now.pair[0]!, away = yawOf(gun, lead.at)\n  for (const metres of TEMPERS.runs.metres) {",
    "export function fleesFrom(level: BreachLevel, m: PairMind, now: EndNow, gun: Spot, far: readonly number[] = TEMPERS.runs.metres): PairMind | null {\n  const lead = now.pair[0]!, away = yawOf(gun, lead.at)\n  for (const metres of far) {"))
w = 'tools/play/ways.ts'
edit(w, (
    "| 'clever' | 'turns' | 'never'\n", "| 'clever' | 'turns' | 'never' | 'sky' | 'skies'\n"), (
    "  if (way === 'never') { const hides = player('sneak', rides); return (act, still) => ({ ...hides(act, still), fire: false, aim: false }) }\n",
    "  if (way === 'never') { const hides = player('sneak', rides); return (act, still) => ({ ...hides(act, still), fire: false, aim: false }) }\n  if (way === 'sky' || way === 'skies') return firesUp(way === 'skies', rides)\n"), (
    "/** A player: the state in, his hands out. */\n",
    "/** R401 (playtest far-9): sneaks and fires at no animal; bitten, he fires once at the sky; `each`: and whenever one comes at him, not oftener than every three seconds. */\nfunction firesUp(each: boolean, rides: boolean): (act: BreachAct, still?: number) => FirstPersonInput {\n  const hides = player('never', rides)\n  let done = -1, up = -1\n  return (act, still) => {\n    const b = act.breach, tick = b.tick as number, input = hides(act, still), bit = (b.hurt?.at as number | undefined) ?? -1\n    const comes = each && hunters(b).some((a) => distance(a.at, b.player.at) < 16 && b.prowl?.find((m) => m.pack === a.pack)?.knows === 'coming') && tick - done > 3 * TICK_HZ\n    if (up < 0 && free(b) && has(b) > 0 && ((bit > done && tick - bit < 3 * TICK_HZ) || comes)) up = tick\n    if (up < 0) return Math.abs(b.player.pitch) > 0.6 ? { ...input, pitchDelta: -b.player.pitch } : input\n    if ((b.hands?.shotAt as number | undefined ?? -1) >= up || tick - up > 2 * TICK_HZ || !free(b)) { done = tick; up = -1; return { ...IDLE_INPUT, pitchDelta: -b.player.pitch } }\n    return { ...IDLE_INPUT, pitchDelta: 1.2 - b.player.pitch, fire: b.player.pitch > 1 && (tick - up) % 4 < 2 }\n  }\n}\n\n/** A player: the state in, his hands out. */\n"), (
    "<sneak|driver|clever|run|shoot|stand|turns>", "<sneak|driver|clever|run|shoot|stand|turns|never|sky|skies>"))
edit('tools/play/hidden.ts', (
    "node tools/play/hidden.ts <never|sneak|shoot|clever> <seed>", "node tools/play/hidden.ts <never|sky|skies|sneak|shoot|clever> <seed>"))
