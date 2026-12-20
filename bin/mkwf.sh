#!/bin/bash
# mkwf.sh <name>: reads ~/coordinator/wf/<name>.meta.js and <name>.body.js, writes <name>.js with the standard prefix between them.
set -e
d=~/coordinator/wf
cat "$d/$1.meta.js" "$d/prefix.js" "$d/$1.body.js" > "$d/$1.js"
t=$(mktemp --suffix=.mjs)
{ echo 'const args = undefined; const agent=()=>{}, log=()=>{}, phase=()=>{}, parallel=()=>{}, pipeline=()=>{}; async function __wf(){'; sed 's/^export const meta/const meta/' "$d/$1.js"; echo '}'; } > "$t"
node --check "$t" && echo "syntax ok"; rm -f "$t"
echo "$d/$1.js"
