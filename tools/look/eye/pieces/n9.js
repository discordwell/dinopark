// The room, filmed as the shutter goes; then the way out of it on the scripted player's legs, a picture every four seconds.
const r=[]; await bare(); await e.run(200); await e.film('beginning',1); await e.run(480); r.push(await e.cut()); r.push(await me());
for (let i=1;i<=14;i++) { r.push(await walk(120)); await e.shot('room-'+String(i).padStart(2,'0')); r.push(await me()) }
return r.join('\n')
