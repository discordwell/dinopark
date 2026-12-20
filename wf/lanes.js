export const meta = {
  name: 'dinopark-lanes',
  description: 'Stage 6: one agent per lane (gameplay, graphics, proof), each in its own worktree, given by args.lanes',
  phases: [{ title: 'Lane', detail: 'one agent per lane named in args.lanes' }],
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
const A = args
const LANE_SCHEMA = { type: 'object', properties: {
  commit: { type: 'string' },
  typecheck: { type: 'string' }, tests: { type: 'string' },
  done: { type: 'array', items: { type: 'string' } },
  measured: { type: 'array', items: { type: 'string' }, description: 'each number with the command that produced it' },
  not_done: { type: 'array', items: { type: 'string' } },
  decisions: { type: 'array', items: { type: 'string' }, description: 'choices you made that the owner of the design might want to change, each with its reason' },
  asks: { type: 'array', items: { type: 'string' } },
  dull_or_broken: { type: 'array', items: { type: 'string' }, description: 'what a player would find dull, confusing or broken in what you saw' },
}, required: ['commit', 'typecheck', 'tests', 'done', 'measured', 'not_done', 'decisions', 'asks', 'dull_or_broken'] }

const RULES = (key) => `Rules of the road:
- Your worktree is ${A.lanes[key].tree} on branch ${A.lanes[key].branch}. Run \`pnpm install --offline\` there first. You may run \`git merge main\` at any time and should when another lane's work lands. Never push, never stash, reset, clean or rebase, never touch /home/user/dinopark.
- Fix a failure at the first place the code went wrong, not with a guard downstream. Never delete or skip a failing test to get green.
- Every real bug you find by playing gets a regression test. A mistake you make and catch while writing a change does not.
- Every number stays in the data tables under src/core/data. A detail the owner worded keeps its dated comment (the regulation sentence).
- Commit after each working step, small commits, \`pnpm typecheck\` passing at each. The coordinator merges your branch to trunk whenever it holds something better than trunk: say so by appending one line to ${A.asks}/ready.md with the branch, the commit and what is now better.
- When you need something from another lane, do not edit its files: append the ask to ${A.asks}/<their lane>.md (gameplay, browser, graphics) with what, why and which file, work around it, and read ${A.asks}/${key}.md now and then for asks addressed to you.
- Keep .audit/${key}-notes.md in your worktree (git-ignored): append progress as you go, and continue from it if it exists. Do not start subagents. Do not write claudepad.md.
- This machine has 8 threads, no GPU, and other agents at work: at most 4 worker processes, one browser at a time, and close what you start.`

phase('Lane')
const out = await parallel(Object.keys(A.lanes).map((key) => () => step(`lane:${key}`, `Read ${WORKER}/worker.md before anything else. The poteto-mode skill file is ${WORKER}/SKILL.md.

${A.lanes[key].brief}

${RULES(key)}

Return the head commit, the typecheck and test results as printed, what you did, every number with the command that produced it, what is not done, the choices you made that the design's owner might want to change, your asks, and what a player would find dull, confusing or broken in what you saw.`, { phase: 'Lane', schema: LANE_SCHEMA, effort: 'high' }).then((v) => ({ lane: key, ...v }))))
return finish({ lanes: out.filter(Boolean) })
