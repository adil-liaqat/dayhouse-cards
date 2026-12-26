#!/bin/bash
# Every test, side by side: the logic, and the card in Chromium and in Safari's engine.
cd "$(dirname "$0")/.." || exit 1; T=$(mktemp -d); S=$(date +%s)
node --test tests/*.test.mjs > "$T/logic" 2>&1 &
[ -n "$PLAYWRIGHT" ] || unset PLAYWRIGHT
for b in ${BROWSERS:-chromium webkit}; do for f in box demo urdu use calendar period graph; do BROWSER=$b node --test tests/browser/$f.test.mjs > "$T/$b-$f" 2>&1 & done; for p in 0 1; do BROWSER=$b PART=$p node --test tests/browser/house.test.mjs > "$T/$b-house-$p" 2>&1 & done; for p in 0 1 2; do BROWSER=$b PART=$p node --test tests/browser/size.test.mjs > "$T/$b-size-$p" 2>&1 & done; done; wait
bad=0
for f in "$T"/*; do p=$(sed -nE 's/^ℹ pass ([0-9]+)/\1/p' "$f"); n=$(sed -nE 's/^ℹ fail ([0-9]+)/\1/p' "$f"); echo "$(basename "$f"): ${p:-0} passed, ${n:-all} failed"; [ "$n" = 0 ] || { bad=1; sed -n '/failing tests/,$p' "$f" | grep -vE '^\s+at |^\s*$|generatedMessage|operator:|code: ' | cut -c1-240 | head -"${LINES_MAX:-40}"; }; done
echo "$(( $(date +%s) - S )) seconds"; rm -r "$T"; exit $bad
