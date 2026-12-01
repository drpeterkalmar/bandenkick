#!/bin/bash
# Fotorunde auf dem Laptop rog (Grafikkarte, ~12 s je Foto statt ~160 s am Server ohne Grafikkarte).
# Der Server liefert die Spieldateien DIESES Ordners über einen SSH-Rücktunnel aus; der Testbrowser am rog lädt sie,
# fotografiert, und die Fotos kommen nach tests/shots/grafik/ zurück. Am rog liegt nur das Testwerkzeug
# (C:\Users\drpet\dev\bandenkick-grafik, Branch grafik; nach Änderungen an tests/*.py dort `git pull`).
# Aufruf: tools/rog_foto.sh name:geraet:query [name:geraet:query …]     geraet = quer | hoch | desktop
#   SIM=6 (Sekunden Spielzeit vor dem Foto), PRE_JS='…' (JavaScript vor dem Foto, ohne einfache Anführungszeichen)
# Läuft der rog nicht: Meldung und Exit 3 (dann WEBGL=swiftshader python tests/grafik_fotos.py … am Server, sparsam).
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 1
PORT=$((8800 + RANDOM % 150)); OPT="-o BatchMode=yes -o ConnectTimeout=8"
ssh $OPT rog "hostname" >/dev/null 2>&1 || { echo "rog nicht erreichbar (aus oder im Standby)"; exit 3; }
python3 tools/serve.py $PORT "$ROOT" & SP=$!; trap 'kill $SP 2>/dev/null' EXIT; sleep 0.6
ARGS=""; NAMES=""
for a in "$@"; do ARGS="$ARGS \"$a\""; NAMES="$NAMES ${a%%:*}"; done
ssh $OPT -o ExitOnForwardFailure=yes -R $PORT:127.0.0.1:$PORT rog "cd \$env:USERPROFILE\\dev\\bandenkick-grafik; \$env:BASE='http://127.0.0.1:$PORT/'; \$env:SIM='${SIM:-6}'; \$env:PRE_JS='${PRE_JS}'; \$env:PYTHONIOENCODING='utf-8'; python tests\\grafik_fotos.py $ARGS" 2>&1 | tr -d '\r' | sed -E 's/^([A-Za-z0-9_]+) (ok|FEHLER) ([0-9]+ s) .*(\[[^]]*\])$/\1 \2 \3 Fehler=\4/'
mkdir -p tests/shots/grafik
for n in $NAMES; do scp -q $OPT "rog:dev/bandenkick-grafik/tests/shots/grafik/$n.png" "tests/shots/grafik/$n.png" || echo "Foto $n fehlt"; done
