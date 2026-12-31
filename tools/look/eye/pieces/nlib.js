/** The scripted player walks `n` ticks on the page's own loop; `until` (code on the act) ends it early. */
const botOn = async () => { if (!(await e.state('!!window.Bot'))) await page.addScriptTag({ path: '/tmp/bot.js' }); };
const walk = async (n, until = 'false', drives = false) => {
  await botOn();
  // While no film is taken all of it is one call, and only its last tick is drawn: without a graphics card every picture of a walk takes most of a second.
  for (let i = 0; i < n;) {
    const some = e.filming ? 1 : n - i;
    const [s, went] = await page.evaluate(async ([until, drives, some, filming]) => {
      const over = (0, eval)(`((act,b)=>(${until}))`);
      for (let k = 0; k < some; k++) {
        const g = window.__dino.state().game; if (g.act !== 'breach') return ['over', k];
        const j = g.journey, leg = j === undefined ? 'one' : JSON.stringify(j.leg.kind === 'area' ? j.leg.area : j.leg.road.to);
        if (leg !== window.__leg) { window.__leg = leg; window.__mind = window.Bot.FRESH_DRIVER }
        const step = window.Bot.nextDriverStep(g, 0.7, window.__mind, drives); window.__mind = step.mind;
        window.__dino.act({ hold: { map: false, aim: false, open: false, sprint: false, crouch: false, use: false, moveX: 0, moveZ: 0, ...step.input } });
        // A map that is up comes down on its key and on nothing else (input.ts breachInput), as tools/look/night-reel.ts has it.
        if (step.input.map !== true && (g.breach.map?.raisedSeconds ?? 0) > 0 && !(window.__mapTick > g.breach.tick - 5)) { window.__mapTick = g.breach.tick; for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyM', bubbles: true })) }
        if (over(g, g.breach)) return ['there', k];
        if (!filming) await window.__handClock.run(1, k < some - 1 ? 1 : 0);
      }
      return ['', some];
    }, [until, drives, some, e.filming]);
    if (s) return `${s} after ${i + went}`;
    if (e.filming) await e.run(1);
    i += some;
  }
  return `walked ${n}`;
};
const me = async () => e.state('JSON.stringify((()=>{const g=__dino.state().game;if(g.act!=="breach")return g.act;const p=g.breach.player;const n=g.breach.actors.filter(a=>a.mode!=="dead").map(a=>({s:a.species,d:Math.round(Math.hypot(a.at.x-p.at.x,a.at.z-p.at.z)),m:a.mode})).sort((a,b)=>a.d-b.d)[0];return {t:g.breach.tick,map:g.breach.map?.raisedSeconds,x:+p.at.x.toFixed(1),z:+p.at.z.toFixed(1),below:p.underground,near:n,leg:window.__leg}})())');
/** The night has the pointer: the tool's own arrow is no part of its picture. The night is laid in a worker while the page is up already: waited for in real time, then clicked until its own clock goes. */
const bare = async () => {
  await page.addStyleTag({ content: '#__cursor{display:none!important}' });
  for (let i = 0; i < 400 && !(await e.state('window.__dino?.ready===true')); i++) { await new Promise((r) => setTimeout(r, 300)); await e.run(1) }
  // The paper map is printed beside the page in real time; without a graphics card that takes long, and a player would find it whole: waited for.
  for (let i = 0; i < 300 && !(await e.state('(globalThis.__paperDone?.length??1)>0')); i++) await new Promise((r) => setTimeout(r, 400));
  const at = () => e.state('window.__dino.state().game.breach?.tick??-1'), was = await at();
  for (let i = 0; i < 12; i++) { await e.click(640, 360); await e.run(6); if ((await at()) > was + 2) return }
  throw new Error('the night never began to go');
};
