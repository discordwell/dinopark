for i in 0 1 2 3 4 5 6 7; do timeout 500 node out/rock.ts $i 8 2>out/rock$i.err & done; wait; tail -2 out/rock0.err
