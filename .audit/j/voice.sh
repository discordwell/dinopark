#!/bin/bash
# voice.sh ID... : makes those lines on a rented machine with the open voice model; mp3s and the seconds file into $OUT
set -e
python3 -m venv /tmp/jv && . /tmp/jv/bin/activate && pip -q install kokoro-onnx numpy soundfile 2>&1 | tail -1
command -v lame > /dev/null || sudo -n apt-get install -y -qq lame espeak-ng > /dev/null 2>&1 || true
cd /tmp/jv; B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s k.onnx ] || curl -sfLo k.onnx $B/kokoro-v1.0.onnx; [ -s v.bin ] || curl -sfLo v.bin $B/voices-v1.0.bin; cd - > /dev/null
node tools/voice/lines.ts > /tmp/jv/lines.json
for id in "$@"; do python tools/voice/make.py /tmp/jv/lines.json public/voice --model /tmp/jv/k.onnx --voices /tmp/jv/v.bin --only $id --seconds src/core/data/speechSeconds.ts; cp public/voice/$id.mp3 $OUT/; done
cp src/core/data/speechSeconds.ts $OUT/; git diff --stat | tail -5
