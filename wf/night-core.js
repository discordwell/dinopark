export const meta = {
  name: 'dinopark-night-core',
  description: "Design round 3: the core of the night. Research, five blind drafts with scripted nights, six judges, one synthesis (docs/design/05-night-core.md), two reviews and a revision",
  phases: [
    { title: 'Research', detail: 'the seven verdicts, the night as built, the reference parks as data' },
    { title: 'Drafts', detail: 'five designs written blind to each other, each with a scripted night' },
    { title: 'Collect', detail: 'the five drafts merged into one branch, every simulation run once' },
    { title: 'Judges', detail: 'six judges, one lens each' },
    { title: 'Synthesis', detail: "docs/design/05-night-core.md in the shape of 04" },
    { title: 'Review', detail: "against the words of the owner, and by an engineer who runs the simulation" },
    { title: 'Revise', detail: 'the synthesis answers its reviews' },
  ],
}
// ---- Standard workflow prefix: outage-safe and revivable (2026-11-21) ----
// Paste after `export const meta = {...}`. Call step() wherever the script would call agent().
// Keep the DONE line exactly as it is: `wf_revive.py rerun` replaces that one line.
const DONE = (args && args.done) || {} // wf-revive:done
const STOPPED = []          // { label, why } for every unit that stopped; return it with the results
const PROBE_WAIT_MIN = [2, 5, 10, 20, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30] // about 5.5 h, plus each probe's own retries
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
let gate = null             // while set, the API is thought to be down; resolves true when a probe answers
let apiGone = false         // set when the last probe failed: no new stage starts in this run
let probes = 0             // probe labels end in :tryN so wf_revive.py treats them as one stage, "probe"

function waitForApi(why) {
  if (gate) return gate
  log(`[outage] ${why}. New stages wait until a probe answers.`)
  gate = (async () => {
    for (const minutes of PROBE_WAIT_MIN) {
      const ok = await agent('Reply with the single word: ok', { label: `probe:try${++probes}`, model: 'haiku', effort: 'low' }).catch(() => null)
      if (ok !== null) return true
      await sleep(minutes * 60000)
    }
    return false
  })().then((up) => {
    gate = null
    apiGone = !up
    log(up ? `[outage] the API answers again (probe ${probes}).` : '[outage] still down after the last probe: remaining stages stop.')
    return up
  })
  return gate
}

function stop(label, why) {
  STOPPED.push({ label, why })
  log(`[stopped] ${label}: ${why}. Its unit goes no further; revive it with revive-workflow-agents.`)
  const e = new Error(`unit stopped at ${label}: ${why}`)
  e.unitStopped = true
  throw e
}

// One stage of one unit. Labels must be stable and unique: `build:<unit>`, `verify:<unit>:r2`.
// Returns the agent's result. Never returns null: a stage without a result throws, so no later stage runs.
// In pipeline() that drops the item and skips its remaining stages; in parallel() the thunk resolves to null;
// in plain sequential code wrap each unit in unit().
async function step(label, prompt, opts = {}) {
  const had = DONE[label]
  if (had !== undefined && !(had && had.$wait)) return had
  while (gate) await gate
  if (apiGone) stop(label, 'not started: the API did not come back')
  const call = had === undefined
    ? agent(prompt, { ...opts, label })
    : agent(`An agent outside this run is finishing the stage "${label}". Wait for the file ${had.$wait}: run \`until [ -s ${had.$wait} ]; do sleep 20; done; cat ${had.$wait}\` as one Bash call with a ten-minute limit, and again each time it times out. The file holds one JSON object, which is this stage's result. Return that same object as your result: the same keys with the same values. Do nothing else.`,
      { schema: opts.schema, phase: opts.phase, label: `${label}:wait` })
  let value = null
  let why = 'no result (an API error, an outage, or a skip)'
  try { value = await call } catch (e) {
    why = String((e && e.message) || e)
    if (!/^agent (stalled|lost its reply|abandoned)/.test(why)) throw e   // a script or spawn error: fail loudly
  }
  if (value === null || value === undefined) {
    waitForApi(`${label} returned no result`)
    stop(label, why)
  }
  return value
}

