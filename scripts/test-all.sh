#!/bin/bash
# Every test, side by side: the logic, and the cards in Chromium and in Safari's engine.
# BROWSERS: which of them. JOBS: how many programs may run at once, for a small computer.
cd "$(dirname "$0")/.." || exit 1
results=$(mktemp -d)
started=$(date +%s)
[ -n "$PLAYWRIGHT" ] || unset PLAYWRIGHT

# start NAME FILE...: runs the tests of some files; what they print goes to a file with that name
start() {
  while [ "$(jobs -rp | wc -l)" -ge "${JOBS:-99}" ]; do sleep 0.2; done
  node --test "${@:2}" > "$results/$1" 2>&1 &
}

start logic tests/*.test.mjs
for browser in ${BROWSERS:-chromium webkit}; do
  export BROWSER=$browser
  # the longest ones first, in parts
  for part in 0 1; do PART=$part start "$browser-house-$part" tests/browser/house.test.mjs; done
  start "$browser-house-size" tests/browser/house-size.test.mjs
  for part in 0 1 2; do PART=$part start "$browser-size-$part" tests/browser/size.test.mjs; done
  for name in use calendar marks month-looks period graph urdu box demo; do start "$browser-$name" "tests/browser/$name.test.mjs"; done
done
wait

bad=0
for file in "$results"/*; do
  passed=$(sed -nE 's/^ℹ pass ([0-9]+)/\1/p' "$file")
  failed=$(sed -nE 's/^ℹ fail ([0-9]+)/\1/p' "$file")
  echo "$(basename "$file"): ${passed:-0} passed, ${failed:-all} failed"
  if [ "$failed" != 0 ]; then
    bad=1
    sed -n '/failing tests/,$p' "$file" | grep -vE '^\s+at |^\s*$|generatedMessage|operator:|code: ' | cut -c1-240 | head -"${LINES_MAX:-40}"
  fi
done
echo "$(($(date +%s) - started)) seconds"
rm -r "$results"
exit $bad
