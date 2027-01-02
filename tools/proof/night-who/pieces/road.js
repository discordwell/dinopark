// Fault 3: before the place where a road lay shut (shutRoad.ts; WHICH: before, after).
await e.open('seed=1&state=look-states/road-WHICH.json')
await page.mouse.move(640, 360); await page.mouse.down(); await e.run(2); await page.mouse.up(); await e.run(3)
await e.run(50); await e.shot('3')
return 'ok'
