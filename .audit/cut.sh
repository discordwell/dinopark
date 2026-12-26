#!/bin/bash
# cut.sh DIR OUT.mp4 'NAME ...'   pieces DIR/NAME.mp4 with their sound DIR/wav/NAME.wav one after the other, cut hard (they are cut at the waltz's phrases), faded in at the beginning and out at the end
set -eu
d=$1 out=$2; read -ra n <<< "$3"
in=() f="" k=0
for x in "${n[@]}"; do
  s=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$d/$x.mp4")
  in+=(-i "$d/$x.mp4" -i "$d/wav/$x.wav")
  f+="[$((k * 2)):v]setpts=PTS-STARTPTS[v$k];[$((k * 2 + 1)):a]atrim=0:$s,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=$(echo "$s - 0.04" | bc):d=0.04[a$k];"
  k=$((k + 1))
done
all=0; for x in "${n[@]}"; do all=$(echo "$all + $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$d/$x.mp4")" | bc); done
for ((i = 0; i < k; i++)); do f+="[v$i][a$i]"; done
f+="concat=n=$k:v=1:a=1[v][a];[v]fade=t=in:d=0.4,fade=t=out:st=$(echo "$all - 1.2" | bc):d=1.2[vv];[a]afade=t=out:st=$(echo "$all - 1.5" | bc):d=1.5[aa]"
ffmpeg -y -loglevel error "${in[@]}" -filter_complex "$f" -map '[vv]' -map '[aa]' -c:v libx264 -preset medium -crf "${CRF:-19}" -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 224k "$out"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate -of csv=p=0 "$out"
