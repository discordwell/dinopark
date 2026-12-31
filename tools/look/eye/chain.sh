#!/bin/bash
# chain.sh <port> <lib,lib> <piece> <piece> ... : one after the other, each answer into its .out; starts when the file $AFTER is there
cd ${WORK:-/tmp/work}; port=$1; libs=$(for l in ${2//,/ }; do echo $l.js; done); shift 2
if [ -n "$AFTER" ]; then while [ ! -f "$AFTER" ]; do sleep 1; done; fi
for p in "$@"; do cat $libs $p.js | curl -s -m 3000 --data-binary @- localhost:$port > $p.out.tmp 2>&1; mv $p.out.tmp $p.out; done