// For sequential code: `const a = await unit(async () => { ...one unit's step() calls... })`.
// A stop becomes null, so the other units go on.
async function unit(run) {
  try { return await run() } catch (e) { if (e && e.unitStopped) return null; throw e }
}
// End the script with `return finish({ ...results })`. If a probe is out, the run ends when the API answers,
// so the run's completion notice tells the main session that it can revive the stopped units now.
async function finish(result) {
  if (gate) await gate
  return { ...result, stopped: STOPPED }
}
// ---- end of prefix
const WORKER = '/home/user/.claude/plugins/cache/pstack-claude/pstack/0.9.147/skills/poteto-mode'
const BRIEF = '/home/user/coordinator/jobs/night-core/brief.md'
const CORE = '/home/user/trees/night-core'          // branch design/night-core
const R3 = `${CORE}/docs/design/round-3`
const JUDGES_DIR = '/home/user/coordinator/jobs/night-core/judges'
const HEAD = `Read ${WORKER}/worker.md before anything else. The poteto-mode skill file is ${WORKER}/SKILL.md.

This message is from the Dinopark coordinating agent, not from the owner. Nobody answers questions: choose, write down what you chose and why, and go on. Do not start subagents. Do not write claudepad.md. Never push, never commit on main, never touch /home/user/dinopark except to read. The machine is shared: one process at a time, and close what you start.`
const TAIL = 'This message is from the Dinopark coordinating agent, not from the owner.'

const DONE_SCHEMA = { type: 'object', properties: {
  files: { type: 'array', items: { type: 'string' } },
  summary: { type: 'string', description: 'at most ten lines' },
  doubts: { type: 'array', items: { type: 'string' } },
}, required: ['files', 'summary', 'doubts'] }

