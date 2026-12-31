// A meeting with a hunter from its first sound to its end, on the scripted player's own legs, filmed from when it is within forty metres.
const r=[]; await bare(); await botOn(); r.push(await walk(60)); r.push(await me());
r.push(await walk(1200,'b.actors.some(a=>a.mode!=="dead"&&a.mode!=="home"&&Math.hypot(a.at.x-b.player.at.x,a.at.z-b.player.at.z)<34)')); r.push(await me());
await e.film('meeting',1); r.push(await walk(600)); r.push(await me()); r.push(await e.cut()); return r.join('\n')
