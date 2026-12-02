#!/bin/bash
# Bandenkick-Node-Suite am Produktivserver: EIN Strang, niedrige Priorität, RAM-/Last-Bremse. Schon grüne Dateien werden übersprungen.
# Schwellen mit Abstand zur Coding-Queue (die startet am Server erst ab 2500 MB verfügbar und pausiert unter 1500): Start nur ab
# 4000 MB verfügbar, Abbruch unter 2000 – betriebliche Jobs gehen vor.
cd "$(dirname "$0")/.." || exit 1
# Aufruf: tools/suite_ein_strang.sh [Testdateien …]   ohne Dateien: ganze Liste aus run_all.mjs + Kombi-Proben.
# Umgebung: OUT (Ergebnis-Ordner, Standard tests/out/voll – nach Code-Änderungen neuen Ordner nehmen, sonst gelten alte grüne Dateien als
# erledigt), START_MB (Standard 4000; für einzelne Dateien reicht 3000), STOP_MB (Standard 2000).
OUT=${OUT:-tests/out/voll}; START_MB=${START_MB:-4000}; STOP_MB=${STOP_MB:-2000}; mkdir -p $OUT; touch $OUT/ergebnis.txt
avail() { awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo; }
load1() { cut -d' ' -f1 /proc/loadavg | cut -d. -f1; }
luft() { n=0; while [ "$(avail)" -lt $START_MB ] || [ "$(load1)" -ge 7 ]; do sleep 30; n=$((n+1)); [ $n -gt 80 ] && return 1; done; return 0; }
lauf() { # $1 = Name für die Liste, Rest = Kommando
  name=$1; shift
  luft || { echo "98 0s $name (keine Luft: RAM $(avail) MB, Last $(load1))" >> $OUT/ergebnis.txt; return; }
  t0=$(date +%s)
  setsid nice -n 19 ionice -c3 "$@" > "$OUT/$name.log" 2>&1 &
  pid=$!; ab=0
  while kill -0 $pid 2>/dev/null; do
    if [ "$(avail)" -lt $STOP_MB ]; then kill -TERM -- -$pid 2>/dev/null; ab=1; fi
    sleep 5
  done
  wait $pid; rc=$?; [ $ab = 1 ] && rc=99
  echo "$rc $(( $(date +%s) - t0 ))s $name" >> $OUT/ergebnis.txt
}
if [ $# -gt 0 ]; then LISTE="$*"; EINZELN=1; else
LISTE=$(node -e "const s=require('fs').readFileSync('tests/node/run_all.mjs','utf8');const m=s.match(/for \(const f of \[(.*?)\]\)/s);console.log(m[1].replace(/'/g,'').split(',').map(x=>x.trim()).join('\n'))")
fi
for f in $LISTE; do
  grep -q "^0 [0-9]*s $f\$" $OUT/ergebnis.txt && continue
  lauf "$f" node tests/node/$f
done
if [ -z "$EINZELN" ]; then
  lauf "kombi3" node tests/node/kombi_probe.mjs 12 ""
  lauf "kombi4" node tests/node/kombi_probe.mjs 12 "spieler=4"
fi
echo "FERTIG $(date +%H:%M)"; echo "nicht grün:"; awk '$1!=0' $OUT/ergebnis.txt | sort -u -k3,3
echo "grün: $(awk '$1==0{print $3}' $OUT/ergebnis.txt | sort -u | wc -l)"
