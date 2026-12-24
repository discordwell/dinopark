p='tools/play/journeyPage.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
r("step = through === undefined ? w.Bot.nextDriverStep(game, 0.7, w.__mind, drives) : { input: { moveZ: 1, moveX: 0, yawDelta: 0, pitchDelta: 0, sprint: false, crouch: false, use: false, map: false }, mind: w.__mind }","step = w.Bot.nextDriverStep(game, 0.7, w.__mind, drives)")
r("    // Between two legs he walks on in the dark, a tick at a time,","    // Between two legs he walks on, a tick at a time,")
r("  if (s.waits) { const t = Date.now(); await page.waitForTimeout(30);","  if (s.waits && flags.has('gates') && dark % 8 === 0) { await page.evaluate(() => window.__dino!.step(0)); await shoot(`gate-${dark}`) }\n  if (s.waits) { const t = Date.now(); await page.waitForTimeout(30);")
r("++dark > 90)","++dark > 180)")
r("//   --every=N   a picture every N seconds of the night; one more at each gate, at the wheel and on the card\n","//   --every=N   a picture every N seconds of the night; one more at each gate, at the wheel and on the card\n//   --gates     and one every eight ticks from where he is through a gate to the dark\n")
open(p,'w').write(s)