// ---------------------------------------------------------------- Research
phase('Research')
const research = await parallel([
  () => step('research:verdicts', `${HEAD}

Goal: a design round for the night of Dinopark starts in an hour, and five designers who must not read each other will each start from what seven strangers said after playing the night cold. You write the one digest they all read. Read ${BRIEF} first for what the round is.

Read every stranger's account under ${CORE}/docs/play/ (breach-a to breach-h: README.md and the per-park files; also first-night, second-night, fifth-night and first-timer if they are accounts of the night) and, for what was changed after each, ${CORE}/STATUS.md (the strangers paragraphs) and rulings R95 to R129 in ${CORE}/docs/design/03-rulings-from-the-owner.md.

Write ${R3}/research/verdicts.md (create the folders), 150 to 250 lines:
1. One table: stranger, build played, parks, verdict sentence in their words, bored / lost / afraid shares, time to first weapon, shots fired and at what, deaths, endings reached.
2. Each word of the owner's measure in turn (survival, horror, shooter): what every stranger said under it, in their own words, exactly quoted, with the file each quote comes from.
3. What they were doing minute to minute, as they describe it: the best and worst moments each named, exactly quoted.
4. What was changed after each pair of verdicts, and what the next strangers then said about that very thing: what moved (lost time, fear) and what never moved (the verdict, shortage, the rifle's purpose, the cost of death, deciding anything).
5. The five changes each stranger asked for, grouped: which are about place and reading (mendable under any design) and which are about what the game is.
6. Caveats on the instrument: frame rates, no pause, reading time on the game's clock; which findings that makes unreliable.
Quote exactly or do not use quotation marks. Do not propose a design. Write only that one file; run no git command that writes (another stage commits). Return the file path, a ten-line summary and your doubts.

${TAIL}`, { phase: 'Research', schema: DONE_SCHEMA }),
  () => step('research:inventory', `${HEAD}

Goal: a design round for the night of Dinopark starts in an hour, and five designers who must not read each other need to know exactly what the night is today before they keep, rework or delete it. You write the one inventory they all read. Read ${BRIEF} first for what the round is, and ${CORE}/docs/design/round-2/research/inventory.md for the inventory the last round had of the builder (match its plainness).

Read the night as built in ${CORE}: src/core/breach/**, src/level/**, src/core/scripted/** (the night's players), the night's constants under src/core/data/, src/core/view/firstPersonView.ts and the view models beside it, src/contract/breach.ts and level types, tools/night-trace.ts, docs/design/04-builder-core.md sections 7 and 8, src/core/frontback/night.ts (how a built park becomes a night), and the lanes' last reports in /home/user/coordinator/jobs/units/lane-gameplay-10.json, lane-look-12.json, lane-actors-5.json (their measured tables and their own lists of what is dull or broken). You may run \`node tools/night-trace.ts all all 10 quiet\` once (it takes a few minutes) for the band table as it stands.

Write ${R3}/research/inventory.md, 200 to 300 lines:
1. The night in the order a player meets it, from the cut to an ending: every part (the opening scene, the door, the map, the lead, relays and their holds, the door's relay, stations alive and dark, racks and rounds, flares, the detail and how a life is spent, saves and waking, the truce and warnings, packs and where they stand, the headline animal, large animals, the strongpoint and its lamps, the two endings and what decides which is offered, the band), each with what it does, its numbers (constant names and values), the ruling it came from, and the file it lives in.
2. What the player decides today: every point at which two courses are open and something differs afterwards. Be strict: a place where there is one thing to do is not a decision.
3. What the player can be short of today, and whether the scripted players ever are (rounds left at the end, lives lost, time): the tables, with the command that produced each.
4. What the scripted players do minute by minute on the three reference parks (skilled, first-timer, screen): the timeline of one night each, compressed to twenty lines.
5. How the park the player built reaches the night: 04 section 7's table row by row, built or not built, and what in the night differs between the three reference parks.
6. What exists in the art kit for the night that the rules do not use, and what the rules use that the screen does not show.
7. Lines of code by part, so a designer knows what deleting costs.
Label every number as measured (with its command) or read from the code. Do not propose a design. Write only that one file; run no git command that writes (another stage commits). Return the file path, a ten-line summary and your doubts.

${TAIL}`, { phase: 'Research', schema: DONE_SCHEMA }),
  () => step('research:parks', `${HEAD}

Goal: a design round for the night of Dinopark starts in an hour. Five designers will each write a small stand-alone simulation of their own rules (\`node sim.mjs\`, no imports from src/) and all five must play it on the same parks: the three reference parks the owner will open from the test page (compact, sprawling, exposed) and three parks at the end of a whole six-round game (the attack is moving there). You make those parks into data a simulation can read. Read ${BRIEF} first for what the round is.

In ${CORE} (run \`pnpm install --offline --frozen-lockfile\` first if node_modules is missing): find how the test page and tools/night-trace.ts build the three reference nights and how src/core/frontback/night.ts (\`nightOf\`, \`cutOf\`) and src/core/frontback/play.ts (\`parkAtRound\`, \`playGame\`) give a six-round park's night. Write a small dump script ${R3}/research/parks/dump.ts (it may import from src/; it is the only file here that does) and run it to write one JSON per park: compact.json, sprawling.json, exposed.json, and six-follower-1.json, six-optimiser-30.json, six-careful-60.json (or the nearest seeds that work; say which). Each file, in metres and in one plain coordinate frame: the site's size; the walk graph (nodes and edges, with which edges are lit guest path, unlit keeper lane, or open ground) or the walkable grid if there is no graph; every pen (its animal, species traits that matter at night: hunter or not, size, pack size; its gate, its viewing spot, whether it is broken open); every building (control room or bunker and its door, stations, which are armouries, the staff shelter or strongpoint, keeper yards, visitor center, lab) with its door position; every relay and what it wakes; where animals stand at the start, by pack; the band's facts for the park (walk length, errands, danger number) as the generator computes them; and the builder facts 04 section 7 names (stars per pen, scenes, what was hidden). Keep each file under 200 KB (round coordinates to 0.1 m; drop per-cell data a simulation does not need).

Then write ${R3}/research/parks/README.md: the schema field by field, the six parks in one table (size, pens, hunters, stations, armouries, relays, walk length from the door to the way out, errands), a twenty-line example \`load.mjs\` that reads a park and computes a shortest walk between two places (write that file too and run it on all six), and what the data cannot say. Write only files under ${R3}/research/parks/; run no git command that writes (another stage commits). Return the file paths, a ten-line summary and your doubts.

${TAIL}`, { phase: 'Research', schema: DONE_SCHEMA }),
])
const researched = research.filter(Boolean)
if (researched.length < 3) log(`[research] only ${researched.length} of 3 research notes were written; the drafts go on with what is there.`)

const committed = await unit(() => step('research:commit', `${HEAD}

In ${CORE} (branch design/night-core), three research notes for design round 3 were just written under docs/design/round-3/research/ (verdicts.md, inventory.md, parks/). Check that each exists and is not empty (\`ls -la\`, \`wc -l\`), run \`node docs/design/round-3/research/parks/load.mjs\` if it exists and say what it printed in one line, then \`git add docs/design/round-3 && git commit -m "design round 3: research for the night's core (the seven verdicts, the night as built, the parks as data)"\`. Change nothing else. Return the files committed, the commit hash in the summary, and anything missing as doubts.

${TAIL}`, { phase: 'Research', schema: DONE_SCHEMA, effort: 'low' }))
if (!committed) return finish({ failed: 'research was not committed' })

