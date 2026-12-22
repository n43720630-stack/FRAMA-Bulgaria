#!/bin/bash
# Статично копие за преглед в папка preview/ (относителни пътища, без сървър).
# Папката _next се преименува на app, защото хостингът за преглед не приема имена, които започват с "_".
set -e
cd "$(dirname "$0")/.."
PREVIEW=1 NEXT_PUBLIC_BASE=. NEXT_PUBLIC_NO_SERVER=1 NEXT_PUBLIC_DRAFT="${DRAFT:-}" npx next build
rm -rf preview && cp -r .next-preview preview
find preview -name '*.txt' -delete; rm -rf preview/404* preview/_not-found* preview/images preview/sitemap.xml
mv preview/_next preview/app
find preview/app -name '_*.js' -delete; find preview -type d -empty -delete
grep -rlE '_next/' preview --include='*.html' --include='*.js' --include='*.css' | xargs sed -i -E 's#(["(=`])/_next/#\1./app/#g; s#_next/#app/#g'
# пътищата в CSS са спрямо самия файл
find preview/app -name '*.css' | xargs sed -i -E 's#url\((["'"'"']?)/media/#url(\1../../../media/#g'
python3 - <<'PY'
import glob, re
M = "Преглед на сайт за заваръчни услуги и изделия от стомана по поръчка. При скрол 40 стоманени профила се сглобяват в легло, маса, ограда, навес, стълбище и рамка около формата. Има конфигуратор за рамка за легло, галерия, преди и след, и форма за запитване. 3D scroll website, metalwork, WebGL."
for f in glob.glob("preview/*.html"):
    t = open(f).read(); i = t.index("</title>") + 8
    open(f, "w").write(t[:i] + f'<meta name="claude:search" content="{M}">' + t[i:])
PY
