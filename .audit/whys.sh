#!/bin/bash
# What holds him at some places: whys.sh, on a rented machine
export SAVE=$HOME/walk/d7.json
one() { echo "#### $1 $2 going $3"; AREA=$1 AT=$2 GO=$3 node .audit/run.mjs .audit/why.ts 2>&1 | cut -c1-200 | head -"${4:-24}"; }
one aviary 90.3,66.9 0,1
one aviary 114.3,306.9 0,1
one aviary 389.5,174.4 -1,0
one safari 126.6,306.4 -1,0
one woods 282,460.2 -1,0
one stables 582.4,469.4 0,-1