// ---------------------------------------------------------------- Drafts
const SEATS = [
  { key: 'a', start: 'Start from shortage. Decide the one thing the player is short of all night (the strangers: "I was never short of anything") and build the night round spending it. Rounds, light, the detail, time before something, quiet: pick by the evidence, and make every minute a choice about that one thing.' },
  { key: 'b', start: 'Start from the hunter. One animal, the park\'s headline animal, hunts the player all night and everything else is its terrain: where it is, what it knows, what draws it and what holds it. The strangers\' best moments were animals seen and felt; their worst were deaths by something never seen.' },
  { key: 'c', start: 'Start from the rifle. The owner said shooter, and the strangers fired once, at nothing, and "could not tell what the rifle was for". Make shooting the minute-to-minute verb: what there is to shoot, why not to, what a round buys, what a stand is, and what makes it horror and not a gallery.' },
  { key: 'd', start: 'Start wherever you judge the verdicts point. You are the designer with no assigned start: read the research, decide what the night is missing, and say why your start is better than shortage, a hunter, the rifle or the park, which four other designers were given.' },
  { key: 'e', start: 'Start from the park. Work backwards from what the player built by day (04 section 7\'s table): every builder decision becomes something the player uses, fears or pays for at night, so that the night is the park played from inside. It must still be good on a prebuilt park the player never built.' },
]
const DRAFT_SCHEMA = { type: 'object', properties: {
  seat: { type: 'string' }, commit: { type: 'string' },
  sentence: { type: 'string', description: 'the night in one sentence' },
  verb: { type: 'string', description: 'what the player does each minute' },
  short_of: { type: 'string' },
  sim: { type: 'string', description: 'the table your simulation printed against your own targets, as printed' },
  deleted: { type: 'array', items: { type: 'string' } },
  doubts: { type: 'array', items: { type: 'string' } },
}, required: ['seat', 'commit', 'sentence', 'verb', 'short_of', 'sim', 'deleted', 'doubts'] }

phase('Drafts')
const drafts = (await parallel(SEATS.map((s) => () => step(`draft:${s.key}`, `${HEAD}

Goal: the owner of Dinopark measures its night by one sentence, "it needs to play as a good survival horror shooter even if I just make some prebuilt park", and seven strangers in a row have written "Not yet". You are one of five designers, each writing a core for the night blind to the other four, as five did for the builder in the round that produced 04. Your whole brief is ${BRIEF}: read it in full now. It says why the round exists, what is fixed by the owner, what may change, what a design must contain, what to read, and the working rules.

Your seat is ${s.key.toUpperCase()}. ${s.start}

Your worktree: make it first, once, with \`git -C /home/user/dinopark worktree add -q -b design/night-${s.key} /home/user/trees/night-seat-${s.key} design/night-core\` (if /home/user/trees/night-seat-${s.key} already exists, continue in it from .audit/night-core-notes.md). Work only there. **Blind:** do not read any other seat's worktree (/home/user/trees/night-seat-*), any branch design/night-* but your own and design/night-core, or anything under docs/design/round-3/drafts/ that you did not write. The research under docs/design/round-3/research/ is in your worktree.

Write docs/design/round-3/drafts/${s.key.toUpperCase()}/design.md (in 04's shape, as the brief lists; 200 to 350 lines) and docs/design/round-3/drafts/${s.key.toUpperCase()}/sim.mjs beside it (stand-alone, \`node sim.mjs\` from that folder, reading ../../research/parks/). Run the simulation, read what it prints as a stranger would read a night, and change the design until the minute-by-minute lines show a person deciding things; say in the design what the simulation made you change. Then commit both on design/night-${s.key}.

Return your seat, the commit, the night in one sentence, the verb, what the player is short of, your simulation's final table as printed, what you delete from the night as built, and your doubts.

${TAIL}`, { phase: 'Drafts', schema: DRAFT_SCHEMA })))).filter(Boolean)
log(`[drafts] ${drafts.length} of ${SEATS.length} drafts returned: ${drafts.map((d) => d.seat).join(', ')}`)
if (drafts.length < 3) return finish({ failed: `only ${drafts.length} drafts returned`, drafts })

