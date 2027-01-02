/**
 * Why something that is written for the night comes in none of the nights neverComes.ts plays: what it waits for, or whose it is. The first that fits. What was there for him, and no scripted player does it, neverComes.ts says by itself
 * (thereTonight.ts). What stands on no line here is asked about: its cause may be gone, as it was with his men and with all that happens in a tunnel (2027-01-02).
 */
const OLD = 'the night of before its map, its keepers\' rooms and its shutters (until 2026-12-24): every night a player gets, the island\'s or a falling zoo\'s, is laid by oneNight.ts and has those; the tests still play it', ZOO = 'the night of a zoo that falls, which has one park and no roads', DAY = 'the day\'s, and the evening\'s on the control screen', HAND = 'a person\'s hand: no scripted player does it', RARE = 'rare: '
export const WHY: readonly (readonly [of: RegExp, why: string])[] = [
  [/^sound (build|move|ui|verdict|park|day|dart|island|truck|hand|chair|desk|play|line|gates)\./, DAY],
  [/^thing (person\.guest|prop\.sign\.(exhibit|regulation|pip)|marker\.relay|relay\.box|platform\.viewing)$/, DAY],
  // acts/breach.ts asks `level.way === undefined` or a job's lever for these; breach/opening.ts has the claw in the dome; animals/pack.ts the packs without rounds.
  [/^event (relayAlreadyOn|holdProgress|jobPulled|lastSocket|doorOpen|doorBarred|containFailed|ended ending=contain|stationDead|memberJoined|pack[A-Z]\w*|flareThrown|flaresTaken|clawTear|grab|chomp|raptorDrop|pairLooks|rifleFull|rifleTaken|strikeEnd why=(station|member)|mended why=(quiet|station)|animalLooks)\b/, OLD],
  [/^act (big contain|mode search)$/, OLD],
  [/^sound (pack\.\w+|pistol\.\w+|job\.\w+|relay\.\w+|bulkhead\.shut|contain\.failed|night\.siren|radio\.static|player\.mend\.(quiet|station)|player\.hurt|rack\.(empty|full)|breath\.gasp|sting\.ending|animal\.(near|turn|hiss))$/, OLD],
  [/^thing (bunker\.\w+|opening\.(claw|eye|map|tunnel)|tunnel\.keeper(\.hatch)?|animal\.apex)$/, OLD],
  [/^line you\.(one|lockdown|locked)$/, `${ZOO}; across the island "you.road" and the pieces of HELD_BY stand in their place (view/speech.ts)`],
  // The airfield's radio and wrecks stand on the landing (way.airfield), and the night leads past them to the gate.
  [/^(event (radio|wrecksFound|lockdown at=airfield)|line (radio\.\w+|you\.(wreck|roads|gates))|sound (wreck\.creak|radio\.\w+))\b/, 'the airfield on the landing: none of these players goes there, for nothing asks him to'],
  [/^event (pane|lamp)\b/, 'only where he built a glass tunnel, or at the hand lamp behind a hall\'s machine'],
  [/^event prowl what=letsGo$/, `${RARE}a pair that had half noticed him finds that there is nothing, and lets it be (animals/prowl.ts)`],
  [/^thing (fp\.\w+|fx\.(muzzle|tracer)|opening\.porch)$/, 'drawn by the page itself (src/game/fp), and on no list of what stands about'],
  [/^(event (drawn|hands|shot) gun=rifle|event (dryFire|points|chest|bottle|punched|cable|coaster|dinner|trolley|handled|winds|phoneLifted|pipeKnocked|unasked|hallHold|hallDone|fed|binds did=none|refilled|rackEmpty|memberWaits)\b|event (wires what=(letsGo|stings)|hands did=\w+|townOwes how=(says|knocks|gun)|firstTime what=eye|jeep what=(horn|shuts|clicks|grips|groans)|blocked blocker=\w+|blocked against=water|blocked stance=crouch))/, HAND],
  [/^(line (eye\.|you\.eye|you\.dry|you\.wet|near\.|mine\.|saw\.|minute\.)|scene home \w+|scene dear runs)$/, HAND],
  [/^sound (aid\.none|revolver\.(click|eased)|rifle\.(dry|reload)|magazine\.\w+|lever\.\w+|rounds\.box|lamp\.(out|on)|still\.\w+|find\.\w+|wire\.(slides|spits|stings)|crank\.torn|bottle\.\w+|eat\.\w+|dinner\.\w+|trolley\.\w+|hall\.(beam|bell|cord|damper|feed|give|hoist|smoke)|way\.(tap|breath|phone)|voice\.say|player\.(thrown|die|wake)|jeep\.\w+|station\.dead|gate\.(leans|scrapes))$/, HAND],
  [/^(event (grateGives|grateGroans|breaksIn|climbsHole|growlsDown)|act knows above|sound grate\.(earth|falls|groans)|thing grate\.\w+)/, `${RARE}something heavy over an iron grate while he is under it`],
  [/^(event (brink|turnedBack|fell|landed|gateStill|handSlips|windup\b.*|backedOff|flinch|watches|wakes|stirs|animalLooks|openingTakes|domeBlow|doorBites|doorBolts of=way|bigOneLeaves|strikeEnd why=\w+)|act (mode (swing|stunned)|plan \w+|ends \w+|does (sleeps|screams)|penned (eats|runs)|knows atGlass))/, `${RARE}it hangs on what an animal does, or on a slip of his`],
  [/^(sound (cable|lift|train|coaster|fountain|pane|garden)\.\w+|thing (coaster|line|camp|garden|built|tunnel\.glass|building\.(heart|lab|yard|strongpoint)|platform|corner|vehicle|fence|gate\.pen|plant|ground|prop\.(bench|bin|flowerbed|parasol|ices|balloons|flags|sign\.place|sign\.gate|rail\.bank|escape|saddle|dropped|debris|jeep|fall|drops|carcass|spoor|stile))\b.*)$/, 'only where he built it by day, or where that kind of ground is'],
  [/^thing (animal\.mammoth|fx\.spark)$/, `${RARE}an animal of the north, or a job\'s lever in the night of before`],
  [/^(hall \w+|event (behind|way)\b.*|sound (hall|behind|over|way|eat|house)\.\w+|thing keeper\.\w+(\.\w+)*|scene (passing|field|felt|place|shut|dear) \w+|tide .*|sound (field|stir|round|step|felt|far|animal|animal\.\w+|shutter|find|hatch|door)\.\w+(\.\w+)?|event (tunnel|find|nightStirs|jeep)\b.*|event dinner.*)$/, 'one of many: a night has some of them and another night others'],
  [/^(line (was\.|lost\.|gone\.|shout\.)|event (guardSaves|reloaded|hurt|hit|mended)\b.*|morning (card died|card says who died|lost fell|memorial \w+|deed (fell|held)|card injured|lost first))$/, `${RARE}a man has to fall for him, or he himself`],
  [/^morning (deed (lamp|bottle|dinner|train|rode|led|home)|told of \w+)$/, HAND],
]
