#!/usr/bin/env bash
# En-têtes de sécurité de jimmybomy.fr (et www), posés par nginx.
# Les valeurs (map) sont au niveau http, les add_header dans un snippet inclus
# dans le bloc server de jimmybomy.fr (qui a déjà son add_header Cache-Control,
# donc n'hérite pas des add_header du niveau http). Valeurs vides pour /admin
# et /api, qui envoient déjà leurs propres en-têtes en PHP. Lumina (export
# WordPress) a des fichiers .js?ver= servis sans type : pas de nosniff là.
# Usage : en-tetes.sh verifier | test | bloquant | retirer
set -euo pipefail
MODE="${1:-verifier}"
CONF=/etc/nginx/conf.d/zz-en-tetes-jimmybomy.conf
SNIP=/etc/nginx/snippets/en-tetes-jimmybomy.conf
SITE=$(readlink -f /etc/nginx/sites-enabled/jimmybomy.fr)
INC="    include $SNIP;"

echo "=== add_header déjà présents dans la config nginx ==="
nginx -T 2>/dev/null | grep -nE '^\s*(server_name|add_header|location|# configuration file)\b' | grep -vE 'zz-en-tetes-jimmybomy' || true

case "$MODE" in
  verifier) for f in "$CONF" "$SNIP"; do [ -f "$f" ] && { echo "=== $f ==="; cat "$f"; }; done; grep -n "$SNIP" "$SITE" || true; exit 0;;
  retirer)
    sed -i "\#include $SNIP;#d" "$SITE"; rm -f "$CONF" "$SNIP"
    nginx -t && systemctl reload nginx; echo "OK : en-têtes retirés, nginx rechargé"; exit 0;;
  test) RO="Content-Security-Policy-Report-Only";;
  bloquant) RO="Content-Security-Policy";;
  *) echo "::error::mode inconnu : $MODE"; exit 1;;
esac

ANC="frame-ancestors 'self' https://jimmybomy.fr https://www.jimmybomy.fr"
STRICT="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://lh3.googleusercontent.com; connect-src 'self' https://cloudflareinsights.com; frame-src 'self' https://samiria.jimmybomy.fr; media-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; $ANC"
LIBRE="default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https:; frame-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'; $ANC"

BAK=$(mktemp -d); cp -a "$SITE" "$BAK/site"; [ -f "$CONF" ] && cp -a "$CONF" "$BAK/conf"; [ -f "$SNIP" ] && cp -a "$SNIP" "$BAK/snip"
restaure() { cp -a "$BAK/site" "$SITE"; rm -f "$CONF" "$SNIP"; [ -f "$BAK/conf" ] && cp -a "$BAK/conf" "$CONF"; [ -f "$BAK/snip" ] && cp -a "$BAK/snip" "$SNIP"; true; }
cat > "$CONF" <<CONFEOF
# En-têtes de sécurité de jimmybomy.fr, mode : $MODE ($(date +%F))
map \$host \$jb_site { hostnames; default 0; jimmybomy.fr 1; www.jimmybomy.fr 1; }
map "\$jb_site:\$uri" \$jb_zone {
  default "";
  "~^1:/(admin|api)(/|\$)" "";
  "~^1:/projets/lumina/" archive;
  "~^1:/(jeux|travaux|projets/(sillenbach|demo-boulangerie|rois|lumina|backrooms))/" libre;
  "~^1:" strict;
}
map \$jb_zone \$jb_csp { default ""; strict "$STRICT"; libre "$LIBRE"; archive "$LIBRE"; }
map \$jb_zone \$jb_hsts { default "max-age=15552000"; "" ""; }
map \$jb_zone \$jb_xfo { default "SAMEORIGIN"; "" ""; }
map \$jb_zone \$jb_nosniff { default "nosniff"; "" ""; archive ""; }
map \$jb_zone \$jb_ref { default "strict-origin-when-cross-origin"; "" ""; }
map "\$jb_site:\$uri" \$jb_robots { default ""; "~^1:/projets/(rois|lumina|backrooms)/" "noindex"; }
map \$jb_zone \$jb_pp { default "camera=(), microphone=(), geolocation=(), payment=(), usb=()"; "" ""; }
CONFEOF
cat > "$SNIP" <<SNIPEOF
# En-têtes de sécurité de jimmybomy.fr, mode : $MODE (valeurs dans $CONF)
add_header Strict-Transport-Security \$jb_hsts always;
add_header X-Frame-Options \$jb_xfo always;
add_header X-Content-Type-Options \$jb_nosniff always;
add_header Referrer-Policy \$jb_ref always;
add_header Permissions-Policy \$jb_pp always;
add_header X-Robots-Tag \$jb_robots always;
add_header $RO \$jb_csp always;
SNIPEOF

# Inclusion juste après chaque add_header Cache-Control du site (http et https).
if ! grep -q "include $SNIP;" "$SITE"; then
  sed -i "/^\s*add_header Cache-Control \$cc always;/a\\$INC" "$SITE"
fi
grep -n "include $SNIP;" "$SITE" || { restaure; echo "::error::bloc server de jimmybomy.fr introuvable : rien n'a été changé"; exit 1; }

if ! nginx -T 2>/dev/null | grep -q "$CONF"; then
  restaure; echo "::error::conf.d n'est pas inclus dans la config nginx : rien n'a été changé"; exit 1
fi
if nginx -t; then
  systemctl reload nginx
  echo "OK : en-têtes posés (mode $MODE), nginx rechargé"
else
  restaure; nginx -t >/dev/null 2>&1 && true
  echo "::error::nginx refuse la config : retour à l'état d'avant, rien n'a été changé"; exit 1
fi