// ---------------------------------------------------------------- Collect
phase('Collect')
const seatsDone = drafts.map((d) => String(d.seat).trim().slice(-1).toLowerCase()).filter((k) => 'abcde'.includes(k))
const collected = await unit(() => step('collect', `${HEAD}

Design round 3 for Dinopark's night: ${seatsDone.length} blind drafts are committed, each on its own branch (${seatsDone.map((k) => `design/night-${k}`).join(', ')}). In ${CORE} (branch design/night-core) merge each of those branches in turn (\`git merge --no-edit design/night-<k>\`; each adds only docs/design/round-3/drafts/<K>/, so there should be no conflict: if there is one, keep both sides' files and say so). Then, for each draft, run its simulation once from its own folder (\`cd docs/design/round-3/drafts/<K> && node sim.mjs | tail -40\`, one at a time, with a two-minute limit) and record whether it ran, how long it took and its last table. Do not edit any draft. If a simulation wrote files into the tree, remove them with \`git clean -fd docs/design/round-3/drafts\` after checking they are generated output, and say so. Return the files now in docs/design/round-3/drafts/, a summary with the merge commit and one line per simulation (ran or not, seconds, its headline numbers), and as doubts anything a judge should know before trusting a simulation.

${TAIL}`, { phase: 'Collect', schema: DONE_SCHEMA, effort: 'low' }))
if (!collected) return finish({ failed: 'the drafts were not collected', drafts })

// ---------------------------------------------------------------- Judges
const LENSES = [
  { key: 'owner', who: 'the owner on first contact', how: 'You judge only against the owner\'s own words. Read docs/owner-notes.md twice before any draft, and nothing else of the project but the drafts (not the research, not the rulings, not 04 beyond its shape). For each draft: every sentence of his that it answers, quoted exactly, and every sentence of his that it breaks or ignores, quoted exactly; what he would do in its first five minutes with no one explaining; whether he would say of it what he said of the builder ("a pile of stuff"); and whether it is good on a prebuilt park. The fixed list in the brief is his: a draft that breaks one of the eight is out unless the break can be cut away.' },
  { key: 'horror', who: 'a survival-horror designer', how: 'You judge whether each night would frighten and whether the fear comes from the player\'s own choices. Use docs/design/round-2/research/horror.md and the verdicts digest. For each draft: where dread builds and what releases it; what the player is short of and whether shortage forces a choice every few minutes; what a safe place costs; whether death teaches and costs; whether the threat is seen, heard and understood before it kills; pacing over twenty minutes (the simulation\'s timeline is your evidence: mark the minutes where nothing is at stake).' },
  { key: 'shooter', who: 'a first-person action designer', how: 'You judge the shooter. The strangers fired once, at nothing, and "could not tell what the rifle was for". For each draft: what there is to shoot each minute and why a player would or would not; what a round costs and buys; what a fight is (where the player stands, what the animals do, how it ends); whether skill with the rifle changes the night (compare the simulation\'s skilled player and first-timer: if they end alike, the rifle does not matter); whether it stays horror with a rifle in hand; what the first shot of the night is and when.' },
  { key: 'conversion', who: 'the designer of the cut from builder to night', how: 'You judge whether the park the player built decides the night. Use docs/design/04-builder-core.md sections 7 and 8, docs/design/round-2/research/conversion.md and rulings R99 and R108. For each draft: 04 section 7\'s table row by row (what each builder decision becomes at night, and whether the player would recognise their own park in it); whether the three reference parks play differently for a reason the builder made (the simulation\'s three parks are your evidence); whether a good park and a bad park both land in the band with the order kept; whether a prebuilt park the player never built still works; and what the builder would have to change to feed this night (anything that needs the first half redesigned again counts heavily against).' },
  { key: 'engineer', who: 'the engineer who runs every simulation', how: 'You judge the evidence and the cost. Run every simulation yourself (one at a time, from its folder) and read its code: does it really play the rules the design states, or does a hand-set number produce the table; do the scripted players decide anything or follow a list; are the tuning targets ones the real pure core (src/core/breach, src/level, src/core/scripted, tools/night-trace.ts) could measure before any screen changes. For each draft: what of the night as built it keeps (see the inventory), what it deletes, an honest size for building it in the existing code in steps that each end in a check, what art it needs that the kit lacks, and what would be first to fail.' },
  { key: 'strangers', who: 'the seven strangers\' advocate', how: 'You hold only the seven verdicts (docs/design/round-3/research/verdicts.md and the accounts under docs/play/breach-*). For each draft, take each stranger\'s worst moments and each of the lines "never short of anything", "never in danger of losing", "two strong scares that happen to me and not because of me", "could not tell what the rifle was for", "a good-looking walk between switches", and say whether this design would have made that sentence impossible to write, and which new complaint it would earn in its place. Also say which of the strangers\' best moments each draft keeps or loses.' },
]
const JUDGE_SCHEMA = { type: 'object', properties: {
  lens: { type: 'string' }, file: { type: 'string' },
  ranking: { type: 'array', items: { type: 'string' }, description: 'the drafts by letter, best first' },
  winner_why: { type: 'string' },
  combine: { type: 'array', items: { type: 'string' }, description: 'what to take from which draft into one design, each one sentence' },
  reject: { type: 'array', items: { type: 'string' }, description: 'what must not survive into the synthesis, and from which draft' },
  rebuild: { type: 'string', description: 'yes, no or partly: does the night need a new core, or would mending what is built do? one paragraph' },
}, required: ['lens', 'file', 'ranking', 'winner_why', 'combine', 'reject', 'rebuild'] }

