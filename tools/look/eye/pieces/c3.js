// From just before the alarm to the closing card and back, at 15 pictures a second.
const r=[]; await e.run(150); P.film=true; await e.film('control',2);
for (let i=0;i<40;i++){ if (await e.state('!!window.__control')) break; await e.run(4) }
r.push('screen at '+e.tick); r.push(await defend(async (n)=>{ r.push(n+' at '+e.tick+': '+(await words()).slice(0,300)) })); await e.run(60); r.push((await e.text()).slice(0,700)); r.push(await e.cut()); return r.join('\n')
