#!/bin/bash
# Готов архив за качване на собствен хостинг: съдържанието му се разархивира направо в public_html.
#   scripts/zip.sh                 работи на всеки домейн; картинката при споделяне и картата за Google чакат името му
#   scripts/zip.sh example.bg      окончателният вариант за този домейн
set -e
cd "$(dirname "$0")/.."
DOMAIN="$1"; OUT="${OUT:-$PWD}/frama-sait${DOMAIN:+-$DOMAIN}.zip"; T="$(mktemp -d)"
PAGES=1 NEXT_PUBLIC_SLASH=1 NEXT_PUBLIC_BASE= NEXT_PUBLIC_SITE_URL="${DOMAIN:+https://$DOMAIN}" npx next build
cp -r .next-pages/. "$T"
find "$T" -name '*.txt' ! -name robots.txt -delete; rm -rf "$T/images" "$T/_not-found" "$T/_not-found.html" "$T/404"; find "$T" -type d -empty -delete
if [ -z "$DOMAIN" ]; then
  # без домейн: адресите са спрямо самия сайт, а търсачките са допуснати
  grep -rlF 'http://localhost:3000' "$T" --include='*.html' | xargs -r sed -i -E 's#http://localhost:3000(["\\])#/\1#g; s#http://localhost:3000##g'
  printf 'User-agent: *\nAllow: /\n' > "$T/robots.txt"; rm -f "$T/sitemap.xml"
fi
cat > "$T/.htaccess" <<'H'
# FRAMA: настройки за хостинг с Apache или LiteSpeed (cPanel). Сайтът работи и без този файл, с него е по-бърз.
AddDefaultCharset UTF-8
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
RewriteEngine On
# Сигурна връзка: когато SSL сертификатът е включен, махнете # от следващите два реда
# RewriteCond %{HTTPS} !=on
# RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
</IfModule>

<IfModule mod_mime.c>
AddType image/webp .webp
AddType video/mp4 .mp4
AddType font/woff2 .woff2
</IfModule>

<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript image/svg+xml application/json text/xml application/xml
</IfModule>

<IfModule mod_headers.c>
Header set X-Content-Type-Options "nosniff"
Header set Referrer-Policy "strict-origin-when-cross-origin"
<FilesMatch "\.(webp|jpg|png|svg|mp4)$">
Header set Cache-Control "public, max-age=604800"
</FilesMatch>
<FilesMatch "\.html$">
Header set Cache-Control "no-cache"
</FilesMatch>
</IfModule>
H
# тези файлове имат уникални имена и никога не се променят
printf '<IfModule mod_headers.c>\nHeader set Cache-Control "public, max-age=31536000, immutable"\n</IfModule>\n' > "$T/_next/static/.htaccess"
# същото за Cloudflare и Netlify
printf '/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n/media/*\n  Cache-Control: public, max-age=604800\n' > "$T/_headers"
rm -f "$OUT"; (cd "$T" && zip -q -r -9 "$OUT" . -x '.nojekyll'); rm -rf "$T"
echo "$OUT"
