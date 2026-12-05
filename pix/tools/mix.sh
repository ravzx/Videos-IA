#!/bin/bash
# tools/mix.sh video_mudo.mp4 saida.mp4  -> coloca a narração (voz/*.mp3) nos tempos de vo.js
set -e; cd "$(dirname "$0")/.."
in="$1"; out="$2"
delays=$(node -e "const {VO}=require('./vo.js');console.log(VO.scenes.map(s=>s.id+':'+Math.round(s.voice*1000)).join(' '))")
args=(); filt=""; i=1
for d in $delays; do id=${d%%:*}; ms=${d##*:}; args+=(-i voz/$id.mp3); filt+="[$i:a]adelay=${ms}|${ms}[a$i];"; i=$((i+1)); done
n=$((i-1)); mixin=""; for k in $(seq 1 $n); do mixin+="[a$k]"; done
ffmpeg -loglevel error -y -i "$in" "${args[@]}" -filter_complex "${filt}${mixin}amix=inputs=$n:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$out"
