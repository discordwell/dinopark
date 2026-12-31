// A road between two zones.
const r=[]; await e.open('state=look-states/ol-5-26400.json'); await bare(); for (let i=1;i<=9;i++) { r.push(await walk(240)); await e.shot('road-'+i); r.push(await me()) } return r.join('\n')