phase('Judges')
const judges = (await parallel(LENSES.map((l) => () => step(`judge:${l.key}`, `${HEAD}

Goal: five designers have each written, blind to each other, a core for the night of Dinopark, with a simulation. You are one of six judges, one lens each, as in the round that produced 04; the judges do not confer. You are ${l.who}. First read ${BRIEF} (what the round is and what the owner fixed), then judge the drafts in ${R3}/drafts/ (${seatsDone.map((k) => k.toUpperCase()).join(', ')}: design.md and sim.mjs in each; read-only, change nothing in that worktree; you may run a simulation from its folder, one at a time).

${l.how}

Write your judgement to ${JUDGES_DIR}/${l.key}.md (make the folder; 80 to 160 lines, in the manner of ${CORE}/docs/design/round-2/judges/${l.key === 'owner' ? 'owner' : l.key === 'horror' ? 'horror' : l.key === 'conversion' ? 'conversion' : l.key === 'engineer' ? 'engineer' : 'veteran'}.md): a ranking with one paragraph per draft, a winner and why, what to combine from the others, what must not survive, and one paragraph answering plainly whether the night needs a new core at all or whether mending what is built would do. Quote exactly or do not use quotation marks. Write nothing else anywhere. Return your lens, that file's path, the ranking by letter, why the winner, what to combine, what to reject, and the answer on rebuilding.

${TAIL}`, { phase: 'Judges', schema: JUDGE_SCHEMA })))).filter(Boolean)
log(`[judges] ${judges.length} of ${LENSES.length} judged; winners: ${judges.map((j) => `${j.lens}:${(j.ranking || [])[0]}`).join(', ')}`)
if (judges.length < 4) return finish({ failed: `only ${judges.length} judges returned`, drafts, judges })

// ---------------------------------------------------------------- Synthesis
const SYN_SCHEMA = { type: 'object', properties: {
  commit: { type: 'string' },
  sentence: { type: 'string', description: 'the night in one sentence' },
  verb: { type: 'string' }, short_of: { type: 'string' },
  rules: { type: 'array', items: { type: 'string' }, description: 'the numbered rules, one line each' },
  targets: { type: 'array', items: { type: 'string' } },
  deleted: { type: 'array', items: { type: 'string' } },
  owner_decisions: { type: 'array', items: { type: 'string' }, description: 'the decisions that are the designer\'s, for the owner to overturn' },
  build_order: { type: 'array', items: { type: 'string' }, description: 'steps that each end in a check, first the pure core with scripted players, then screens, with where a stranger plays' },
  sim: { type: 'string', description: 'the synthesis simulation\'s final table as printed' },
  dissent: { type: 'array', items: { type: 'string' }, description: 'where the judges disagreed and what you chose' },
}, required: ['commit', 'sentence', 'verb', 'short_of', 'rules', 'targets', 'deleted', 'owner_decisions', 'build_order', 'sim', 'dissent'] }

