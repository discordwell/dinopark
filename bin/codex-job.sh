#!/bin/bash
# codex-job.sh <worktree> <brief.md> <outdir> [model] [effort]
# Runs one headless Codex job, the brief on standard input (an open stdin hangs it).
# Writes <outdir>/transcript.jsonl, stderr.log, last-message.md, and <outdir>/exit when it ends.
set -u
wt=$1; brief=$2; out=$3; model=${4:-gpt-6.3-astra}; effort=${5:-xhigh}
mkdir -p "$out"; rm -f "$out/exit"
[a line withheld: it names something private]
date -u +%FT%TZ > "$out/started"
codex exec -m "$model" -c "model_reasoning_effort=\"$effort\"" -c 'notify=[]' \
  -s danger-full-access -C "$wt" --skip-git-repo-check \
  --json -o "$out/last-message.md" - < "$brief" \
  > "$out/transcript.jsonl" 2> "$out/stderr.log"
rc=$?
date -u +%FT%TZ > "$out/ended"
echo "$rc" > "$out/exit"
exit $rc
