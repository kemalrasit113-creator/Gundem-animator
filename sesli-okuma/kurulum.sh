#!/bin/bash
# Sesli okuma için gerekenleri kurar (yoksa) ve sıradaki günü üretir.
set -e
HERE=$(dirname "$(readlink -f "$0")")
W=${SESLI_WORK:-/tmp/sesli-okuma-work}; mkdir -p "$W/voices" "$W/mevzuat"; cd "$W"
[ -x tts/bin/piper ] || { python3 -m venv tts && tts/bin/pip install -q piper-tts pymupdf; }
V=voices/tr_TR-fahrettin-medium.onnx; R=https://raw.githubusercontent.com/aaskinkk-cloud/okur/HEAD/ses
[ -s $V ] || curl -sfL -o $V $R/tr_TR-fahrettin-medium.onnx
[ -s $V.json ] || curl -sfL -o $V.json $R/tr_TR-fahrettin-medium.onnx.json
ispdf(){ head -c 4 "$1" 2>/dev/null | grep -q '%PDF'; }
for x in $(grep -oP '\("\K[0-9]+\.[0-9]+\.[0-9]+' "$HERE/oku.py"); do
  f=mevzuat/$x.pdf; ispdf $f && continue
  curl -sL -A "Mozilla/5.0" -o $f "https://www.mevzuat.gov.tr/MevzuatMetin/$x.pdf"; ispdf $f && continue
  IFS=. read tur tertip no <<< "$x"; [ $tur = 1 ] && tn=Kanun || tn=KurumVeKurulusYonetmeligi
  curl -sL -A "Mozilla/5.0" -o $f "https://www.mevzuat.gov.tr/File/GeneratePdf?mevzuatNo=$no&mevzuatTur=$tn&mevzuatTertip=$tertip"
  ispdf $f || { echo "INDIRILEMEDI $x"; rm -f $f; }
done
command -v ffmpeg >/dev/null || apt-get install -y ffmpeg >/dev/null
tts/bin/python -I "$HERE/oku.py" "$W" "$@"