phase('Synthesis')
const judgeLines = judges.map((j) => `- ${j.lens}: ranking ${(j.ranking || []).join(' > ')}; file ${j.file}`).join('\n')
const synthesis = await unit(() => step('synthesis', `${HEAD}

Goal: the owner of Dinopark measures its night by one sentence, "it needs to play as a good survival horror shooter even if I just make some prebuilt park", and seven strangers in a row have written "Not yet". Five blind drafts of a core for the night and six judges' reports are in. You write the one design the night will be rebuilt to: docs/design/05-night-core.md, in the shape of docs/design/04-builder-core.md, which did the same for the builder. First read ${BRIEF} in full (what is fixed by the owner, what a design must contain), then 04, then all of ${R3}/research/, every draft in ${R3}/drafts/ (run each simulation once), and every judge's report:
${judgeLines}

Work in ${CORE} (branch design/night-core). In order:
1. Copy the judges' reports into docs/design/round-3/judges/ under their lens names, unchanged.
2. Write docs/design/round-3/README.md as round 2's was written: what the round was, the starts of the five drafts, the judges' lenses and their rankings, where they agreed, where they did not.
3. Write docs/design/05-night-core.md. Do not average the drafts: take the one core the judges' agreement supports and graft only what strengthens it; where the judges disagree, choose, and say what you chose and why in the last section. It must have, numbered as 04 is: the night in one sentence; the objective; the core mechanic (what the player does each minute, what they are short of, what a good decision is, what losing is); what the rifle is for; day to night (04 section 7's table, row by row, under this core; the band; the order kept); the first five minutes, minute by minute, with almost no words on screen; numbered rules; how it is tuned and proved (targets that scripted players meet in the pure core before any screen changes: name each number, its target and the tool that will measure it); kept, reworked, deleted (every part in research/inventory.md, one line each); the build order (steps that each end in a check and a playable publish, where a stranger plays, and what the lanes gameplay, look, actors and sound each do first); and the decisions that are yours, for the owner to overturn, in short plain lines. Hold the eight fixed points of the brief; say in one line each how the design meets them.
4. Write docs/design/round-3/synthesis/sim.mjs (stand-alone, reading ../research/parks/): the synthesis' own rules played by a skilled player and a first-timer on the three reference parks and the three six-round parks, printing three short timelines and one table against 05's targets. Run it. If the timelines show minutes with nothing at stake, change 05 until they do not, and say in 05 what the simulation changed.
5. Commit all of it on design/night-core ("design round 3: the night's core (05)").
Write plainly: short declarative sentences, the owner and the strangers quoted exactly or not in quotation marks, every number labelled measured, from the research, or a guess.

Return the commit, the sentence, the verb, the shortage, the rules one line each, the targets, what is deleted, the decisions for the owner, the build order, the simulation's table as printed, and where the judges disagreed and what you chose.

${TAIL}`, { phase: 'Synthesis', schema: SYN_SCHEMA }))
if (!synthesis) return finish({ failed: 'the synthesis did not return', drafts, judges })

// ---------------------------------------------------------------- Review
const REVIEW_SCHEMA = { type: 'object', properties: {
  lens: { type: 'string' },
  verdict: { type: 'string', description: 'build it, build it after these changes, or do not build it; one paragraph' },
  must_change: { type: 'array', items: { type: 'string' }, description: 'each with the section of 05, the evidence, and the change' },
  should_change: { type: 'array', items: { type: 'string' } },
  checked: { type: 'array', items: { type: 'string' }, description: 'what you ran or compared, each with its result' },
}, required: ['lens', 'verdict', 'must_change', 'should_change', 'checked'] }

