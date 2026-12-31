// Down into the keepers' tunnel and to the hall, filmed; then on to the way up again.
const r=[]; await e.open('state=look-states/ol-5-13560.json'); await bare(); r.push(await walk(330)); await e.film('tunnel',1); r.push(await walk(480)); r.push(await e.cut()); r.push(await me());
for (let i=1;i<=7;i++) { r.push(await walk(120)); await e.shot('hall-'+i); r.push(await me()) } return r.join('\n')
