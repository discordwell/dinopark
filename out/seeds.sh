# which zoos have what the three tests ask for
T=src/core/view; mkdir -p out/s
for s in 1 2 3 4 5 6 8 9 10 11 12 13 14 15; do
  sed "s/playRunning(2, 'careful', { days: 10, coasters/playRunning($s, 'careful', { days: 10, coasters/" $T/thrillSays.test.ts > $T/zz-thrill-$s.test.ts
  sed "s/zooOf(7, { days: 9, coasters: 'good', leaves: true, answers: 'closed' })/zooOf($s, { days: 9, coasters: 'good', leaves: true, answers: 'closed' })/" $T/coasterView.test.ts > $T/zz-coaster-$s.test.ts
done
npx vitest run src/core/view/zz- 2>&1 | grep -E "FAIL|Tests|Error:" | sort -u | cut -c1-200
