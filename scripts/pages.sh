#!/bin/bash
# Сайт без сървър за GitHub Pages: готовите файлове отиват в dist/.
#   scripts/pages.sh                      https://<профил>.github.io/FRAMA-Bulgaria
#   BASE= SITE=https://example.bg scripts/pages.sh     собствен домейн
set -e
cd "$(dirname "$0")/.."
BASE="${BASE-/FRAMA-Bulgaria}"; SITE="${SITE:-https://n43720630-stack.github.io$BASE}"
PAGES=1 NEXT_PUBLIC_BASE="$BASE" NEXT_PUBLIC_SITE_URL="$SITE" NEXT_PUBLIC_NO_SERVER=1 npx next build
rm -rf dist && cp -r .next-pages dist
find dist -name '*.txt' ! -name robots.txt -delete; rm -rf dist/images; find dist -type d -empty -delete
touch dist/.nojekyll   # без него GitHub скрива папката _next