phase('Review')
const reviews = (await parallel([
  () => step('review:words', `${HEAD}

Goal: docs/design/05-night-core.md in ${CORE} (branch design/night-core, commit ${synthesis.commit}) is the design Dinopark's night is about to be rebuilt to, and the owner will read it on a phone when he lands. You check it against his words before anyone builds, trying to find where it is wrong. Read ${BRIEF} (the eight fixed points), then ${CORE}/docs/owner-notes.md in full, then 05. Read-only: change nothing.
Check, each with evidence: (1) every quotation of the owner in 05 against docs/owner-notes.md, character for character (grep each); every quotation of a stranger against docs/play/ (grep each); list every one that does not match. (2) Each of the eight fixed points: met, broken or dodged, with the section of 05. (3) Every sentence of the owner's about the night (his second and third challenges, the security team, the map, the endings, anything else he said of part two): does 05 answer it, ignore it or contradict it. (4) A \`[...]\` passage: does 05 design for anything set aside. (5) Text on screen: count the words a player would have to read in the first five minutes under 05. (6) Whether it would be good on a prebuilt park the player never built. (7) Plain reading: would he say of this what he said of the builder, "a pile of stuff"; list every part 05 keeps that the core does not need. Default to finding fault where you are unsure, and say which findings are certain.
Return your lens ("words"), a verdict, what must change, what should change, and what you checked with each result.

${TAIL}`, { phase: 'Review', schema: REVIEW_SCHEMA }),
  () => step('review:engineer', `${HEAD}

Goal: docs/design/05-night-core.md in ${CORE} (branch design/night-core, commit ${synthesis.commit}) is the design Dinopark's night is about to be rebuilt to. You are the engineer who has to build it in the existing code and prove it with scripted players before any screen changes; you check it before anyone starts, trying to find where it will fail. Read ${BRIEF}, then 05, ${R3}/research/inventory.md, and the code it names (src/core/breach, src/level, src/core/scripted, tools/night-trace.ts, src/core/frontback/night.ts). Read-only: change nothing in the worktree (copy the simulation to /tmp if you want to alter it).
Check, each with evidence: (1) run docs/design/round-3/synthesis/sim.mjs; read its code: does it play 05's rules as written, or do hand-set numbers produce the table; change one rule's number in a /tmp copy and see whether the table moves as 05 claims. (2) The timelines: mark every minute in which the player decides nothing; is the share what 05 says. (3) Skilled against first-timer, good park against bad park: do the differences 05 claims appear, is the band held and the order kept. (4) Each tuning target: can the real pure core measure it today, with which tool, or what must be built to measure it. (5) The build order: does each step end in a check that can fail; is the game playable from start to end at every step (the site publishes only what scripted players can finish); what is the first step whose size 05 understates; what in the kept list will fight the new core. (6) The six-round parks: does the night still end on them. (7) What 05 deletes: is anything else (tests, tools, the builder's cut, the morning after's \`nightReportOf\`) standing on it.
Return your lens ("engineer"), a verdict, what must change, what should change, and what you checked with each result.

${TAIL}`, { phase: 'Review', schema: REVIEW_SCHEMA }),
])).filter(Boolean)

// ---------------------------------------------------------------- Revise
phase('Revise')
const must = reviews.flatMap((r) => (r.must_change || []).map((m) => `- [${r.lens}] ${m}`)).join('\n') || '- (none)'
const should = reviews.flatMap((r) => (r.should_change || []).map((m) => `- [${r.lens}] ${m}`)).join('\n') || '- (none)'
const verdicts = reviews.map((r) => `- [${r.lens}] ${r.verdict}`).join('\n') || '- (no review returned)'
const revised = reviews.length === 0 ? null : await unit(() => step('revise', `${HEAD}

Goal: docs/design/05-night-core.md in ${CORE} (branch design/night-core, commit ${synthesis.commit}) is the design Dinopark's night is about to be rebuilt to. Two reviewers checked it, one against the owner's words and one as the engineer who must build it. You are a fresh designer who answers them: read ${BRIEF}, 05, ${R3}/README.md and the judges' reports in ${R3}/judges/, then each finding below. For each "must change": verify it yourself (grep the quotation, run the simulation, read the code named), and either change 05 (and the synthesis simulation if the rules change; run it again) or say in one line why the finding is wrong. For each "should change": change it if it is cheap and right. Keep 05 in 04's shape and its length; do not add a section to answer a reviewer. Then add a short last part to docs/design/round-3/README.md: what the reviews found and what was changed. Commit on design/night-core ("05: answers to its two reviews").

The reviewers' verdicts:
${verdicts}

Must change:
${must}

Should change:
${should}

Return the commit, the sentence, the verb, the shortage, the rules one line each, the targets, what is deleted, the decisions for the owner, the build order, the simulation's table as printed, and under dissent each finding you did not act on with its reason.

${TAIL}`, { phase: 'Revise', schema: SYN_SCHEMA }))

return finish({
  research: researched.map((r) => r.summary),
  drafts: drafts.map((d) => ({ seat: d.seat, commit: d.commit, sentence: d.sentence, verb: d.verb, short_of: d.short_of, doubts: d.doubts })),
  judges: judges.map((j) => ({ lens: j.lens, ranking: j.ranking, winner_why: j.winner_why, rebuild: j.rebuild })),
  synthesis, reviews, final: revised || synthesis,
})
