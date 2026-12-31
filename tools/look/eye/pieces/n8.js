// The last gate: a hunter before it, the gate, the town, the closing card with all its words.
const r=[]; await e.open('state=look-states/ol-5-139980.json'); await bare(); for (let i=1;i<=3;i++) { r.push(await walk(120)); await e.shot('gate-'+i); r.push(await me()) }
await e.film('wayout',1); r.push(await walk(750)); r.push(await e.cut()); r.push(await me());
for (let i=1;i<=6;i++) { const w=await walk(75); await e.shot('town-'+i); r.push(w+' '+await me()); if (/^over/.test(w)) break }
await e.run(150); await e.shot('card-1'); await e.run(300); await e.shot('card-2'); await e.run(300); await e.shot('card-3'); r.push((await e.text()).slice(0,700)); return r.join('\n')
