#!/bin/bash
# Puts the built demo into _site/, as GitHub Pages serves it: npm run site
cd "$(dirname "$0")/.." || exit 1
set -e
rm -rf _site
mkdir -p _site/docs/images
cp -R demo dist _site/
rm _site/demo/build/test-tools.js # only for the tests
cp docs/images/icon.svg _site/docs/images/
cat > _site/index.html <<'HTML'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Dayhouse Cards demo</title>
    <meta http-equiv="refresh" content="0; url=demo/" />
  </head>
  <body><a href="demo/">Open the demo</a></body>
</html>
HTML
