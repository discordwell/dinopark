p='tools/proof/hand.ts'; s=open(p).read()
a="    `${ticks} ticks = ${(ticks * TICK_SECONDS).toFixed(3)} s (a tick is 1/${TICK_HZ} s); its inputs land ${(REACTION_MS / 1000).toFixed(3)} s in, read from tick ${REACTION_TICK}`,\n"
assert s.count(a)==1
b="""    `${ticks} ticks = ${(ticks * TICK_SECONDS).toFixed(3)} s (a tick is 1/${TICK_HZ} s); its inputs land ${(REACTION_MS / 1000).toFixed(3)} s in, read from tick ${REACTION_TICK}`,
    // A turn given in a step of five ticks came in the next one, and a playtester wrote that the view had jumped "with no input" (far-3, 655 to 656).
    ...(landing.length > 0 && ticks < REACTION_TICK ? [`NOT YET IN THIS PICTURE: this step was shorter than that, so its keys and its turn come ${REACTION_TICK - ticks} ticks into the next step`] : []),
"""
s=s.replace(a,b); open(p,'w').write(s)
