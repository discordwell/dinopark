// The first zone: a picture every six seconds.
const r=[]; await e.open('state=look-states/ol-5-450.json'); await bare(); for (let i=1;i<=10;i++) { r.push(await walk(180)); await e.shot('zone-'+String(i).padStart(2,'0')); r.push(await me()) } return r.join('\n')
